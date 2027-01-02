import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

/**
 * Confere o pacote construido, e nao o codigo-fonte. A suite do Vitest nunca
 * toca `dist/`: foi assim que um bundle CommonJS com extensao errada passou
 * carregando sem erro e exportando zero simbolos.
 */

const raiz = resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const falhas = [];
const atualizarOrcamento = process.argv.includes('--atualizar-orcamento');

function exigir(condicao, mensagem) {
  if (!condicao) {
    falhas.push(mensagem);
  }
}

function arquivoComConteudo(caminho, minimo) {
  const completo = resolve(raiz, caminho);

  return existsSync(completo) && statSync(completo).size >= minimo;
}

/** Nomes exportados em tempo de execucao. `export type` nao conta. */
function exportsDaFonte() {
  const fonte = readFileSync(resolve(raiz, 'src/index.ts'), 'utf8');
  const nomes = new Set();

  for (const bloco of fonte.matchAll(/(?<!type\s)export\s*\{([^}]*)\}/g)) {
    for (const nome of bloco[1].split(',')) {
      const limpo = nome
        .trim()
        .split(/\s+as\s+/)
        .pop();

      if (limpo && !limpo.startsWith('type ')) {
        nomes.add(limpo);
      }
    }
  }

  return nomes;
}

/** Palavras-chave de `animation`, que nao sao nome de keyframe. CSS nao distingue caixa nelas. */
const PALAVRAS_DE_ANIMACAO = new Set([
  'alternate',
  'alternate-reverse',
  'backwards',
  'both',
  'ease',
  'ease-in',
  'ease-in-out',
  'ease-out',
  'forwards',
  'infinite',
  'inherit',
  'initial',
  'linear',
  'none',
  'normal',
  'paused',
  'revert',
  'revert-layer',
  'reverse',
  'running',
  'step-end',
  'step-start',
  'unset',
]);

/**
 * Seletores sem classe que o CSS dos componentes pode ter: tokens no documento, tokens nos escopos de
 * `data-theme` e `data-palette`, que so valem onde o produto pos o atributo, e o `box-sizing`.
 */
const SELETORES_GLOBAIS = new Set([
  ':root',
  ':root:not([data-theme])',
  '[data-theme]',
  '[data-theme=light]',
  '[data-theme=dark]',
  '[data-palette]',
  '[data-palette=orange]',
  '[data-palette=blue]',
  '[data-palette=purple]',
  '*',
  '*:before',
  '*:after',
  // O minificador de CSS escreve `*:before` sem o asterisco.
  ':before',
  ':after',
]);

/**
 * Keyframe referenciado precisa existir no mesmo arquivo. O CSS Modules
 * renomeia o nome na declaracao `animation` mesmo quando ele foi definido num
 * arquivo global, e a referencia deixa de casar — em silencio, porque CSS nao
 * reclama de animacao inexistente. Nome por `var()` escapa a conferencia.
 */
