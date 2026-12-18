import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { empacotar } from './empacotar.mjs';

/**
 * Confere o tarball: attw, publint e o snapshot dos exports. Uso: `node scripts/check-publicacao.mjs [pacote.tgz]`.
 * Sem tarball, empacota uma vez. As regras `false-esm` e `cjs-resolves-to-esm` ficam ignoradas por decisao registrada:
 * o `require` tem limite de tipos aceito, e gerar `.d.cts` dobraria os tipos.
 */

const raiz = resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const rodar = (args) => execFileSync(process.execPath, args, { cwd: raiz, stdio: 'inherit' });

function binDe(pacote, comando) {
  for (const pasta of require.resolve.paths(pacote) ?? []) {
    const manifesto = join(pasta, pacote, 'package.json');

    if (existsSync(manifesto)) {
      const { bin } = JSON.parse(readFileSync(manifesto, 'utf8'));

      return join(pasta, pacote, typeof bin === 'string' ? bin : bin[comando]);
    }
  }

  throw new Error(`${pacote} nao esta instalado em node_modules.`);
}

const tarballArg = process.argv[2] && resolve(process.argv[2]);

if (tarballArg && !existsSync(tarballArg)) {
  console.error(`Tarball inexistente: ${tarballArg}`);
  process.exit(1);
}

const pasta = tarballArg ? undefined : mkdtempSync(join(tmpdir(), 'pl-publicacao-'));

try {
  const tarball = tarballArg ?? empacotar(pasta);
  const etapas = [
    [
      'attw',
      [
        binDe('@arethetypeswrong/cli', 'attw'),
        tarball,
        '--profile',
        'node16',
        '--ignore-rules',
        'false-esm',
        'cjs-resolves-to-esm',
      ],
    ],
    ['publint', [binDe('publint', 'publint'), 'run', tarball, '--pack', 'false']],
    ['exports', [resolve(raiz, 'scripts/check-exports.mjs'), tarball]],
  ];
  const falhas = [];

  for (const [nome, args] of etapas) {
    console.log(`\n== ${nome}`);

    try {
      rodar(args);
    } catch {
      falhas.push(nome);
    }
  }

  if (falhas.length > 0) {
    console.error(`\nPublicacao reprovada em: ${falhas.join(', ')}.`);
    process.exitCode = 1;
  }
} finally {
  if (pasta) {
    rmSync(pasta, { recursive: true, force: true });
  }
}
