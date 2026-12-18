import { execFileSync } from 'node:child_process';

/**
 * Mudanca em `src/` que nao seja teste precisa de uma linha nova na secao `## [Nao publicado]` do changelog.
 * Uso: `node scripts/check-changelog.mjs <base> <head>`, ou as variaveis BASE_SHA e HEAD_SHA.
 */

const CABECALHO = '## [Não publicado]';
const ARQUIVO = 'docs/CHANGELOG.md';

const base = process.argv[2] ?? process.env.BASE_SHA;
const head = process.argv[3] ?? process.env.HEAD_SHA;

if (!base || !head) {
  console.error('Informe a base e o head: node scripts/check-changelog.mjs <base> <head>, ou BASE_SHA e HEAD_SHA.');
  process.exit(2);
}

function git(...argumentos) {
  return execFileSync('git', argumentos, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function ehTeste(arquivo) {
  return /\.test\.(tsx?|mjs)$/.test(arquivo) || arquivo.startsWith('src/test/');
}

const alterados = git('diff', '--name-only', '--no-renames', '-z', `${base}...${head}`).split('\0').filter(Boolean);
const emSrc = alterados.filter((arquivo) => arquivo.startsWith('src/') && !ehTeste(arquivo));

if (emSrc.length === 0) {
  console.log('Changelog dispensado: nenhuma mudanca em src fora de testes.');
  process.exit(0);
}

/** Linhas do arquivo no head que ficam dentro da secao, do cabecalho ate o proximo `## [`. */
function intervaloDaSecao() {
  let linhas;

  try {
    linhas = git('show', `${head}:${ARQUIVO}`).split('\n');
  } catch {
    return null;
  }

  const inicio = linhas.findIndex((linha) => linha.trimEnd() === CABECALHO);

  if (inicio === -1) {
    return null;
  }

  const seguinte = linhas.findIndex((linha, posicao) => posicao > inicio && linha.startsWith('## ['));

  return { primeira: inicio + 2, ultima: seguinte === -1 ? linhas.length : seguinte };
}

/** Numeros, no head, das linhas nao vazias que o diff acrescentou ao changelog. */
function linhasAcrescentadas() {
  const numeros = [];
  let atual = 0;

  for (const linha of git('diff', '-U0', `${base}...${head}`, '--', ARQUIVO).split('\n')) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(linha);

    if (hunk) {
      atual = Number(hunk[1]);
    } else if (atual > 0 && linha.startsWith('+') && !linha.startsWith('+++')) {
      if (linha.slice(1).trim() !== '') {
        numeros.push(atual);
      }

      atual += 1;
    }
  }

  return numeros;
}

const secao = intervaloDaSecao();
const acrescentou = secao && linhasAcrescentadas().some((n) => n >= secao.primeira && n <= secao.ultima);

if (acrescentou) {
  console.log('Changelog aprovado: entrada em Nao publicado.');
  process.exit(0);
}

console.error(
  [
    'Changelog reprovado: o PR muda src fora de testes e nao acrescenta linha em `## [Não publicado]` de docs/CHANGELOG.md.',
    `  Arquivos em src: ${emSrc.join(', ')}`,
    secao ? '' : '  A secao `## [Não publicado]` nao existe no changelog: crie-a acima da versao mais recente.',
    '  Acrescente a entrada na secao, ou ponha o rotulo `sem-changelog` no PR para dispensar.',
  ]
    .filter(Boolean)
    .join('\n'),
);
process.exit(1);