function keyframesOrfaos(css) {
  const definidos = new Set([...css.matchAll(/@keyframes\s+["']?([\w-]+)/g)].map((m) => m[1]));
  const orfaos = new Set();

  for (const declaracao of css.matchAll(/animation(?:-name)?:([^;}]+)/g)) {
    for (const parte of declaracao[1].split(/[\s,]+/)) {
      const nome = parte.replace(/^["']|["']$/g, '');

      if (/^[_a-zA-Z][\w-]*$/.test(nome) && !PALAVRAS_DE_ANIMACAO.has(nome.toLowerCase()) && !definidos.has(nome)) {
        orfaos.add(nome);
      }
    }
  }

  return [...orfaos];
}

/**
 * Variavel usada sem ser declarada em lugar algum do CSS publicado: a regra cai no valor inicial, em silencio.
 * A que traz valor reserva, como `--pl-palette-solid`, e opcional por desenho.
 */
function variaveisSemDefinicao(css) {
  const definidas = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));

  return [...new Set([...css.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]))].filter(
    (nome) => !definidas.has(nome) && !GANCHOS_SEM_RESERVA.has(nome),
  );
}

/**
 * Ganchos públicos lidos de propósito sem valor reserva: indefinidos, tornam inválida a variável privada que os usa, e a
 * regra cai no padrão do componente. Cada um está documentado no catálogo.
 */
const GANCHOS_SEM_RESERVA = new Set(['--pl-field-row-label-width']);

/** Seletor sem classe no CSS dos componentes reescreve a pagina do hospedeiro; o lugar dele e o `reset.css`. */
function seletoresDePagina(css) {
  const semKeyframes = css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const seletores = new Set();

  for (const regra of semKeyframes.matchAll(/([^{}@;]+)\{[^{}]*\}/g)) {
    // Vírgula dentro de `:is()` ou `:not()` não separa seletores.
    for (const parte of regra[1].split(/,(?![^(]*\))/)) {
      const seletor = parte.trim();

      if (seletor && !seletor.includes('.') && !SELETORES_GLOBAIS.has(seletor)) {
        seletores.add(seletor);
      }
    }
  }

  return [...seletores];
}

function declaracoesDe(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = resolve(pasta, entrada.name);

    if (entrada.isDirectory()) {
      return declaracoesDe(caminho);
    }

    return entrada.name.endsWith('.d.ts') ? [caminho] : [];
  });
}

exigir(arquivoComConteudo('dist/types/index.d.ts', 100), 'dist/types/index.d.ts ausente ou vazio');

