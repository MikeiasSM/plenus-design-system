import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..');

/**
 * O `npm-cli.js` de quem chamou (`npm run`) ou, rodando direto com `node`, o que acompanha este Node: ao lado do
 * executavel no Windows, em `../lib/node_modules` no Linux e no macOS.
 */
function npmCli() {
  const candidatos = [
    process.env.npm_execpath,
    join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'),
    join(dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js'),
  ];
  const achado = candidatos.find((candidato) => candidato?.endsWith('npm-cli.js') && existsSync(candidato));

  if (!achado) {
    throw new Error('npm-cli.js nao encontrado; rode pelo `npm run`.');
  }

  return achado;
}

/** Empacota o repositorio em `pasta`, com `--ignore-scripts` (sem isso o `prepare` reconstruiria o pacote), e devolve o caminho do tarball. */
export function empacotar(pasta) {
  const saida = execFileSync(
    process.execPath,
    [npmCli(), 'pack', '--ignore-scripts', '--json', '--pack-destination', pasta],
    { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
  );

  return join(pasta, JSON.parse(saida.slice(saida.search(/^\[$/m)))[0].filename);
}
