import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Empacota uma vez, com `--ignore-scripts` (sem isso o `prepare` reconstruiria o pacote), e confere o tarball:
 * attw, publint e o snapshot dos exports. As regras `false-esm` e `cjs-resolves-to-esm` ficam ignoradas por
 * decisao registrada: o `require` tem limite de tipos aceito, e gerar `.d.cts` dobraria os tipos.
 */

const raiz = resolve(import.meta.dirname, '..');
const pasta = mkdtempSync(join(tmpdir(), 'pl-publicacao-'));
const shell = process.platform === 'win32';
const rodar = (comando, args) => execFileSync(comando, args, { cwd: raiz, stdio: 'inherit', shell });

try {
  const saida = execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', pasta], {
    cwd: raiz,
    encoding: 'utf8',
    shell,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const tarball = join(pasta, JSON.parse(saida.slice(saida.search(/^\[$/m)))[0].filename);
  const etapas = [
    ['attw', ['attw', tarball, '--profile', 'node16', '--ignore-rules', 'false-esm', 'cjs-resolves-to-esm']],
    ['publint', ['publint', 'run', tarball, '--pack', 'false']],
    ['exports', ['node', 'scripts/check-exports.mjs', tarball]],
  ];
  const falhas = [];

  for (const [nome, [comando, ...args]] of etapas) {
    console.log(`\n== ${nome}`);

    try {
      rodar(comando === 'node' ? 'node' : 'npx', comando === 'node' ? args : ['--no-install', comando, ...args]);
    } catch {
      falhas.push(nome);
    }
  }

  if (falhas.length > 0) {
    console.error(`\nPublicacao reprovada em: ${falhas.join(', ')}.`);
    process.exitCode = 1;
  }
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