if (existsSync(resolve(raiz, 'dist/types'))) {
  for (const arquivo of declaracoesDe(resolve(raiz, 'dist/types'))) {
    const conteudo = readFileSync(arquivo, 'utf8');

    for (const [, , especificador] of conteudo.matchAll(
      /(?:from\s+|import\s+|import\(\s*)(['"])(\.{1,2}\/[^'"]*)\1/g,
    )) {
      exigir(
        especificador.endsWith('.js'),
        `${arquivo.slice(raiz.length + 1).replaceAll('\\', '/')}: especificador relativo sem extensao, ${especificador}`,
      );
    }
  }
}

exigir(arquivoComConteudo('dist/reset.css', 500), 'dist/reset.css ausente ou pequeno demais');
exigir(arquivoComConteudo('dist/scrollbar.css', 500), 'dist/scrollbar.css ausente ou pequeno demais');
exigir(arquivoComConteudo('dist/design-system.css', 1000), 'dist/design-system.css ausente ou pequeno demais');
exigir(arquivoComConteudo('dist/docs/index.md', 5000), 'dist/docs/index.md ausente ou pequeno demais');
exigir(arquivoComConteudo('dist/docs/tokens.json', 5000), 'dist/docs/tokens.json ausente ou pequeno demais');
exigir(
  arquivoComConteudo('dist/docs/regras.json', 2000),
  'dist/docs/regras.json, do pl-verificar, ausente ou pequeno demais',
);

/* As variáveis que a biblioteca lê e o produto define constam do catálogo e das regras do verificador. */
if (arquivoComConteudo('dist/docs/tokens.json', 1) && arquivoComConteudo('dist/docs/regras.json', 1)) {
  const ganchos = JSON.parse(readFileSync(resolve(raiz, 'dist/docs/tokens.json'), 'utf8'))['produto/ganchos'] ?? {};
  const regrasDoVerificador = JSON.parse(readFileSync(resolve(raiz, 'dist/docs/regras.json'), 'utf8'));
  const publicos = new Set(regrasDoVerificador.tokens);
  const doProduto = new Set(regrasDoVerificador.definidasPeloProduto);

  for (const nome of [
    '--pl-sheet-border',
    '--pl-sheet-radius',
    '--pl-sheet-shadow',
    '--pl-shell-border',
    '--pl-shell-height',
    '--pl-avatar-group-ring',
    '--pl-card-media-size',
    '--pl-tour-scrim',
    '--pl-tag-bg',
    '--pl-field-row-label-width',
    '--pl-button-bg',
    '--sidebar-icon-color',
  ]) {
    exigir(
      ganchos[nome]?.$extensions?.papel === 'definida pelo produto',
      `dist/docs/tokens.json: \`${nome}\` ausente do grupo produto/ganchos`,
    );
    exigir(publicos.has(nome), `dist/docs/regras.json: \`${nome}\` ausente dos nomes públicos do pl-verificar`);
    exigir(doProduto.has(nome), `dist/docs/regras.json: \`${nome}\` ausente das variáveis definidas pelo produto`);
  }
}

if (arquivoComConteudo('dist/design-system.css', 1)) {
  const css = readFileSync(resolve(raiz, 'dist/design-system.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

  for (const nome of keyframesOrfaos(css)) {
    falhas.push(`a animacao \`${nome}\` nao tem @keyframes no CSS publicado`);
  }

  for (const nome of variaveisSemDefinicao(css)) {
    falhas.push(`a variavel \`${nome}\` e usada no CSS publicado e nao e declarada nele`);
  }

  for (const seletor of seletoresDePagina(css)) {
    falhas.push(`o seletor \`${seletor}\` no CSS dos componentes alcanca a pagina do hospedeiro`);
  }
}

/** Cada `.module.css` do fonte, se nao vazio, vira `dist/styles/<Nome>.css`, e a base mais as folhas, sem os `@import`, somam a folha inteira. */
function folhasPorComponente() {
  const pasta = resolve(raiz, 'dist/styles');

  if (!existsSync(pasta)) {
    falhas.push('dist/styles ausente');

    return;
  }

  exigir(arquivoComConteudo('dist/styles/base.css', 1000), 'dist/styles/base.css ausente ou pequeno demais');

  const doFonte = [];
  const procurar = (dir) => {
    for (const entrada of readdirSync(dir, { withFileTypes: true })) {
      const caminho = resolve(dir, entrada.name);

      if (entrada.isDirectory()) {
        procurar(caminho);
      } else if (entrada.name.endsWith('.module.css') && statSync(caminho).size > 0) {
        doFonte.push(basename(entrada.name, '.module.css'));
      }
    }
  };

  procurar(resolve(raiz, 'src'));

  const soma = [readFileSync(resolve(pasta, 'base.css'), 'utf8')];

  for (const nome of doFonte) {
    const caminho = resolve(pasta, `${nome}.css`);

    if (!existsSync(caminho)) {
      falhas.push(`dist/styles/${nome}.css ausente`);
      continue;
    }

    const css = readFileSync(caminho, 'utf8');

    for (const [, dependencia] of css.matchAll(/^@import '\.\/([\w-]+\.css)';/gm)) {
      exigir(existsSync(resolve(pasta, dependencia)), `dist/styles/${nome}.css importa ${dependencia}, que nao existe`);
    }

    soma.push(css.replace(/^@import [^\n]*\n/gm, ''));
  }

  const inteira = readFileSync(resolve(raiz, 'dist/design-system.css'), 'utf8');

  exigir(
    soma.join('').length === inteira.length,
    'a base mais as folhas por componente nao somam a folha inteira (design-system.css)',
  );
  exigir(
    readdirSync(pasta).length === doFonte.length + 1,
    'dist/styles tem arquivo alem da base e de um por modulo de CSS do fonte',
  );
}

folhasPorComponente();

const FOLGA_DO_ORCAMENTO = 1.1;
const CAMINHO_DO_ORCAMENTO = resolve(raiz, 'scripts/orcamento.json');

function gzipDe(caminho) {
  return gzipSync(readFileSync(resolve(raiz, caminho))).length;
}

function ordenado(objeto) {
  return Object.fromEntries(Object.entries(objeto).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function medirPacote() {
  const pasta = resolve(raiz, 'dist/styles');
  const componentes = existsSync(pasta)
    ? readdirSync(pasta)
        .filter((nome) => nome.endsWith('.css') && nome !== 'base.css')
        .map((nome) => [basename(nome, '.css'), gzipDe(`dist/styles/${nome}`)])
    : [];

  return {
    folhaInteira: existsSync(resolve(raiz, 'dist/design-system.css')) ? gzipDe('dist/design-system.css') : undefined,
    base: existsSync(resolve(pasta, 'base.css')) ? gzipDe('dist/styles/base.css') : undefined,
    js: Object.fromEntries(
      ['index.cjs', 'index.js']
        .filter((nome) => existsSync(resolve(raiz, 'dist', nome)))
        .map((nome) => [nome, gzipDe(`dist/${nome}`)]),
    ),
    componentes: ordenado(Object.fromEntries(componentes)),
  };
}

const limiteDe = (medido) => Math.ceil((medido * FOLGA_DO_ORCAMENTO) / 100) * 100;

function conferirOrcamento() {
  const medido = medirPacote();

  if (atualizarOrcamento) {
    const novo = {
      base: limiteDe(medido.base),
      componentes: Object.fromEntries(
        Object.entries(medido.componentes).map(([nome, bytes]) => [nome, limiteDe(bytes)]),
      ),
      folhaInteira: limiteDe(medido.folhaInteira),
      js: Object.fromEntries(Object.entries(medido.js).map(([nome, bytes]) => [nome, limiteDe(bytes)])),
    };

    writeFileSync(CAMINHO_DO_ORCAMENTO, JSON.stringify(novo, null, 2) + '\n');
    console.log(`Orcamento regravado em scripts/orcamento.json (folga de 10% sobre o medido).`);

    return;
  }

  if (!existsSync(CAMINHO_DO_ORCAMENTO)) {
    falhas.push('scripts/orcamento.json ausente; gere com `node scripts/check-pacote.mjs --atualizar-orcamento`');

    return;
  }

  const orcamento = JSON.parse(readFileSync(CAMINHO_DO_ORCAMENTO, 'utf8'));
  const itens = [];

  const conferir = (rotulo, grupo, medidoDoItem, limite) => {
    if (limite === undefined) {
      falhas.push(
        `${rotulo} nao tem orcamento em scripts/orcamento.json; acrescente-o (\`node scripts/check-pacote.mjs --atualizar-orcamento\`)`,
      );

      return;
    }

    itens.push({ rotulo, grupo, medido: medidoDoItem, limite });

    if (medidoDoItem > limite) {
      falhas.push(`${rotulo} estourou o orcamento: ${medidoDoItem} bytes com gzip, limite ${limite}`);
    }
  };

  conferir('dist/design-system.css', 'Folha', medido.folhaInteira, orcamento.folhaInteira);
  conferir('dist/styles/base.css', 'Folha', medido.base, orcamento.base);

  for (const [nome, bytes] of Object.entries(medido.js)) {
    conferir(`dist/${nome}`, 'JS', bytes, orcamento.js?.[nome]);
  }

  for (const [nome, bytes] of Object.entries(medido.componentes)) {
    conferir(`dist/styles/${nome}.css`, 'Componente', bytes, orcamento.componentes?.[nome]);
  }

  for (const nome of Object.keys(orcamento.js ?? {})) {
    exigir(nome in medido.js, `scripts/orcamento.json orca dist/${nome}, que nao existe mais; remova a entrada`);
  }

  for (const nome of Object.keys(orcamento.componentes ?? {})) {
    exigir(
      nome in medido.componentes,
      `scripts/orcamento.json orca dist/styles/${nome}.css, que nao existe mais; remova a entrada`,
    );
  }

  const uso = (item) => item.medido / item.limite;
  const total = (grupo) => itens.filter((item) => item.grupo === grupo).reduce((soma, item) => soma + item.medido, 0);
  const maiores = [...itens].sort((a, b) => uso(b) - uso(a)).slice(0, 5);

  console.log(
    `Tamanho com gzip: folha inteira ${medido.folhaInteira} B, base ${medido.base} B, ` +
      `${Object.keys(medido.componentes).length} folhas de componente (${total('Componente')} B), ` +
      `JS de entrada ${total('JS')} B.`,
  );
  console.log(
    'Maiores usos do orcamento:\n' +
      maiores
        .map((item) => `  ${item.rotulo}: ${item.medido}/${item.limite} B (${Math.round(uso(item) * 100)}%)`)
        .join('\n'),
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    const linha = (item) =>
      `| \`${item.rotulo}\` | ${item.medido} | ${item.limite} | ${(uso(item) * 100).toFixed(1)}% |`;
    const tabela = (lista) =>
      ['| Item | gzip (B) | Limite (B) | Uso |', '| --- | ---: | ---: | ---: |', ...lista.map(linha)].join('\n');

    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      [
        '### Orcamento de tamanho do pacote',
        '',
        tabela(itens.filter((item) => item.grupo !== 'Componente')),
        '',
        `<details><summary>${Object.keys(medido.componentes).length} folhas de componente</summary>`,
        '',
        tabela(itens.filter((item) => item.grupo === 'Componente')),
        '',
        '</details>',
        '',
      ].join('\n'),
    );
  }
}

conferirOrcamento();

const esm = await import('../dist/index.js').catch((erro) => {
  falhas.push(`a entrada ESM nao carregou: ${erro.message}`);

  return {};
});

let cjs = {};

try {
  cjs = require('../dist/index.cjs');
} catch (erro) {
  falhas.push(`a entrada CommonJS nao carregou: ${erro.message}`);
}

const naFonte = exportsDaFonte();
const noEsm = new Set(Object.keys(esm).filter((nome) => nome !== 'default'));
const noCjs = new Set(Object.keys(cjs).filter((nome) => nome !== 'default'));

exigir(noEsm.size > 0, 'a entrada ESM nao exportou nada');
exigir(noCjs.size > 0, 'a entrada CommonJS nao exportou nada');

for (const nome of naFonte) {
  exigir(noEsm.has(nome), `${nome} esta em src/index.ts e falta na entrada ESM`);
  exigir(noCjs.has(nome), `${nome} esta em src/index.ts e falta na entrada CommonJS`);
}

/* Toda variável que o `createPalette` emite consta das regras do verificador. */
if (typeof esm.createPalette === 'function' && arquivoComConteudo('dist/docs/regras.json', 1)) {
  const publicos = new Set(JSON.parse(readFileSync(resolve(raiz, 'dist/docs/regras.json'), 'utf8')).tokens);
  const emitidas = Object.keys(esm.createPalette('#67BD50').style);
  exigir(emitidas.includes('--pl-palette-fill-hover'), 'createPalette: a amostra não emitiu `--pl-palette-fill-hover`');
  for (const nome of emitidas)
    exigir(publicos.has(nome), `dist/docs/regras.json: \`${nome}\`, do createPalette, ausente dos nomes públicos`);
}

// A suite de icones e o subcaminho `./icons`: um componente por arquivo do bootstrap-icons, nas duas entradas.
const naSuite = new Set(
  [
    ...readFileSync(resolve(raiz, 'src/components/icons/suite.tsx'), 'utf8').matchAll(/^export function (Icon\w+)/gm),
  ].map(([, nome]) => nome),
);
exigir(arquivoComConteudo('dist/types/icons.d.ts', 50), 'dist/types/icons.d.ts ausente ou vazio');

const iconesEsm = await import('../dist/icons.js').catch((erro) => {
  falhas.push(`a entrada ESM dos icones nao carregou: ${erro.message}`);

  return {};
});
let iconesCjs = {};

try {
  iconesCjs = require('../dist/icons.cjs');
} catch (erro) {
  falhas.push(`a entrada CommonJS dos icones nao carregou: ${erro.message}`);
}

exigir(naSuite.size > 0, 'a suite de icones esta vazia');

for (const nome of naSuite) {
  exigir(nome in iconesEsm, `${nome} esta na suite e falta na entrada ESM dos icones`);
  exigir(nome in iconesCjs, `${nome} esta na suite e falta na entrada CommonJS dos icones`);
}

// Cada icone da suite tem tambem o proprio modulo em `./icons/<Nome>`, com tipos, e ele traz o mesmo desenho.
const modulosEsm = await Promise.all(
  [...naSuite].map((nome) =>
    import(`../dist/icons/${nome}.js`).then(
      (modulo) => modulo[nome],
      (erro) => falhas.push(`o modulo ESM de ${nome} nao carregou: ${erro.message}`),
    ),
  ),
);

[...naSuite].forEach((nome, posicao) => {
  exigir(typeof modulosEsm[posicao] === 'function', `${nome} nao e exportado pelo proprio modulo ESM em dist/icons`);
  exigir(arquivoComConteudo(`dist/icons/${nome}.cjs`, 50), `dist/icons/${nome}.cjs ausente`);
  exigir(arquivoComConteudo(`dist/types/icons/${nome}.d.ts`, 50), `dist/types/icons/${nome}.d.ts ausente`);
});

try {
  const amostra = [...naSuite][0];

  exigir(
    typeof require(`../dist/icons/${amostra}.cjs`)[amostra] === 'function',
    `${amostra} nao e exportado pelo modulo CommonJS`,
  );
} catch (erro) {
  falhas.push(`o modulo CommonJS de um icone nao carregou: ${erro.message}`);
}

const DOCS_DO_PACOTE = [
  'docs/CHANGELOG.md',
  'docs/COMPONENTS-CATALOG.md',
  'docs/CONTRIBUTING.md',
  'docs/USO.md',
  'docs/TOKENS.md',
  'docs/TOKENS-REFERENCE-COLORS.md',
  'docs/TOKENS-REFERENCE-TYPOGRAPHY.md',
];
const DOCS_DE_QUEM_MANTEM = ['docs/ARCHITECTURE.md', 'docs/COMPONENTS.md'];

try {
  const saida = execSync('npm pack --dry-run --json --ignore-scripts', {
    cwd: raiz,
    encoding: 'utf8',
    env: { ...process.env, npm_config_ignore_scripts: 'true' },
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const [pacote] = JSON.parse(saida.slice(saida.search(/^\[$/m)));
  const caminhos = new Set(pacote.files.map((arquivo) => arquivo.path));

  for (const doc of DOCS_DO_PACOTE) {
    exigir(caminhos.has(doc), `o pacote nao leva ${doc}`);
  }

  for (const doc of DOCS_DE_QUEM_MANTEM) {
    exigir(!caminhos.has(doc), `o pacote leva ${doc}, que e de quem mantem`);
  }

  // O pl-verificar viaja inteiro, sem o teste, e o bin aponta para ele.
  for (const arquivo of ['verificador/cli.mjs', 'verificador/index.mjs', 'dist/docs/regras.json']) {
    exigir(caminhos.has(arquivo), `o pacote nao leva ${arquivo}`);
  }
  exigir(![...caminhos].some((caminho) => caminho.endsWith('.test.mjs')), 'o pacote leva o teste do verificador');
  exigir(
    JSON.parse(readFileSync(resolve(raiz, 'package.json'), 'utf8')).bin?.['pl-verificar'] === 'verificador/cli.mjs',
    'o bin pl-verificar nao aponta para verificador/cli.mjs',
  );
} catch (erro) {
  falhas.push(`nao foi possivel listar o conteudo do pacote: ${erro.message}`);
}

if (falhas.length > 0) {
  console.error('Pacote reprovado:\n' + falhas.map((falha) => `  - ${falha}`).join('\n'));
  process.exit(1);
}

console.log(
  `Pacote aprovado: ${naFonte.size} exportacoes da fonte presentes nas duas entradas ` +
    `(ESM ${noEsm.size}, CommonJS ${noCjs.size}); ${naSuite.size} icones da suite nas duas entradas de ./icons e cada um em ./icons/<Nome>; ` +
    'no CSS, nenhuma animacao orfa, variavel sem declaracao ou seletor de pagina; folhas por componente somam a folha inteira.',
);
