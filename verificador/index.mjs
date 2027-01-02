import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Verificador de uso da biblioteca, sem dependencias. Le o codigo do produto (TS, JS, JSX e CSS) e aponta onde ele se
 * afasta do uso previsto, com a alternativa da biblioteca: token que nao existe, cor, medida e sombra fixas, elemento
 * nativo onde ha peca, data em campo de texto, periodo com dois `DatePicker`, peca descontinuada, estilos nao
 * importados e barra de rolagem desenhada a mao. Os achados sao sugestoes: seguir cada uma e decisao do produto.
 *
 * As regras vem de `dist/docs/regras.json`, gerado no build a partir dos tokens e do catalogo.
 */

const PACOTE = '@plenustech/design-system';
const EXTENSOES_DE_CODIGO = /\.(tsx?|jsx?|mjs|cjs)$/;
const EXTENSOES_DE_CSS = /\.(css|scss|sass|less)$/;
const PASTAS_IGNORADAS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git', '.next', '.turbo']);

const COR =
  /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\([^)]*\)/g;
const PROPRIEDADE_DE_COR =
  /color|background|border|fill|stroke|outline|shadow|caret|accent|column-rule|text-decoration/;
const CORES_COM_NOME = {
  white: '#ffffff',
  black: '#000000',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  gray: '#808080',
  grey: '#808080',
  yellow: '#ffff00',
  orange: '#ffa500',
  purple: '#800080',
  pink: '#ffc0cb',
  silver: '#c0c0c0',
  navy: '#000080',
  teal: '#008080',
  maroon: '#800000',
  olive: '#808000',
  lime: '#00ff00',
  aqua: '#00ffff',
  fuchsia: '#ff00ff',
  lightgray: '#d3d3d3',
  lightgrey: '#d3d3d3',
  darkgray: '#a9a9a9',
  darkgrey: '#a9a9a9',
  whitesmoke: '#f5f5f5',
};
/** Chaves de estilo ou de nome de cor, em que `#123` continua sendo cor mesmo so com digitos. */
const CONTEXTO_DE_COR = new RegExp(
  `${PROPRIEDADE_DE_COR.source}|(^|-)(cor|cores|bg|fg|hex|tint|shade|theme|tema)(-|$)`,
);
const PROPRIEDADE_DE_ESPACO = /^(padding|margin|gap|row-gap|column-gap)(-|$)/;
/** Chaves e atributos cujo valor e dado, e nao estilo: a cor escolhida num `ColorField`, por exemplo. */
const CONTEXTO_DE_DADO =
  /^(value|defaultValue|placeholder|swatches|initialValue|id|key|href|title|label|alt|children)$/;

// ---------------------------------------------------------------------------------------------------------------------
// Leitura

export function carregarRegras(caminho = new URL('../dist/docs/regras.json', import.meta.url)) {
  return JSON.parse(readFileSync(caminho, 'utf8'));
}

/** Le `pl-verificar.config.json` da pasta, quando existe: `{ "desligar": [verificacoes], "ignorar": [caminhos] }`. */
export function carregarConfiguracao(pasta = '.') {
  const caminho = join(pasta, 'pl-verificar.config.json');
  if (!existsSync(caminho)) return {};
  const configuracao = JSON.parse(readFileSync(caminho, 'utf8'));
  const desconhecidas = (configuracao.desligar ?? []).filter((nome) => !VERIFICACOES.includes(nome));
  if (desconhecidas.length) {
    throw new Error(
      `pl-verificar.config.json: verificação desconhecida em "desligar": ${desconhecidas.join(', ')}. Verificações disponíveis: ${VERIFICACOES.join(', ')}.`,
    );
  }
  return configuracao;
}

const normalizarCaminho = (caminho) => caminho.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');

export function listarArquivos(caminhos, ignorar = []) {
  const ignorados = ignorar.map(normalizarCaminho);
  const arquivos = [];
  const visitar = (caminho) => {
    if (!existsSync(caminho)) return;
    const normalizado = normalizarCaminho(caminho);
    if (ignorados.some((i) => normalizado === i || normalizado.startsWith(`${i}/`))) return;
    if (statSync(caminho).isDirectory()) {
      for (const entrada of readdirSync(caminho)) if (!PASTAS_IGNORADAS.has(entrada)) visitar(join(caminho, entrada));
    } else if (EXTENSOES_DE_CODIGO.test(caminho) || EXTENSOES_DE_CSS.test(caminho)) {
      if (!/\.(test|spec|stories)\.[jt]sx?$/.test(caminho) && !/\.d\.ts$/.test(caminho)) arquivos.push(caminho);
    }
  };
  for (const caminho of caminhos) visitar(caminho);
  return arquivos;
}

const PALAVRAS_ANTES_DE_REGEX =
  /(?:^|[^\w$])(?:return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/;

/** Fim da regex literal que abre em `i`, ou -1 quando a barra e divisao ou fecha uma tag de JSX. */
function fimDaRegex(texto, i) {
  const proxima = texto[i + 1];
  if (proxima === '>' || proxima === ' ' || proxima === '\n') return -1;
  let k = i - 1;
  while (k >= 0 && /\s/.test(texto[k])) k--;
  const anterior = texto[k];
  const abre =
    k < 0 ||
    /[(,=:[!&|?{};+\-*%~^]/.test(anterior) ||
    (anterior === '>' && texto[k - 1] === '=') ||
    PALAVRAS_ANTES_DE_REGEX.test(texto.slice(Math.max(0, k - 10), k + 1));
  if (!abre) return -1;
  let classe = false;
  for (let j = i + 1; j < texto.length; j++) {
    const c = texto[j];
    if (c === '\n') return -1;
    if (c === '\\') j++;
    else if (c === '[') classe = true;
    else if (c === ']') classe = false;
    else if (c === '/' && !classe) return j;
  }
  return -1;
}

/**
 * Apaga comentarios e regex literais (e, numa segunda copia, o conteudo das strings) sem mudar posicoes, e lista as
 * strings.
 */
function mascarar(texto, css, comentarioDeLinha = !css) {
  const semComentario = texto.split('');
  const semString = texto.split('');
  const literais = [];
  const apagar = (copias, de, ate) => {
    for (const copia of copias) for (let k = de; k < ate; k++) if (copia[k] !== '\n') copia[k] = ' ';
  };

  let i = 0;
  let regex;
  while (i < texto.length) {
    const c = texto[i];
    const d = texto[i + 1];
    if (comentarioDeLinha && c === '/' && d === '/' && texto[i - 1] !== ':') {
      const fim = texto.indexOf('\n', i);
      const ate = fim < 0 ? texto.length : fim;
      apagar([semComentario, semString], i, ate);
      i = ate;
    } else if (c === '/' && d === '*') {
      const fim = texto.indexOf('*/', i + 2);
      const ate = fim < 0 ? texto.length : fim + 2;
      apagar([semComentario, semString], i, ate);
      i = ate;
    } else if (!css && c === '/' && (regex = fimDaRegex(texto, i)) > 0) {
      apagar([semComentario, semString], i + 1, regex);
      i = regex + 1;
    } else if (!css && (c === '"' || c === "'" || c === '`')) {
      let j = i + 1;
      while (j < texto.length && texto[j] !== c && (c === '`' || texto[j] !== '\n')) j += texto[j] === '\\' ? 2 : 1;
      if (texto[j] !== c) {
        // Apostrofo em texto de JSX, e nao string.
        i++;
        continue;
      }
      literais.push({ inicio: i + 1, fim: j, conteudo: texto.slice(i + 1, j) });
      apagar([semString], i + 1, j);
      i = j + 1;
    } else {
      i++;
    }
  }

  return { codigo: semComentario.join(''), semStrings: semString.join(''), literais };
}

function posicao(texto, indice) {
  const antes = texto.slice(0, indice).split('\n');
  return { linha: antes.length, coluna: antes.at(-1).length + 1 };
}

// ---------------------------------------------------------------------------------------------------------------------
// Cores e medidas

function paraRgba(valor) {
  const v = valor.trim().toLowerCase();
  const hex = v.match(/^#([0-9a-f]+)$/);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((x) => x + x).join('');
    const canais = h.match(/../g).map((x) => parseInt(x, 16));
    return [canais[0], canais[1], canais[2], canais.length > 3 ? canais[3] / 255 : 1];
  }
  const rgb = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (rgb) {
    const alfa = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : Number(rgb[4]);
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alfa];
  }
  return undefined;
}

function corMaisProxima(valor, cores) {
  const alvo = paraRgba(valor);
  if (!alvo) return undefined;
  let melhor;
  for (const cor of cores) {
    const rgba = paraRgba(cor.valor);
    if (!rgba) continue;
    const distancia =
      Math.hypot(alvo[0] - rgba[0], alvo[1] - rgba[1], alvo[2] - rgba[2]) + Math.abs(alvo[3] - rgba[3]) * 255;
    if (!melhor || distancia < melhor.distancia) melhor = { ...cor, distancia };
  }
  return melhor;
}

function distanciaDeEdicao(a, b) {
  const linha = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let anterior = linha[0];
    linha[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const atual = linha[j];
      linha[j] = Math.min(linha[j] + 1, linha[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = atual;
    }
  }
  return linha[b.length];
}

function sugerirToken(nome, regras) {
  if (/^--pl-font-size/.test(nome))
    return 'O tamanho do texto usa `--pl-type-<papel>-size`, como `--pl-type-body-size`';
  let melhor;
  for (const token of regras.tokens) {
    const distancia = distanciaDeEdicao(nome, token);
    if (!melhor || distancia < melhor.distancia) melhor = { token, distancia };
  }
  if (melhor && melhor.distancia <= Math.max(2, Math.floor(nome.length * 0.25)))
    return `Token de nome próximo: \`${melhor.token}\``;
  const grupo = nome.split('-').slice(0, 4).join('-');
  const vizinhos = regras.tokens.filter((token) => token.startsWith(grupo)).slice(0, 6);
  if (vizinhos.length) return `Tokens do mesmo grupo: ${vizinhos.map((t) => `\`${t}\``).join(', ')}`;
  return 'O prefixo `--pl-` é reservado à biblioteca; para variáveis do produto, recomenda-se outro prefixo. Os tokens do tema estão listados em `dist/docs/tokens.json`';
}

/**
 * A troca automatica de cor so vale quando o papel do token combina com a propriedade: `#fff` no texto nao vira o token
 * de superficie so porque o valor no tema claro e o mesmo, ja que no escuro eles se separam.
 */
/** Cada `var(--pl-x, reserva)` do valor, com as posicoes do fim do nome, da virgula e do parentese que fecha. */
function reservasDeToken(valor) {
  const reservas = [];
  for (const { 0: trecho, 1: nome, index } of valor.matchAll(/var\(\s*(--pl-[\w-]+)\s*,/g)) {
    let profundidade = 1;
    let i = index + trecho.length;
    for (; i < valor.length && profundidade > 0; i++) {
      if (valor[i] === '(') profundidade++;
      else if (valor[i] === ')') profundidade--;
    }
    if (profundidade !== 0) continue;
    const fimDoNome = index + trecho.indexOf(nome) + nome.length;
    reservas.push({ nome, fimDoNome, virgula: index + trecho.length - 1, fecha: i - 1 });
  }
  // Uma reserva dentro de outra ja sai com a de fora.
  return reservas.filter((r) => !reservas.some((o) => o !== r && o.virgula < r.virgula && r.fecha < o.fecha));
}

function papelCombina(prop, token) {
  if (/^(color|caret-color|fill)$/.test(prop)) return /-text|-on-/.test(token);
  if (/^background/.test(prop)) return /surface|background|container/.test(token);
  if (/^(border|outline)/.test(prop)) return /border|line/.test(token);
  return false;
}

const kebab = (propriedade) => propriedade.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`);

function pareceCss(texto) {
  const t = texto.trim();
  if (!t || /[^\x20-\x7e]/.test(t)) return false;
  return t
    .split(/[\s,]+/)
    .filter(Boolean)
    .every((parte) =>
      /^(#[0-9a-fA-F]{3,8}|-?[\d.]+[a-z%]*|!important|[a-z-]+(\(.*)?|.*\)|\/|var\(--[\w-]+\)?|--[\w-]+)$/.test(parte),
    );
}

/**
 * `#` seguido so de digitos, como `pedido: '#1042'`, e numero quando vem numa chave de objeto ou num atributo de JSX
 * que nao e de estilo nem de cor. A constante (`const GRAFITE = '#373435'`) e o cinza de um digito repetido (`#333`,
 * `#000000`) continuam cor.
 */
const numeroDeDado = (conteudo, antes) => {
  const valor = conteudo.trim();
  const chave = antes.match(/([\w$]+)['"]?\s*:\s*$|([\w$]+)=\{?\s*$/);
  const nome = chave?.[1] ?? chave?.[2];
  return (
    !!nome &&
    /^#(\d{3,4}|\d{6}|\d{8})$/.test(valor) &&
    !/^#(\d)\1+$/.test(valor) &&
    !CONTEXTO_DE_COR.test(
      nome
        .replace(/([a-z\d])([A-Z])/g, '$1-$2')
        .replace(/_/g, '-')
        .toLowerCase(),
    )
  );
};

// ---------------------------------------------------------------------------------------------------------------------
// Verificacao

/** Nomes das verificacoes, os mesmos do campo `regra` de cada achado. */
export const VERIFICACOES = [
  'token-antigo',
  'token-inexistente',
  'reserva-desnecessaria',
  'sombra-fixa',
  'cor-fixa',
  'medida-fixa',
  'descontinuado',
  'html-cru',
  'data-em-texto',
  'periodo-com-dois-campos',
  'legenda-a-mao',
  'legenda-sem-efeito',
  'serie-sem-volta',
  'vao-sem-efeito',
  'cor-sem-efeito',
  'virtualizacao-sem-altura',
  'series-ausentes',
  'periodo-travado',
  'dependencia-sem-chave',
  'leituras-sem-faixas',
  'leituras-em-conflito',
  'cronograma-sem-efeito',
  'faixa-travada',
  'faixa-sem-indice',
  'zoom-sem-alternativa',
  'zoom-sem-efeito',
  'zoom-indisponivel',
  'rotas-sem-marcadores',
  'rotas-sem-efeito',
  'rotas-sobre-escala',
  'curvatura-fora-do-intervalo',
  'clique-de-rota',
  'rota-sem-ponta',
  'painel-sem-nome',
  'paineis-insuficientes',
  'filho-fora-de-painel',
  'painel-sem-efeito',
  'paineis-travados',
  'atalho-invalido',
  'atalho-reservado',
  'paleta-sem-efeito',
  'paleta-travada',
  'menu-de-contexto-sem-efeito',
  'menu-de-contexto-alvo',
  'item-com-lista-e-acao',
  'arvore-sem-onmove',
  'arvore-sem-efeito',
  'arvore-grupo-sem-id',
  'arvore-travada',
  'grupo-de-links-sem-efeito',
  'grupo-de-links-travado',
  'grupo-de-links-aninhado',
  'ladrilho-sem-icone',
  'tom-sem-icone',
  'fechar-sem-efeito',
  'estilos-ausentes',
  'reset-ausente',
  'barra-de-rolagem',
];

const MARCA_DE_EXCECAO = /pl-verificar-ignorar\b([ \t]+[\w-]+(?:[ \t]*,[ \t]*[\w-]+)*)?/;

/**
 * Excecoes marcadas no proprio arquivo: `pl-verificar-ignorar`, num comentario, vale para a linha dele e, quando o
 * comentario esta sozinho na linha, tambem para a seguinte. Seguido de nomes de verificacao separados por virgula,
 * vale so para elas; o texto depois deles e livre.
 */
function excecoesDoArquivo(texto) {
  const excecoes = new Map();
  const juntar = (numero, alcance) => {
    const atual = excecoes.get(numero);
    if (atual === '*' || alcance === '*') excecoes.set(numero, '*');
    else excecoes.set(numero, new Set([...(atual ?? []), ...alcance]));
  };
  texto.split('\n').forEach((linha, i) => {
    const marca = linha.match(MARCA_DE_EXCECAO);
    if (!marca) return;
    const nomes = (marca[1] ?? '')
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    const alcance = nomes.length && nomes.every((n) => VERIFICACOES.includes(n)) ? new Set(nomes) : '*';
    juntar(i + 1, alcance);
    if (/^\s*(\/\/|\/\*|\{\s*\/\*|\*)/.test(linha)) juntar(i + 2, alcance);
  });
  return excecoes;
}

/**
 * Verifica uma lista de arquivos. Cada achado traz arquivo, linha, coluna, regra, mensagem e, quando ha troca exata, a
 * correcao (`{ inicio, fim, texto }` no arquivo). O achado que o produto excetuou sai com `excecao`: `'linha'`, pela
 * marca no arquivo, ou `'configuracao'`, pela verificacao desligada em `opcoes.desligar`.
 */
export function verificar(
  arquivos,
  regras = carregarRegras(),
  ler = (arquivo) => readFileSync(arquivo, 'utf8'),
  opcoes = {},
) {
  const tokens = new Set(regras.tokens);
  const doProduto = new Set(regras.definidasPeloProduto ?? []);
  const corPorValor = new Map();
  for (const cor of regras.cores) if (!corPorValor.has(cor.valor)) corPorValor.set(cor.valor, cor.nome);
  const desligadas = new Set(opcoes.desligar ?? []);
  const excecoesPorArquivo = new Map();

  const achados = [];
  const projeto = { usaLib: undefined, estilos: undefined, reset: false };
  const registrar = (achado) => {
    const alcance = excecoesPorArquivo.get(achado.arquivo)?.get(achado.linha);
    const excecao = desligadas.has(achado.regra)
      ? 'configuracao'
      : alcance === '*' || alcance?.has(achado.regra)
        ? 'linha'
        : undefined;
    achados.push(excecao ? { ...achado, excecao } : achado);
  };

  for (const arquivo of arquivos) {
    const texto = ler(arquivo);
    excecoesPorArquivo.set(arquivo, excecoesDoArquivo(texto));
    const css = EXTENSOES_DE_CSS.test(arquivo);
    const { codigo, semStrings, literais } = mascarar(texto, css, !/\.css$/.test(arquivo));

    const achar = (indice, regra, mensagem, correcao) =>
      registrar({ arquivo, ...posicao(texto, indice), regra, mensagem, ...(correcao && { correcao }) });

    const verificarToken = (nome, indice) => {
      if (regras.aliases[nome]) {
        achar(indice, 'token-antigo', `Nome antigo de token: \`${nome}\`. Nome atual: \`${regras.aliases[nome]}\`.`, {
          inicio: indice,
          fim: indice + nome.length,
          texto: regras.aliases[nome],
        });
      } else if (!tokens.has(nome)) {
        achar(
          indice,
          'token-inexistente',
          `O token \`${nome}\` não existe na biblioteca. ${sugerirToken(nome, regras)}.`,
        );
      }
    };

    /** Uma declaracao de estilo: `propriedade: valor`, com o valor a partir de `inicio` no arquivo. */
    const verificarDeclaracao = (propriedade, valor, inicio) => {
      const prop = kebab(propriedade);

      // A reserva depois de um token que existe sobra: sai inteira, e o que ha nela nao passa pelas outras regras.
      for (const reserva of reservasDeToken(valor)) {
        if ((!tokens.has(reserva.nome) && !regras.aliases[reserva.nome]) || doProduto.has(reserva.nome)) continue;
        const conteudo = valor.slice(reserva.virgula + 1, reserva.fecha).trim();
        const cor = new RegExp(COR.source).test(conteudo)
          ? '; a cor fixa da reserva também não acompanha o tema escuro'
          : '';
        achar(
          inicio + reserva.virgula,
          'reserva-desnecessaria',
          `Reserva dispensável \`${conteudo}\` em \`var(${reserva.nome}, …)\`: o token está sempre definido com os estilos da biblioteca${cor}. Forma equivalente: \`var(${reserva.nome})\`.`,
          {
            inicio: inicio + reserva.fimDoNome,
            fim: inicio + reserva.fecha,
            texto: '',
          },
        );
        valor =
          valor.slice(0, reserva.virgula) + ' '.repeat(reserva.fecha - reserva.virgula) + valor.slice(reserva.fecha);
      }

      // A sombra fixa e um achado so: a cor dentro dela sai com a troca pelo token de sombra.
      if (
        (prop === 'box-shadow' || prop === 'text-shadow') &&
        !/^\s*(none|inherit|initial|unset)\s*$/.test(valor) &&
        !/var\(--pl-sh-/.test(valor) &&
        /\d/.test(valor)
      ) {
        achar(
          inicio,
          'sombra-fixa',
          `Sombra fixa. Tokens de sombra disponíveis: ${regras.sombras.map((s) => `\`var(${s})\``).join(', ')}.`,
        );
        return;
      }

      for (const { 0: trecho, index } of valor.matchAll(COR)) {
        const exato = corPorValor.get(paraRgba(trecho) ? normalizarCor(trecho) : trecho);
        if (exato && !papelCombina(prop, exato)) {
          achar(
            inicio + index,
            'cor-fixa',
            `Cor fixa \`${trecho}\`. O valor coincide com \`${exato}\`, token de outro papel; recomenda-se o token \`--pl-color-*\` do papel correspondente, que acompanha o tema escuro.`,
          );
        } else if (exato) {
          achar(inicio + index, 'cor-fixa', `Cor fixa \`${trecho}\`. Token equivalente: \`var(${exato})\`.`, {
            inicio: inicio + index,
            fim: inicio + index + trecho.length,
            texto: `var(${exato})`,
          });
        } else {
          const proxima = corMaisProxima(trecho, regras.cores);
          const dica = proxima ? ` Token mais próximo: \`${proxima.nome}\` (${proxima.valor}).` : '';
          achar(
            inicio + index,
            'cor-fixa',
            `Cor fixa \`${trecho}\`, que não acompanha o tema escuro. Recomenda-se um token \`--pl-color-*\`.${dica}`,
          );
        }
      }

      if (PROPRIEDADE_DE_COR.test(prop)) {
        for (const { 0: palavra, index } of valor.matchAll(/(?<![\w-])[a-z]+(?![\w-(])/g)) {
          const hex = CORES_COM_NOME[palavra];
          if (!hex) continue;
          const proxima = corMaisProxima(hex, regras.cores);
          achar(
            inicio + index,
            'cor-fixa',
            `Cor fixa \`${palavra}\`, que não acompanha o tema escuro. Recomenda-se um token \`--pl-color-*\`.${proxima ? ` Token mais próximo: \`${proxima.nome}\`.` : ''}`,
          );
        }
      }

      const medidas = PROPRIEDADE_DE_ESPACO.test(prop)
        ? regras.medidas.espaco
        : /^border(-[a-z]+)*-radius$/.test(prop)
          ? regras.medidas.raio
          : undefined;
      if (medidas) {
        for (const { 0: medida, index } of valor.matchAll(/(?<![\w.-])\d+(\.\d+)?px\b/g)) {
          const token = medidas[medida];
          if (token)
            achar(inicio + index, 'medida-fixa', `Medida fixa \`${medida}\`. Token equivalente: \`var(${token})\`.`, {
              inicio: inicio + index,
              fim: inicio + index + medida.length,
              texto: `var(${token})`,
            });
        }
      }

      if (prop === 'font-size') {
        for (const { 0: medida, index } of valor.matchAll(/(?<![\w.-])\d+(\.\d+)?px\b/g)) {
          const candidatos = regras.medidas.fonte.filter((f) => f.valor === medida).map((f) => `\`var(${f.nome})\``);
          if (candidatos.length)
            achar(
              inicio + index,
              'medida-fixa',
              `Tamanho de texto fixo \`${medida}\`. Tokens equivalentes, conforme o papel do texto: ${candidatos.join(' ou ')}; o \`Text\` com \`variant\` também atende.`,
            );
        }
      }
    };

    if (css) {
      for (const { 0: trecho, 1: nome, index } of codigo.matchAll(/(--pl-[\w-]+)/g)) {
        const definicao = /^\s*:/.test(codigo.slice(index + trecho.length));
        if (definicao && tokens.has(nome)) continue;
        verificarToken(nome, index);
      }
      for (const { 1: propriedade, 2: valor, index, 0: trecho } of codigo.matchAll(
        /(?<=[{;\s])([a-z-]+)\s*:\s*([^;{}]+)(?=[;}])/g,
      )) {
        verificarDeclaracao(propriedade, valor, index + trecho.length - valor.length);
      }
      verificarBarraDeRolagem(codigo, achar);
      for (const { 1: folha, index } of codigo.matchAll(
        new RegExp(`@import\\s+(?:url\\()?['"]?${PACOTE}/(styles|reset)\\.css`, 'g'),
      )) {
        if (folha === 'styles') projeto.estilos ??= { arquivo, indice: index, css: true };
        else projeto.reset = true;
      }
      continue;
    }

    // Codigo: tokens em qualquer lugar, e o resto nas strings que sao estilo. O comeco de um nome, montado
    // (`--pl-palette-${degrau}`, '--pl-palette-' + degrau, `--pl-type-{papel}-size` em JSX) ou citado em texto
    // (`--pl-palette-*`, `--pl-space-N`), vale quando algum token comeca por ele.
    for (const { 0: nome, index } of codigo.matchAll(/--pl-[\w-]+/g)) {
      const prefixo = nome.endsWith('-')
        ? nome
        : /^(\$?\{|\*)/.test(codigo.slice(index + nome.length))
          ? nome
          : nome.match(/^(.+-)N$/)?.[1];
      if (prefixo && regras.tokens.some((token) => token.startsWith(prefixo))) continue;
      verificarToken(nome, index);
    }

    for (const literal of literais) {
      const antes = codigo.slice(Math.max(0, literal.inicio - 80), literal.inicio - 1);
      const contexto = antes.match(/([\w$]+)['"]?\s*(?::|=\{?)\s*$/)?.[1];
      if (contexto && CONTEXTO_DE_DADO.test(contexto)) continue;

      if (/^\s*([\w-]+\s*:\s*[^;]+;\s*)+$/.test(literal.conteudo)) {
        // Bloco de CSS numa template string.
        for (const { 1: propriedade, 2: valor, index, 0: trecho } of literal.conteudo.matchAll(
          /([\w-]+)\s*:\s*([^;]+);/g,
        )) {
          verificarDeclaracao(propriedade, valor, literal.inicio + index + trecho.length - 1 - valor.length);
        }
      } else if (!numeroDeDado(literal.conteudo, antes) && pareceCss(literal.conteudo)) {
        verificarDeclaracao(contexto ?? '', literal.conteudo, literal.inicio);
      }
    }

    if (/\.[jt]sx$/.test(arquivo)) {
      verificarJsx(texto, codigo, semStrings, regras, achar);
      verificarGraficos(codigo, semStrings, achar);
      verificarLinhaDoTempo(codigo, semStrings, achar);
      verificarZoom(codigo, semStrings, achar);
      verificarRotas(codigo, semStrings, achar);
      verificarInteracoes(codigo, semStrings, achar);
      verificarApoio(codigo, semStrings, achar);
      // So valor que e estilo: o mesmo nome aparece em rotulo, em tipo e dentro de texto.
      for (const { index, 1: valor } of codigo.matchAll(
        /\bscrollbar(?:Width\s*:\s*['"`](thin|none)['"`]|Color\s*:\s*['"`](?:#|(?:rgba?|hsla?|oklch|var|color-mix)\(|transparent\b|[a-z]+ transparent\b))(?!\s*\|)/g,
      )) {
        if (semStrings[index] === 's') achar(index, 'barra-de-rolagem', mensagemDaBarra(valor === 'none'));
      }
    }

    for (const { 1: dono, 2: membro, index } of semStrings.matchAll(/\b(\w+)\.(\w+)\b/g)) {
      const troca = regras.descontinuados[`${dono}.${membro}`];
      if (troca) achar(index, 'descontinuado', `\`${dono}.${membro}\` está descontinuado. Substituto: \`${troca}\`.`);
    }

    for (const { 0: trecho, 1: caminho, index } of codigo.matchAll(
      /\bimport\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"];?/g,
    )) {
      if (caminho === PACOTE || caminho.startsWith(`${PACOTE}/`)) projeto.usaLib ??= { arquivo, indice: index };
      if (caminho === `${PACOTE}/styles.css`)
        projeto.estilos ??= { arquivo, indice: index, fim: index + trecho.length, texto };
      if (caminho === `${PACOTE}/reset.css`) projeto.reset = true;
    }
  }

  // Projeto: os estilos da biblioteca importados uma vez, com o reset.
  if (projeto.usaLib && !projeto.estilos) {
    const { arquivo, indice } = projeto.usaLib;
    registrar({
      arquivo,
      ...posicao(ler(arquivo), indice),
      regra: 'estilos-ausentes',
      mensagem: `Estilos da biblioteca não importados. Importação prevista no ponto de entrada: \`import '${PACOTE}/styles.css';\` seguido de \`import '${PACOTE}/reset.css';\`.`,
    });
  } else if (projeto.estilos && !projeto.reset) {
    const { arquivo, indice, fim, css } = projeto.estilos;
    registrar({
      arquivo,
      ...posicao(ler(arquivo), indice),
      regra: 'reset-ausente',
      mensagem: `\`${PACOTE}/reset.css\` não importado após o \`styles.css\`. Sem ele, a página mantém o fundo, a cor e a fonte do navegador, e o tema escuro não alcança o texto fora dos componentes.`,
      ...(!css && { correcao: { inicio: fim, fim, texto: `\nimport '${PACOTE}/reset.css';` } }),
    });
  }

  return achados.sort((a, b) => a.arquivo.localeCompare(b.arquivo) || a.linha - b.linha || a.coluna - b.coluna);
}

const SEM_DESENHO = /^\s*(auto|inherit|initial|unset|revert|revert-layer)\b/i;

function mensagemDaBarra(esconde) {
  return esconde
    ? `Barra de rolagem escondida à mão. Com a \`${PACOTE}/scrollbar.css\` (ou o \`reset.css\`, que já a traz), o atributo \`data-scrollbar="hidden"\` no elemento que rola tem o mesmo efeito.`
    : `Barra de rolagem desenhada à mão. A \`${PACOTE}/scrollbar.css\` (ou o \`reset.css\`, que já a traz) aplica o desenho do sistema, ajustável por \`--pl-scrollbar-size\`, \`--pl-scrollbar-thumb\` e \`--pl-scrollbar-thumb-hover\`.`;
}

/** Um achado por bloco que desenha ou esconde a barra de rolagem, no seletor ou, sem ele, na primeira declaracao. */
function verificarBarraDeRolagem(css, achar) {
  // Strings em branco: chave, ponto e virgula e nome de pseudo-elemento dentro delas nao contam.
  const codigo = css.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (texto) => ' '.repeat(texto.length));
  const abertos = [{ declaracoes: [] }];
  let inicio = 0;

  for (const { 0: sinal, index } of codigo.matchAll(/[{};]/g)) {
    const trecho = codigo.slice(inicio, index);
    const indice = inicio + trecho.length - trecho.trimStart().length;
    inicio = index + 1;

    if (sinal === '{') {
      abertos.push({ seletor: trecho.trim(), indice, declaracoes: [] });
      continue;
    }

    const declaracao = trecho.trim().match(/^([\w-]+)\s*:\s*([\s\S]+)$/);
    if (declaracao) abertos.at(-1).declaracoes.push({ indice, propriedade: declaracao[1], valor: declaracao[2] });
    if (sinal !== '}' || abertos.length === 1) continue;

    const bloco = abertos.pop();
    const noSeletor = bloco.seletor.startsWith('@') ? -1 : bloco.seletor.indexOf('::-webkit-scrollbar');
    const padrao = bloco.declaracoes.filter(
      ({ propriedade, valor }) => /^scrollbar-(width|color)$/.test(propriedade) && !SEM_DESENHO.test(valor),
    );
    if (noSeletor < 0 && !padrao.length) continue;

    const vale = (propriedades, valores) =>
      bloco.declaracoes.some(({ propriedade, valor }) => propriedades.test(propriedade) && valores.test(valor.trim()));
    const zero = /^0([a-z]+|%)?(\s*!important)?$/i;
    const barraInteira = /::-webkit-scrollbar(?!-|:horizontal|:vertical)/.test(bloco.seletor);
    const esconde =
      noSeletor < 0
        ? vale(/^scrollbar-width$/, /^none\b/i)
        : barraInteira &&
          (vale(/^display$/, /^none\b/i) ||
            (vale(/^(width|height)$/, zero) &&
              !bloco.declaracoes.some(
                ({ propriedade, valor }) => /^(width|height)$/.test(propriedade) && !zero.test(valor.trim()),
              )));

    achar(noSeletor >= 0 ? bloco.indice + noSeletor : padrao[0].indice, 'barra-de-rolagem', mensagemDaBarra(esconde));
  }
}

function normalizarCor(valor) {
  const rgba = paraRgba(valor);
  if (!rgba) return valor.trim().toLowerCase();
  if (valor.trim().startsWith('#') && rgba[3] === 1)
    return `#${rgba
      .slice(0, 3)
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')}`;
  return valor.trim().toLowerCase().replace(/\s+/g, '');
}

/** Fim da abertura de uma tag JSX a partir do nome, respeitando chaves e strings. */
function fimDaTag(codigo, inicio) {
  let profundidade = 0;
  let aspas;
  for (let i = inicio; i < codigo.length; i++) {
    const c = codigo[i];
    if (aspas) {
      // O texto direto do atributo, fora das chaves, nao tem escape.
      if (c === '\\' && profundidade > 0) i++;
      else if (c === aspas) aspas = undefined;
    } else if (c === '"' || c === "'" || c === '`') aspas = c;
    else if (c === '{') profundidade++;
    else if (c === '}') profundidade--;
    else if (c === '>' && profundidade === 0) return i;
  }
  return codigo.length;
}

function verificarJsx(texto, codigo, semStrings, regras, achar) {
  for (const { 1: tag, index } of semStrings.matchAll(
    /<(button|input|select|textarea|table|dialog|progress|meter)(?=[\s/>])/g,
  )) {
    const atributos = codigo.slice(index, fimDaTag(codigo, index));
    let peca = regras.html[tag];
    if (tag === 'input') {
      const tipo = atributos.match(/\btype\s*=\s*\{?\s*["'`](\w+)/)?.[1] ?? 'text';
      if (tipo === 'hidden') continue;
      peca =
        regras.entradas[tipo] ?? (tipo === 'submit' || tipo === 'reset' || tipo === 'button' ? 'Button' : 'InputText');
    }
    achar(
      index + 1,
      'html-cru',
      `Elemento nativo \`<${tag}>\`. Peça equivalente da biblioteca: \`${peca}\`, com rótulo, foco, estados e tema.`,
    );
  }

  for (const { index } of semStrings.matchAll(/<InputText(?=[\s/>])/g)) {
    const atributos = codigo.slice(index, fimDaTag(codigo, index));
    const textos = [...atributos.matchAll(/\b(label|placeholder|aria-label|hint|mask)\s*=\s*\{?\s*["'`]([^"'`]*)/g)]
      .map((m) => m[2])
      .join(' ');
    if (/\bdata\b|nascimento|vencimento|dd\s*\/\s*mm|\d{2}\/\d{2}\/\d{4}/i.test(textos)) {
      achar(
        index + 1,
        'data-em-texto',
        'Data em `InputText`. Peça equivalente da biblioteca: `DatePicker`, que valida, abre o calendário e devolve a data em vez de texto com máscara.',
      );
    }
  }

  const datas = [...semStrings.matchAll(/<DatePicker(?=[\s/>])/g)].map(({ index }) => ({
    index,
    atributos: codigo.slice(index, fimDaTag(codigo, index)),
  }));
  if (datas.length >= 2) {
    const tudo = datas.map((d) => d.atributos).join(' ');
    if (
      /in[ií]cio|inicial|start|from|\bde\b|desde/i.test(tudo) &&
      /\bfim\b|final|\bend\b|\bto\b|\bat[ée]\b/i.test(tudo)
    ) {
      achar(
        datas[1].index + 1,
        'periodo-com-dois-campos',
        'Período montado com dois `DatePicker`. Peça equivalente da biblioteca: `DatePickerRange`, que garante o fim depois do início e escolhe as duas datas no mesmo calendário.',
      );
    }
  }
}

/**
 * Atributos de primeiro nivel da abertura de uma tag JSX: o texto do valor entre aspas, a expressao entre chaves (em
 * `expressao`) ou `true`. `espalha` diz se ha `{...props}`, que pode trazer o que nao esta escrito.
 */
function atributosDaTag(abertura) {
  const atributos = new Map();
  let espalha = false;
  let i = abertura.match(/^<[\w.]*/)[0].length;
  const fechaChave = (de) => {
    let profundidade = 0;
    let aspas;
    for (let k = de; k < abertura.length; k++) {
      const c = abertura[k];
      if (aspas) {
        if (c === '\\') k++;
        else if (c === aspas) aspas = undefined;
      } else if (c === '"' || c === "'" || c === '`') aspas = c;
      else if (c === '{') profundidade++;
      else if (c === '}' && --profundidade === 0) return k;
    }
    return abertura.length;
  };

  while (i < abertura.length) {
    if (abertura[i] === '{') {
      // O espalhamento pode trocar o que foi escrito antes dele.
      atributos.clear();
      espalha = true;
      i = fechaChave(i) + 1;
      continue;
    }
    const nome = abertura.slice(i).match(/^[A-Za-z_][\w:-]*/)?.[0];
    if (!nome) {
      i++;
      continue;
    }
    i += nome.length;
    const igual = abertura.slice(i).match(/^\s*=\s*/)?.[0];
    if (!igual) {
      atributos.set(nome, true);
      continue;
    }
    i += igual.length;
    if (abertura[i] === '{') {
      const fim = fechaChave(i);
      const expressao = abertura.slice(i + 1, fim).trim();
      const literal = expressao.match(/^(["'`])((?:(?!\1|\$\{).)*)\1$/)?.[2];
      atributos.set(nome, literal ?? { expressao });
      i = fim + 1;
    } else {
      const fim = abertura.indexOf(abertura[i], i + 1);
      atributos.set(nome, abertura.slice(i + 1, fim < 0 ? abertura.length : fim));
      i = fim < 0 ? abertura.length : fim + 1;
    }
  }
  return { atributos, espalha };
}

const GRAFICO_COM_LEGENDA =
  /^Chart(Bar|Line|Area|Combo|Scatter|Pie|Donut|Radial|Sunburst|Treemap|Heatmap|Map|Timeline|Gauge|Bullet)$/;

/** O elemento aberto em `indice` ainda esta aberto em `alvo`, ou seja, envolve o que esta la. */
function envolve(semStrings, codigo, nome, indice, alvo) {
  if (indice >= alvo) return false;
  if (codigo[fimDaTag(codigo, indice) - 1] === '/') return false;
  const marcas = new RegExp(`<(/?)${nome.replace(/\./g, '\\.')}(?=[\\s/>])`, 'g');
  marcas.lastIndex = indice + 1;
  let profundidade = 1;
  for (let marca = marcas.exec(semStrings); marca && marca.index < alvo; marca = marcas.exec(semStrings)) {
    if (marca[1]) profundidade--;
    else if (codigo[fimDaTag(codigo, marca.index) - 1] !== '/') profundidade++;
    if (profundidade === 0) return false;
  }
  return true;
}

/** A ultima definicao da funcao antes do elemento: ate a chave que fecha ou, sem chaves, ate o fim da linha. */
function corpoDaFuncao(antes, nome) {
  const inicio = [...antes.matchAll(new RegExp(`(?:const\\s+${nome}\\s*=|function\\s+${nome}\\b)`, 'g'))].at(-1)?.index;
  if (inicio === undefined) return undefined;
  const texto = antes.slice(inicio);
  const abre = texto.match(/^function[^{]*\{|^[^\n]*=>\s*\{/)?.[0].length;
  if (!abre) return texto.match(/^[^\n]*?=>\s*[^\n;]*|^[^\n;]*/)[0];
  let profundidade = 1;
  let fim = abre;
  for (; fim < texto.length && profundidade > 0; fim++) {
    if (texto[fim] === '{') profundidade++;
    else if (texto[fim] === '}') profundidade--;
  }
  return texto.slice(0, fim);
}

/** Propriedades de grafico sem efeito ou com armadilha, so com o que esta escrito no JSX: uma sugestao por elemento. */
function verificarGraficos(codigo, semStrings, achar) {
  const tags = [...semStrings.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)].map(({ 1: nome, index }) => ({
    nome,
    index,
    ...atributosDaTag(codigo.slice(index, fimDaTag(codigo, index))),
  }));
  const estados = new Map(
    [...semStrings.matchAll(/\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*(?:React\.)?useState\b/g)].map(([, estado, ajuste]) => [
      estado,
      ajuste,
    ]),
  );
  const comPonteiro = tags.flatMap((tag) =>
    ['onMouseEnter', 'onMouseOver', 'onPointerEnter'].flatMap((evento) => {
      const escrito = tag.atributos.get(evento)?.expressao;
      const expressao = /^\w+$/.test(escrito ?? '') ? corpoDaFuncao(semStrings.slice(0, tag.index), escrito) : escrito;
      return expressao ? [{ ...tag, expressao }] : [];
    }),
  );

  for (const { nome, index, atributos, espalha } of tags) {
    if (!GRAFICO_COM_LEGENDA.test(nome)) continue;
    const sugerir = (regra, mensagem) => achar(index + 1, regra, mensagem);

    const alternada = ['legend', 'showLegend'].find((propriedade) => {
      const [, estado, ...ramos] =
        atributos
          .get(propriedade)
          ?.expressao?.match(
            /^!?\s*(\w+)(?:\s*===\s*(?:true|false))?\s*\?\s*(['"`][\w-]*['"`]|undefined)\s*:\s*(['"`][\w-]*['"`]|undefined)$/,
          ) ?? [];
      const esconde = ramos.some((ramo) => /^.(none|hidden).$/.test(ramo));
      const ajuste = esconde && estados.get(estado);
      return (
        !!ajuste &&
        comPonteiro.some(
          (alvo) =>
            new RegExp(`\\b${ajuste}\\b`).test(alvo.expressao) &&
            (alvo.index === index || envolve(semStrings, codigo, alvo.nome, alvo.index, index)),
        )
      );
    });
    if (alternada) {
      sugerir(
        'legenda-a-mao',
        `\`${alternada}\` de \`${nome}\` alternado por estado de ponteiro. Alternativa da biblioteca: \`showLegend="onHover"\`, que devolve o lugar ao desenho, anima a passagem e atende teclado e toque.`,
      );
      continue;
    }

    const legenda = atributos.get('legend');
    const quando = atributos.get('showLegend');
    if (legenda === 'none' && (quando === 'visible' || quando === 'onHover')) {
      sugerir(
        'legenda-sem-efeito',
        `\`showLegend="${quando}"\` junto de \`legend="none"\`: a legenda não aparece. Para mostrá-la, \`legend\` recebe o lado.`,
      );
      continue;
    }

    const desligada = ['defaultHidden', 'defaultHiddenClasses'].find((propriedade) =>
      /^\[\s*[^\]\s]/.test(atributos.get(propriedade)?.expressao ?? ''),
    );
    const [oQue, controle, aviso] =
      desligada === 'defaultHiddenClasses'
        ? ['a faixa desligada', 'hiddenClasses', 'onHiddenClassesChange']
        : ['a série desligada', 'hidden', 'onHiddenChange'];
    if ((legenda === 'none' || quando === 'hidden') && desligada && !espalha && !atributos.has(controle)) {
      sugerir(
        'serie-sem-volta',
        `\`${desligada}\` com a legenda escondida: ${oQue} fica sem caminho de volta na tela. Alternativas: ${legenda === 'none' ? '`legend` com o lado e ' : ''}\`showLegend="onHover"\`, ou o controle no produto, com \`${controle}\` e \`${aviso}\`.`,
      );
      continue;
    }

    const vao = atributos.get('segmentGap')?.expressao;
    if (/^Chart(Gauge|Bullet)$/.test(nome) && Number(vao) > 0) {
      const oculto = atributos.get('segmentStyle') === 'hidden';
      const faixas = atributos.get('segments');
      if (oculto || faixas?.expressao === '[]' || (!faixas && !espalha)) {
        sugerir(
          'vao-sem-efeito',
          `\`segmentGap\` sem efeito ${oculto ? 'com `segmentStyle="hidden"`' : 'sem `segments`'}: o vão separa as faixas desenhadas, em \`track\` ou \`rim\`.`,
        );
        continue;
      }
    }

    if (!/^Chart(Gauge|Bullet)$/.test(nome)) continue;
    const cor = typeof atributos.get('color') === 'string';
    const porFaixa = atributos.get('colorBySegment');
    const semFaixas = !atributos.has('segments') && !espalha;
    const [propriedade, motivo] =
      atributos.get('intent') === 'segment' && !porFaixa && cor
        ? ['intent="segment"', '`color` vence']
        : atributos.get('intent') === 'segment' && semFaixas
          ? ['intent="segment"', 'a cor vem da faixa do valor, e não há `segments`']
          : atributos.get('intent') === 'segment' && atributos.get('segmentPalette') === 'tones'
            ? ['intent="segment"', 'com `segmentPalette="tones"`, a barra fica na cor do texto']
            : [];
    if (propriedade) sugerir('cor-sem-efeito', `\`${propriedade}\` sem efeito em \`${nome}\`: ${motivo}.`);
  }
}

/** Itens de um array literal, cada um como o texto dele; `undefined` quando a expressao nao e um array literal. */
function itensDoArray(expressao) {
  if (!expressao?.startsWith('[') || !expressao.endsWith(']')) return undefined;
  const itens = [];
  let profundidade = 0;
  let aspas;
  let inicio = 1;
  for (let i = 1; i < expressao.length - 1; i++) {
    const c = expressao[i];
    if (aspas) {
      if (c === '\\') i++;
      else if (c === aspas) aspas = undefined;
    } else if (c === '"' || c === "'" || c === '`') aspas = c;
    else if (c === '{' || c === '[' || c === '(') profundidade++;
    else if (c === '}' || c === ']' || c === ')') {
      // O `]` final fecha outro array, como em `[a].concat([b])`.
      if (--profundidade < 0) return undefined;
    } else if (c === ',' && profundidade === 0) {
      itens.push(expressao.slice(inicio, i));
      inicio = i + 1;
    }
  }
  itens.push(expressao.slice(inicio, -1));
  return itens.map((item) => item.trim()).filter(Boolean);
}

const TEXTO_LITERAL = /(["'`])(?:\\.|(?!\1)[^\\])*\1/g;

/** Objeto literal com todas as chaves escritas: sem espalhamento, chave calculada nem acessor. */
function objetoAberto(item) {
  const semTextos = item.replace(TEXTO_LITERAL, "''");
  return /^\{.*\}$/s.test(semTextos) && !/\.\.\.|[{,]\s*(?:\[|(?:get|set)\s+\w)/.test(semTextos);
}

/** O valor de um campo do objeto literal: o texto dele, `undefined` sem o campo e `null` quando nao e texto literal. */
function campoDoObjeto(item, campo) {
  if (!new RegExp(`[{,]\\s*(['"]?)${campo}\\1\\s*[:,}]`).test(item)) return undefined;
  return (
    item.match(new RegExp(`[{,]\\s*(['"]?)${campo}\\1\\s*:\\s*(['"])((?:(?!\\2)[^\\\\])*)\\2\\s*[,}]`))?.[3] ?? null
  );
}

/** Componentes da biblioteca importados no arquivo: do nome local para o nome exportado. */
function importadosDaBiblioteca(codigo, componentes) {
  const nomes = new Map();
  const importacoes = new RegExp(`\\bimport\\s*\\{([^{}]*)\\}\\s*from\\s*['"]${PACOTE}['"]`, 'g');
  for (const [, lista] of codigo.matchAll(importacoes)) {
    for (const componente of componentes) {
      const marca = lista.match(new RegExp(`(?:^|,)\\s*${componente}(?:\\s+as\\s+(\\w+))?\\s*(?=,|$)`));
      if (marca) nomes.set(marca[1] ?? componente, componente);
    }
  }
  const inteiras = new RegExp(`\\bimport\\s*\\*\\s*as\\s+(\\w+)\\s+from\\s*['"]${PACOTE}['"]`, 'g');
  for (const [, nome] of codigo.matchAll(inteiras)) {
    for (const componente of componentes) nomes.set(`${nome}.${componente}`, componente);
  }
  return nomes;
}

/**
 * O valor escrito numa constante do topo do arquivo. O nome que aparece tambem como parametro, desestruturacao ou
 * argumento fica sem resposta: pode ser outro valor.
 */
function constanteDoArquivo(codigo, semStrings, nome) {
  const declaracoes = [
    ...semStrings.matchAll(new RegExp(`^(?:export\\s+)?const\\s+${nome}\\b(?:\\s*:[^=\\n]*)?\\s*=\\s*(?=[[{])`, 'gm')),
  ];
  const vinculos = semStrings.match(new RegExp(`\\b(?:const|let|var|function)\\s+${nome}\\b`, 'g'))?.length;
  if (declaracoes.length !== 1 || vinculos !== 1) return undefined;
  if (new RegExp(`(?<![.\\w])${nome}\\b[^;\\n]*\\.(?:push|unshift|splice)\\(`).test(semStrings)) return undefined;
  if (new RegExp(`[{,([]\\s*${nome}\\s*[,})\\]=:]`).test(semStrings.replace(/=\s*\{\s*\w+\s*\}/g, '')))
    return undefined;
  const inicio = declaracoes[0].index + declaracoes[0][0].length;
  let profundidade = 0;
  for (let i = inicio; i < semStrings.length; i++) {
    if ('[{('.includes(semStrings[i])) profundidade++;
    else if (']})'.includes(semStrings[i]) && --profundidade === 0) {
      return /^\s*(?:as const|satisfies[^;\n]*)?\s*(?:;|\n|$)/.test(semStrings.slice(i + 1))
        ? codigo.slice(inicio, i + 1)
        : undefined;
    }
  }
  return undefined;
}

/** O estado, ou o valor memorizado, que comeca com um periodo escrito na mesma funcao do elemento. */
function periodoDaFuncao(semStrings, nome, indice) {
  const inicial = '(?:\\(\\s*\\)\\s*=>\\s*\\(\\s*)?(?:\\{|null\\b)';
  const declaracao = [
    ...semStrings
      .slice(0, indice)
      .matchAll(
        new RegExp(
          `\\[\\s*${nome}\\s*(?:,\\s*\\w*\\s*)?\\]\\s*=\\s*(?:React\\.)?useState(?:<[^()]*>)?\\(\\s*${inicial}|` +
            `\\bconst\\s+${nome}\\b[^=\\n]*=\\s*(?:React\\.)?useMemo(?:<[^()]*>)?\\(\\s*\\(\\s*\\)\\s*=>\\s*\\(\\s*\\{`,
          'g',
        ),
      ),
  ].at(-1);
  if (!declaracao) return false;
  const entre = semStrings.slice(declaracao.index, indice);
  // O parametro de mesmo nome de um componente aninhado e outro valor.
  const parametro = `\\([^()]*(?<![.\\w])${nome}\\b[^()]*\\)`;
  return (
    !/\n(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|class)\b/.test(entre) &&
    !new RegExp(`${parametro}\\s*=>|\\bfunction\\s*\\w*\\s*${parametro}`).test(entre)
  );
}

/** O periodo controlado que nunca e `undefined`: literal, constante, ou estado que comeca preenchido ou com `null`. */
function periodoFixo(codigo, semStrings, expressao = '', indice) {
  if (/^(\{|null$)/.test(expressao)) return true;
  return (
    /^[A-Za-z_]\w*$/.test(expressao) &&
    (periodoDaFuncao(semStrings, expressao, indice) ||
      !!constanteDoArquivo(codigo, semStrings, expressao)?.startsWith('{'))
  );
}

/**
 * Propriedades do `ChartTimeline` sem efeito ou com armadilha. So vale para o componente importado da biblioteca e para
 * o que esta escrito no arquivo: com `{...props}`, nada e apontado.
 */
function verificarLinhaDoTempo(codigo, semStrings, achar) {
  const nomes = importadosDaBiblioteca(codigo, ['ChartTimeline']);
  if (!nomes.size) return;

  for (const { 1: nome, index } of semStrings.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    if (!nomes.has(nome)) continue;
    const { atributos, espalha } = atributosDaTag(codigo.slice(index, fimDaTag(codigo, index)));
    if (espalha) continue;
    const sugerir = (regra, mensagem) => achar(index + 1, regra, mensagem);
    const tem = (propriedade) => atributos.has(propriedade);
    const expressao = (propriedade) => atributos.get(propriedade)?.expressao;
    const ligada = (propriedade) => atributos.get(propriedade) === true || expressao(propriedade) === 'true';
    const desligada = (propriedade) => !tem(propriedade) || expressao(propriedade) === 'false';
    const escrito = (propriedade) => {
      const valor = expressao(propriedade);
      return /^[A-Za-z_]\w*$/.test(valor ?? '') ? (constanteDoArquivo(codigo, semStrings, valor) ?? valor) : valor;
    };
    const itens = (propriedade) => itensDoArray(escrito(propriedade));

    if (ligada('virtualized') && !tem('height')) {
      sugerir(
        'virtualizacao-sem-altura',
        '`virtualized` sem `height`: todas as linhas continuam desenhadas. A virtualização precisa da altura da área das linhas, como `height={480}` ou `height="fill"`.',
      );
    }

    const comSeries = ['segments', 'states', 'milestones'].filter((p) => tem(p) && itens(p)?.length !== 0);
    if (!tem('series') && comSeries.length && (!tem('readings') || comSeries.includes('milestones'))) {
      const escritas = tem('readings') ? ['milestones'] : comSeries;
      sugerir(
        'series-ausentes',
        `${escritas.map((p) => `\`${p}\``).join(', ')} sem \`series\`: nada disso é desenhado. Cada item aponta para o \`label\` de uma série, e \`series\` só é dispensável para as \`readings\`.`,
      );
    }

    const fixo = periodoFixo(codigo, semStrings, expressao('visibleRange'), index);
    if (ligada('zoomable') && !tem('onVisibleRangeChange') && fixo) {
      sugerir(
        'periodo-travado',
        '`visibleRange` com `zoomable` e sem `onVisibleRangeChange`: o período fica controlado e o zoom não muda a vista. Alternativas: guardar o valor de `onVisibleRangeChange`, ou `defaultVisibleRange` para o período inicial.',
      );
    }

    const menor = expressao('minVisibleRange');
    if (
      atributos.get('timeScale') === 'dayHours' &&
      /^[\d_]+(?:\s*\*\s*[\d_]+)*$/.test(menor ?? '') &&
      menor.split('*').reduce((total, fator) => total * Number(fator.replace(/_/g, '')), 1) > 24
    ) {
      sugerir(
        'periodo-travado',
        '`minVisibleRange` acima de 24 com `timeScale="dayHours"`: a unidade ali é a hora, e o dia inteiro já é menor que esse mínimo, então não há zoom. Uma hora é `minVisibleRange={1}`.',
      );
    }

    const dependencias = itens('dependencies');
    if (tem('dependencies') && dependencias?.length !== 0) {
      const intervalos = itens('segments');
      const marcos = tem('milestones') ? itens('milestones') : [];
      const semIntervalos = !tem('segments') && (tem('readings') || tem('states'));
      const chaves = [...(intervalos ?? []), ...(marcos ?? [])].map((item) =>
        objetoAberto(item) ? campoDoObjeto(item, 'key') : null,
      );
      const pontas = (dependencias ?? []).flatMap((item) =>
        objetoAberto(item) ? [campoDoObjeto(item, 'from'), campoDoObjeto(item, 'to')] : [],
      );
      const perdidas = [...new Set(pontas.filter((ponta) => ponta && !chaves.includes(ponta)))];

      if (
        !tem('milestones') &&
        (semIntervalos || (intervalos?.length && chaves.every((chave) => chave === undefined)))
      ) {
        sugerir(
          'dependencia-sem-chave',
          semIntervalos
            ? '`dependencies` sem `segments` nem `milestones`: nenhuma seta é desenhada. Só intervalos de `segments` e marcos têm a `key` a que `from` e `to` apontam.'
            : '`dependencies` com `segments` sem `key`: nenhuma seta é desenhada. `from` e `to` apontam para a `key` de um intervalo ou de um marco.',
        );
      } else if (intervalos?.length && marcos && !chaves.includes(null) && perdidas.length) {
        sugerir(
          'dependencia-sem-chave',
          `\`dependencies\` aponta para ${perdidas.map((ponta) => `\`${ponta}\``).join(', ')}, que não é \`key\` de nenhum intervalo nem marco: essa seta não é desenhada.`,
        );
      }
    }

    const semFaixas = !tem('thresholds') || itens('thresholds')?.length === 0;
    if (tem('readings') && semFaixas) {
      sugerir(
        'leituras-sem-faixas',
        "`readings` sem `thresholds`: as leituras não são desenhadas. As faixas classificam cada valor, como `thresholds={[{ to: 60, label: 'Normal', intent: 'positive' }, { label: 'Crítico', intent: 'negative' }]}`.",
      );
    }

    const vencidas = ['segments', 'states'].filter((propriedade) => itens(propriedade)?.length);
    if (vencidas.length && !semFaixas && itens('readings')?.length) {
      const nomeadas = vencidas.map((propriedade) => `\`${propriedade}\``).join(' e ');
      sugerir(
        'leituras-em-conflito',
        `\`readings\` junto de ${nomeadas}: só as leituras são desenhadas. O gráfico recebe uma fonte por vez; a outra pode sair.`,
      );
    }

    const semZoom = desligada('zoomable');
    const semSetas = atributos.get('showDependencies') === 'hidden';
    const semEfeito = [
      [semZoom, ['showZoomControls', 'onVisibleRangeChange'], 'sem `zoomable`'],
      [semZoom && !tem('visibleRange') && !tem('defaultVisibleRange'), ['minVisibleRange'], 'sem `zoomable`'],
      [desligada('virtualized'), ['overscan'], 'sem `virtualized`'],
      [
        !tem('dependencies'),
        ['onDependencyClick', 'onDependencyHover', 'showDependencies', 'highlightDependencies'],
        'sem `dependencies`',
      ],
      [
        tem('dependencies') && semSetas,
        ['onDependencyClick', 'onDependencyHover'],
        'com `showDependencies="hidden"`, que não desenha as setas',
      ],
      [
        tem('dependencies') &&
          atributos.get('showDependencies') === 'onHover' &&
          atributos.get('highlightDependencies') === 'none',
        ['showDependencies'],
        'em `onHover` com `highlightDependencies="none"`, que não realça caminho algum: as setas nunca aparecem',
      ],
      [!tem('milestones'), ['onMilestoneClick', 'showMilestoneLabels'], 'sem `milestones`'],
      [!tem('readings'), ['thresholds', 'formatReading', 'thresholdRanges'], 'sem `readings`'],
    ].flatMap(([falta, propriedades, motivo]) => {
      const escritas = falta ? propriedades.filter(tem) : [];
      return escritas.length ? [`${escritas.map((p) => `\`${p}\``).join(', ')} ${motivo}`] : [];
    });
    if (semEfeito.length) sugerir('cronograma-sem-efeito', `Sem efeito em \`${nome}\`: ${semEfeito.join('; ')}.`);
  }
}

const COM_ZOOM_NAS_CATEGORIAS = ['ChartLine', 'ChartArea', 'ChartBar', 'ChartCombo'];
const SEM_ZOOM = [
  'ChartBullet',
  'ChartDonut',
  'ChartGauge',
  'ChartHeatmap',
  'ChartPie',
  'ChartRadial',
  'ChartSankey',
  'ChartScatter',
  'ChartSunburst',
  'ChartTreemap',
  'ChartWaterfall',
  'Sparkline',
];
const PROPRIEDADES_DE_ZOOM = [
  'zoomable',
  'visibleRange',
  'defaultVisibleRange',
  'onVisibleRangeChange',
  'overview',
  'showZoomControls',
  'minVisibleCategories',
];
const PONTA_SEM_INDICE = /^(?:new Date\([^()]*\)|Date\.(?:now|parse|UTC)\([^()]*\)|(["'`])(?:(?!\1)[^\\])*\1)$/;

/**
 * Zoom das categorias nos graficos cartesianos. Como no `ChartTimeline`: so o componente importado da biblioteca, so o
 * que esta escrito no arquivo, e nada com `{...props}`.
 */
function verificarZoom(codigo, semStrings, achar) {
  const nomes = importadosDaBiblioteca(codigo, [...COM_ZOOM_NAS_CATEGORIAS, ...SEM_ZOOM]);
  if (!nomes.size) return;

  for (const { 1: nome, index } of semStrings.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    if (!nomes.has(nome)) continue;
    const { atributos, espalha } = atributosDaTag(codigo.slice(index, fimDaTag(codigo, index)));
    if (espalha) continue;
    const sugerir = (regra, mensagem) => achar(index + 1, regra, mensagem);
    const tem = (propriedade) => atributos.has(propriedade);
    const expressao = (propriedade) => atributos.get(propriedade)?.expressao;
    const ligada = (propriedade) => atributos.get(propriedade) === true || expressao(propriedade) === 'true';
    const desligada = (propriedade) => !tem(propriedade) || expressao(propriedade) === 'false';
    const nomear = (propriedades) => propriedades.map((p) => `\`${p}\``).join(', ');

    if (SEM_ZOOM.includes(nomes.get(nome))) {
      const escritas = PROPRIEDADES_DE_ZOOM.filter((p) => (p === 'zoomable' ? !desligada(p) : tem(p)));
      if (escritas.length) {
        sugerir(
          'zoom-indisponivel',
          `${nomear(escritas)} sem efeito: \`${nome}\` não tem zoom. O zoom das categorias é de ${nomear(COM_ZOOM_NAS_CATEGORIAS)}.`,
        );
      }
      continue;
    }

    const semIndice = ['visibleRange', 'defaultVisibleRange'].filter((propriedade) => {
      const valor = expressao(propriedade) ?? '';
      const escrito = /^[A-Za-z_]\w*$/.test(valor) ? constanteDoArquivo(codigo, semStrings, valor) : valor;
      return (
        !!escrito &&
        objetoAberto(escrito) &&
        ['start', 'end'].some((ponta) => PONTA_SEM_INDICE.test(trechoDoCampo(escrito, ponta) ?? ''))
      );
    });
    if (semIndice.length) {
      sugerir(
        'faixa-sem-indice',
        `${nomear(semIndice)} com data ou texto: a faixa é ignorada ou sai em outro trecho. \`start\` e \`end\` são índices de \`categories\`, com as duas pontas incluídas, como \`{ start: 0, end: 11 }\`.`,
      );
    }

    const fixo = periodoFixo(codigo, semStrings, expressao('visibleRange'), index);
    if (ligada('zoomable') && !tem('onVisibleRangeChange') && fixo) {
      sugerir(
        'faixa-travada',
        '`visibleRange` com `zoomable` e sem `onVisibleRangeChange`: a faixa fica controlada e o zoom não muda a vista. Alternativas: guardar o valor de `onVisibleRangeChange`, ou `defaultVisibleRange` para a faixa inicial.',
      );
    }

    if (ligada('zoomable') && expressao('showZoomControls') === 'false' && !tem('visibleRange')) {
      sugerir(
        'zoom-sem-alternativa',
        '`showZoomControls={false}` sem `visibleRange`: fora do teclado, aproximar depende de arrasto ou pinça (WCAG 2.5.7), e `overview` só move a faixa sem arrasto, sem mudar o tamanho dela. Alternativas: os controles da biblioteca, ou controles do produto sobre `visibleRange` e `onVisibleRangeChange`.',
      );
    }

    const semZoom = desligada('zoomable');
    const semEfeito = [
      [semZoom, ['showZoomControls', 'onVisibleRangeChange'], 'sem `zoomable`'],
      [semZoom && !desligada('overview'), ['overview'], 'sem `zoomable`'],
      [semZoom && !tem('visibleRange') && !tem('defaultVisibleRange'), ['minVisibleCategories'], 'sem `zoomable`'],
      [fixo, ['defaultVisibleRange'], 'com `visibleRange` controlado, que vale no lugar dela'],
    ].flatMap(([falta, propriedades, motivo]) => {
      const escritas = falta ? propriedades.filter(tem) : [];
      return escritas.length ? [`${nomear(escritas)} ${motivo}`] : [];
    });
    if (semEfeito.length) sugerir('zoom-sem-efeito', `Sem efeito em \`${nome}\`: ${semEfeito.join('; ')}.`);
  }
}

const PROPRIEDADES_DE_ROTA = [
  'flowWidth',
  'flowMinWidth',
  'flowMaxWidth',
  'flowColor',
  'flowCurvature',
  'flowArrow',
  'flowValueLabel',
  'onFlowClick',
  'onFlowHover',
];

/** O texto de um campo do primeiro nivel do objeto literal; `undefined` sem o campo. */
function trechoDoCampo(item, campo) {
  const marca = new RegExp(`^(['"]?)${campo}\\1\\s*(?::\\s*([^]*))?$`);
  for (const entrada of itensDoArray(`[${item.slice(1, -1)}]`) ?? []) {
    const achado = entrada.match(marca);
    if (achado) return achado[2] ?? campo;
  }
  return undefined;
}

const soTexto = (trecho) => trecho?.match(/^(['"])([^'"\\]*)\1$/)?.[2];

/** Rotas do `ChartMap`: mesmo criterio do zoom, so o que esta escrito no arquivo e nada com `{...props}`. */
function verificarRotas(codigo, semStrings, achar) {
  const nomes = importadosDaBiblioteca(codigo, ['ChartMap']);
  if (!nomes.size) return;

  for (const { 1: nome, index } of semStrings.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    if (!nomes.has(nome)) continue;
    const { atributos, espalha } = atributosDaTag(codigo.slice(index, fimDaTag(codigo, index)));
    if (espalha) continue;
    const sugerir = (regra, mensagem) => achar(index + 1, regra, mensagem);
    const tem = (propriedade) => atributos.has(propriedade);
    const expressao = (propriedade) => atributos.get(propriedade)?.expressao;
    const resolver = (valor) =>
      /^[A-Za-z_]\w*$/.test(valor ?? '') ? (constanteDoArquivo(codigo, semStrings, valor) ?? valor) : valor;
    const itens = (valor) => itensDoArray(resolver(valor));
    const texto = (propriedade) =>
      typeof atributos.get(propriedade) === 'string' ? atributos.get(propriedade) : soTexto(expressao(propriedade));

    const clicaveis = itens(expressao('clickableMarks'))?.some((item) => soTexto(item) === 'flow');
    const retornos = ['onMarkClick', 'onHover'].filter((p) => {
      const funcao = expressao(p) ?? '';
      const marca = funcao.match(/^\(?\s*([A-Za-z_]\w*)[^=()]*\)?\s*=>/)?.[1];
      return (
        !!marca &&
        new RegExp(
          `(?<![.\\w])${marca}\\??\\.kind\\s*(?:===?\\s*(['"])flow\\1|\\)\\s*\\{[^]*?\\bcase\\s*(['"])flow\\2)`,
        ).test(funcao)
      );
    });
    if (clicaveis || retornos.length) {
      sugerir(
        'clique-de-rota',
        `${(clicaveis ? ['clickableMarks', ...retornos] : retornos).map((p) => `\`${p}\``).join(', ')} à espera de rota: \`onMarkClick\`, \`onHover\` e \`clickableMarks\` só conhecem regiões e marcadores. As rotas avisam em \`onFlowClick\` e \`onFlowHover\`.`,
      );
    }

    if (!tem('flows')) {
      const escritas = PROPRIEDADES_DE_ROTA.filter(tem);
      if (escritas.length) {
        sugerir(
          'rotas-sem-efeito',
          `${escritas.map((p) => `\`${p}\``).join(', ')} sem \`flows\`: não há rota no mapa.`,
        );
      }
      continue;
    }

    const series = itens(expressao('flows'));
    if (series?.length === 0 || expressao('flows') === 'undefined') continue;

    if (!tem('markers') || expressao('markers') === 'undefined' || itens(expressao('markers'))?.length === 0) {
      sugerir(
        'rotas-sem-marcadores',
        '`flows` sem pontos em `markers`: nenhuma rota é desenhada. `source` e `target` são os `id` dos pontos de `markers`.',
      );
    }

    const curvatura = expressao('flowCurvature');
    if (/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(curvatura ?? '') && (Number(curvatura) < 0 || Number(curvatura) > 1)) {
      sugerir(
        'curvatura-fora-do-intervalo',
        `\`flowCurvature={${curvatura}}\` fora de 0 a 1: vale o limite mais próximo. 0 é reta; o padrão é 0.25.`,
      );
    }

    const pintadas = tem('data') && expressao('data') !== 'undefined' && itens(expressao('data'))?.length !== 0;
    if (texto('flowColor') === 'value' && pintadas) {
      const escala = resolver(expressao('colorScale'));
      const tipo = escala && objetoAberto(escala) ? soTexto(trechoDoCampo(escala, 'type')) : undefined;
      if (!tem('colorScale') || ['sequential', 'diverging', 'classes'].includes(tipo)) {
        sugerir(
          'rotas-sobre-escala',
          '`flowColor="value"` sobre regiões pintadas pela rampa: duas escalas de cor no mesmo desenho se confundem. Alternativas: `flowColor` `series`, `source` ou `target`, com a medida na espessura, ou `colorScale={{ type: \'none\' }}`.',
        );
      }
    }

    const pontos = itens(expressao('markers'))?.map((item) =>
      objetoAberto(item) ? itens(trechoDoCampo(item, 'points')) : undefined,
    );
    const ids = pontos
      ?.flatMap((lista) => lista ?? [undefined])
      .map((ponto) => (ponto && objetoAberto(ponto) ? soTexto(trechoDoCampo(ponto, 'id')) : undefined));
    const conhecidos = ids?.every((id) => id !== undefined) ? new Set(ids) : undefined;
    const perdidas = new Set();
    let lacos = false;

    for (const serie of series ?? []) {
      if (!objetoAberto(serie)) continue;
      for (const rota of itens(trechoDoCampo(serie, 'links')) ?? []) {
        if (!objetoAberto(rota)) continue;
        const [origem, destino] = ['source', 'target'].map((campo) => soTexto(trechoDoCampo(rota, campo)));
        if (origem !== undefined && origem === destino) lacos = true;
        for (const ponta of [origem, destino]) {
          if (ponta !== undefined && conhecidos && !conhecidos.has(ponta)) perdidas.add(ponta);
        }
      }
    }

    const motivos = [
      perdidas.size && `${[...perdidas].map((id) => `\`${id}\``).join(', ')} não é \`id\` de ponto de \`markers\``,
      lacos && 'há rota com `source` igual a `target`',
    ].filter(Boolean);
    if (motivos.length)
      sugerir(
        'rota-sem-ponta',
        `Rota que não é desenhada: ${motivos.join('; ')}. \`source\` e \`target\` são \`id\` de dois pontos diferentes de \`markers\`: acrescente o ponto que falta ou corrija o \`id\`; o que fica no mesmo lugar é medida do marcador, e não rota.`,
      );
  }
}

const MODIFICADORES = {
  mod: 'Mod',
  '⌘': 'Meta',
  cmd: 'Meta',
  command: 'Meta',
  meta: 'Meta',
  '⌥': 'Alt',
  alt: 'Alt',
  opt: 'Alt',
  option: 'Alt',
  '⇧': 'Shift',
  shift: 'Shift',
  '⌃': 'Control',
  ctrl: 'Control',
  control: 'Control',
};

/** O texto entre aspas de uma constante declarada uma vez só no arquivo. */
function textoDaConstante(codigo, semStrings, nome) {
  if (!/^[A-Za-z_]\w*$/.test(nome ?? '')) return undefined;
  const vinculos = [...semStrings.matchAll(new RegExp(`\\b(?:const|let|var|function)\\s+${nome}\\b`, 'g'))];
  const noEscopo = semStrings.replace(/=\s*\{\s*\w+\s*\}/g, '');
  if (vinculos.length !== 1 || new RegExp(`[{,(]\\s*${nome}\\s*[,})=:]`).test(noEscopo)) return undefined;
  return codigo.slice(vinculos[0].index).match(/^const\s+\w+(?:\s*:\s*string)?\s*=\s*((['"])[^'"\\\n]*\2)/)?.[1];
}

/** As combinações de um `shortcut`, separadas como a biblioteca as separa. */
function combinacoesDoAtalho(atalho) {
  return atalho
    .replace(/\s*\+\s*/g, '+')
    .replace(/([^+]),/g, '$1 ')
    .split(/\s+/)
    .filter(Boolean)
    .map((combinacao) => {
      const partes = combinacao.replace(/([⌘⌥⇧⌃])(?=[^+])/g, '$1+').match(/[^+]+|\+$/g) ?? [];
      const tecla = partes.pop() ?? '';
      return { tecla, modificadores: partes.map((parte) => MODIFICADORES[parte.toLowerCase()] ?? parte) };
    });
}

/** Sugestão para o `shortcut` da paleta: primeiro a forma que não abre como escrito, depois a retida pelo navegador. */
function verificarAtalho(atalho, sugerir) {
  const combinacoes = combinacoesDoAtalho(atalho);
  const conhecidos = new Set(Object.values(MODIFICADORES));
  const invalida = combinacoes.some(
    ({ tecla, modificadores }) =>
      MODIFICADORES[tecla.toLowerCase()] ||
      modificadores.some((m) => !conhecidos.has(m)) ||
      (tecla.length > 1 && /[^\p{L}\p{N}↑↓←→↵⇥⌫]/u.test(tecla)),
  );
  if (invalida) {
    sugerir(
      'atalho-invalido',
      `\`shortcut="${atalho}"\` não abre como escrito: as teclas de uma combinação se ligam por \`+\`, e o espaço ou a vírgula separam atalhos diferentes. A forma prevista é como \`Mod+K\` ou \`Mod+Shift+P\`.`,
    );
    return;
  }

  const com = (modificador) => combinacoes.some((c) => c.modificadores.includes(modificador));
  if (com('Meta') && !com('Control') && !com('Mod')) {
    sugerir(
      'atalho-invalido',
      `\`shortcut="${atalho}"\` só vale com a tecla ⌘: no Windows e no Linux, a paleta não abre por ele. \`Mod\` vale Ctrl, ou ⌘ no macOS.`,
    );
    return;
  }

  const retida = combinacoes.some(
    ({ tecla, modificadores }) =>
      /^[ntw]$/i.test(tecla) &&
      !modificadores.includes('Alt') &&
      modificadores.some((m) => /^(Mod|Control|Meta)$/.test(m)),
  );
  if (retida) {
    sugerir(
      'atalho-reservado',
      `\`shortcut="${atalho}"\` é retido pelo navegador (janela nova, aba nova ou fechar), e a página não o recebe. Alternativa: outra tecla, como \`Mod+K\`.`,
    );
  }
}

/** Posição seguinte ao elemento que abre em `inicio`. */
function fimDoElemento(codigo, semStrings, nome, inicio) {
  const abertura = fimDaTag(codigo, inicio);
  if (codigo[abertura - 1] === '/') return abertura + 1;
  const marcas = new RegExp(`<(/?)${nome.replace(/\./g, '\\.')}(?=[\\s/>])`, 'g');
  marcas.lastIndex = abertura;
  let profundidade = 1;
  for (let marca = marcas.exec(semStrings); marca; marca = marcas.exec(semStrings)) {
    if (marca[1]) {
      if (--profundidade === 0) return semStrings.indexOf('>', marca.index) + 1;
    } else if (codigo[fimDaTag(codigo, marca.index) - 1] !== '/') profundidade++;
  }
  return undefined;
}

const VAZIO_DE_JSX = /^(?:\s|\{\s*\})*/;

/** O primeiro elemento HTML solto entre os painéis, que o `Splitter` ignora. */
function elementoForaDePainel(codigo, semStrings, de) {
  for (let i = de; ;) {
    i += codigo.slice(i).match(VAZIO_DE_JSX)[0].length;
    const nome = semStrings.slice(i).match(/^<([A-Za-z][\w.]*)/)?.[1];
    if (!nome || /^[a-z][\w-]*$/.test(nome)) return nome;
    i = fimDoElemento(codigo, semStrings, nome, i);
    if (i === undefined) return undefined;
  }
}

/** A lista de dentro de uma função ou de um `useMemo` que só a devolve, como `(alvo) => [...]`. */
function listaDevolvida(valor) {
  const memo = valor?.match(/^(?:React\.)?useMemo(?:<[^()]*>)?\(\s*([^]*),\s*\[[^\]]*\]\s*,?\s*\)$/);
  return (memo?.[1] ?? valor)?.replace(/^(?:\([^()]*\)|\w+)\s*=>\s*(?=\[)/, '');
}

/** Quantos painéis há entre a abertura e o fechamento; `undefined` com outro filho, que pode trazer painéis. */
function paineisLiterais(codigo, semStrings, painel, de) {
  const abre = new RegExp(`^<${painel.replace(/\./g, '\\.')}(?=[\\s/>])`);
  let i = de;
  for (let total = 0; ; total++) {
    i += codigo.slice(i).match(VAZIO_DE_JSX)[0].length;
    if (semStrings.startsWith('</', i)) return total;
    if (!abre.test(semStrings.slice(i))) return undefined;
    i = fimDoElemento(codigo, semStrings, painel, i);
    if (i === undefined) return undefined;
  }
}

/**
 * `Splitter`, `CommandPalette`, `ContextMenu` e os itens do `Menu`. Mesmo critério dos gráficos: só o componente
 * importado da biblioteca e o que está escrito no arquivo.
 */
function verificarInteracoes(codigo, semStrings, achar) {
  const nomes = importadosDaBiblioteca(codigo, ['Splitter', 'CommandPalette', 'ContextMenu', 'Menu']);
  if (!nomes.size) return;

  const soltos = new Set();
  for (const { 1: renomeado, 2: desestruturada, 3: direto, 4: origem } of semStrings.matchAll(
    /\bconst\s+(?:\{\s*Panel(?:\s*:\s*(\w+))?\s*\}\s*=\s*([\w.]+)|(\w+)\s*=\s*([\w.]+)\.Panel)\s*(?:;|\n|$)/g,
  )) {
    if (nomes.get(desestruturada ?? origem) === 'Splitter') soltos.add(direto ?? renomeado ?? 'Panel');
  }

  for (const { 1: nome, index } of semStrings.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    const painel =
      soltos.has(nome) || (nome.endsWith('.Panel') && nomes.get(nome.slice(0, -'.Panel'.length)) === 'Splitter');
    const peca = painel ? 'Splitter.Panel' : nomes.get(nome);
    if (!peca) continue;

    const fim = fimDaTag(codigo, index);
    const { atributos, espalha } = atributosDaTag(codigo.slice(index, fim));
    const sugerir = (regra, mensagem) => achar(index + 1, regra, mensagem);
    const tem = (propriedade) => atributos.has(propriedade) && atributos.get(propriedade)?.expressao !== 'undefined';
    const expressao = (propriedade) => atributos.get(propriedade)?.expressao;
    const falsa = (propriedade) => expressao(propriedade) === 'false';
    const desligada = (propriedade) => !tem(propriedade) || falsa(propriedade);
    const nomear = (propriedades) => propriedades.map((p) => `\`${p}\``).join(', ');

    if (peca === 'Splitter.Panel') {
      if (espalha) continue;
      if (!tem('label') || atributos.get('label') === '') {
        sugerir(
          'painel-sem-nome',
          '`Splitter.Panel` sem `label`: a divisória fica sem nome para o leitor de tela. O `label` diz o que o painel é, como `label="navegação"`.',
        );
      }
      const semEfeito = ['collapsedSize', 'onCollapsedChange'].filter(tem);
      if (desligada('collapsible') && semEfeito.length) {
        sugerir('painel-sem-efeito', `${nomear(semEfeito)} sem efeito sem \`collapsible\`: o painel não recolhe.`);
      }
      continue;
    }

    if (peca === 'Splitter') {
      if (!espalha && tem('sizes') && !tem('onSizesChange') && !tem('onSizesCommit') && desligada('disabled')) {
        sugerir(
          'paineis-travados',
          '`sizes` sem `onSizesChange`: os tamanhos ficam controlados e a divisória não os muda. Alternativas: guardar o valor de `onSizesChange`, ou `defaultSizes` para o tamanho inicial.',
        );
      }
      const solto = codigo[fim - 1] === '/' ? undefined : elementoForaDePainel(codigo, semStrings, fim + 1);
      if (solto) {
        sugerir(
          'filho-fora-de-painel',
          `\`<${solto}>\` direto no \`Splitter\` não aparece: só os \`Splitter.Panel\` são desenhados. O conteúdo vai dentro de um painel.`,
        );
        continue;
      }
      const paineis =
        codigo[fim - 1] === '/'
          ? espalha || tem('children')
            ? undefined
            : 0
          : paineisLiterais(codigo, semStrings, `${nome}.Panel`, fim + 1);
      if (paineis < 2) {
        sugerir(
          'paineis-insuficientes',
          `\`Splitter\` com ${paineis === 0 ? 'nenhum painel' : 'um painel só'}: não há divisória. São dois ou mais \`Splitter.Panel\`.`,
        );
      }
      continue;
    }

    if (peca === 'CommandPalette') {
      const atalho =
        typeof atributos.get('shortcut') === 'string'
          ? atributos.get('shortcut')
          : soTexto(textoDaConstante(codigo, semStrings, expressao('shortcut')) ?? expressao('shortcut'));
      if (atalho) verificarAtalho(atalho, sugerir);

      if (!espalha && tem('open') && !falsa('open') && !tem('onOpenChange')) {
        sugerir(
          'paleta-travada',
          '`open` sem `onOpenChange`: a abertura fica controlada, e o Esc, a escolha e o atalho não a mudam. Alternativas: guardar o valor de `onOpenChange`, ou `defaultOpen` para só começar aberta.',
        );
      }

      if (!espalha) {
        const semEfeito = [
          ['searchDelay', 'onSearch'],
          ['shortcutInFields', 'shortcut'],
        ].filter(([propriedade, falta]) => tem(propriedade) && !tem(falta));
        if (semEfeito.length) {
          sugerir(
            'paleta-sem-efeito',
            `Sem efeito em \`${nome}\`: ${semEfeito.map(([p, falta]) => `\`${p}\` sem \`${falta}\``).join('; ')}.`,
          );
        }
      }
    }

    if (peca === 'ContextMenu') {
      const semEfeito = [
        tem('longPressDelay') && falsa('longPress') && '`longPressDelay` com `longPress={false}`',
        ...['open', 'defaultOpen', 'placement']
          .filter(tem)
          .map((p) => `\`${p}\`, que a peça não tem: o menu abre pelo gesto, na posição dele`),
      ].filter(Boolean);
      if (semEfeito.length) {
        sugerir('menu-de-contexto-sem-efeito', `Sem efeito em \`${nome}\`: ${semEfeito.join('; ')}.`);
      }

      if (codigo[fim - 1] !== '/') {
        const alvo = semStrings.slice(fim + 1 + codigo.slice(fim + 1).match(VAZIO_DE_JSX)[0].length);
        if (/^<(?:>|(?:React\.)?Fragment[\s>])/.test(alvo)) {
          sugerir(
            'menu-de-contexto-alvo',
            'Fragmento como alvo do `ContextMenu`: ele não recebe os eventos, e o menu não abre. O alvo é um elemento só, como uma `div`.',
          );
        }
      }
    }

    const resolver = (valor) =>
      /^[A-Za-z_]\w*$/.test(valor ?? '') ? (constanteDoArquivo(codigo, semStrings, valor) ?? valor) : valor;
    const ignorados = new Set();
    const procurar = (valor) => {
      for (const item of itensDoArray(listaDevolvida(resolver(valor))) ?? []) {
        if (!objetoAberto(item)) continue;
        const lista = trechoDoCampo(item, 'items');
        if (lista === undefined || lista === 'undefined') continue;
        const acoes = ['onSelect', 'href', 'linkProps'].map((campo) => trechoDoCampo(item, campo));
        if (acoes.some((acao) => acao !== undefined && acao !== 'undefined')) {
          ignorados.add(item.match(/\blabel\s*:\s*(['"])([^'"\\]*)\1/)?.[2] ?? 'um item');
        }
        procurar(lista);
      }
    };
    procurar(expressao('items'));
    procurar(expressao('recentItems'));
    if (ignorados.size) {
      sugerir(
        'item-com-lista-e-acao',
        `Item com \`items\` e ação em \`${nome}\` (${[...ignorados].join(', ')}): o \`onSelect\` não é chamado e o \`href\` não é seguido, porque escolher o item abre a lista. A ação cabe num item de dentro.`,
      );
    }
  }
}

const PROPRIEDADES_DE_ARVORE = [
  'autoScroll',
  'canDrop',
  'group',
  'listId',
  'expandedKeys',
  'defaultExpandedKeys',
  'onExpandedKeysChange',
];

/** A lista escrita no elemento, numa constante do arquivo ou no começo de um `useState` ou `useMemo`. */
function listaEscrita(codigo, semStrings, valor) {
  if (!/^[A-Za-z_]\w*$/.test(valor ?? '')) return valor;
  const estados = [
    ...semStrings.matchAll(
      new RegExp(
        `\\bconst\\s+(?:\\[\\s*${valor}\\s*(?:,\\s*\\w*\\s*)?\\]\\s*=\\s*(?:React\\.)?useState|${valor}\\s*=\\s*(?:React\\.)?useMemo)(?:<[^()]*>)?\\(\\s*(?:\\(\\s*\\)\\s*=>\\s*)?`,
        'g',
      ),
    ),
  ];
  if (!estados.length) return constanteDoArquivo(codigo, semStrings, valor);
  if (estados.length > 1) return undefined;
  const inicio = estados[0].index + estados[0][0].length;
  const nome = semStrings.slice(inicio).match(/^([A-Za-z_]\w*)\s*[,)]/)?.[1];
  if (nome) {
    const semUso = semStrings.slice(0, inicio) + ' '.repeat(nome.length) + semStrings.slice(inicio + nome.length);
    return constanteDoArquivo(codigo, semUso, nome);
  }
  if (semStrings[inicio] !== '[') return undefined;
  let profundidade = 0;
  for (let i = inicio; i < semStrings.length; i++) {
    if ('[{('.includes(semStrings[i])) profundidade++;
    else if (']})'.includes(semStrings[i]) && --profundidade === 0) return codigo.slice(inicio, i + 1);
  }
  return undefined;
}

/** A propriedade que pode faltar: a expressão tem uma condição fora do corpo de uma função. */
function podeFaltar(expressao = '') {
  const funcao = /^(?:async\s+)?(?:function\b|(?:\w+|\([^()]*\))\s*(?::[^=]*)?=>)/;
  return !funcao.test(expressao) && /[?&|]/.test(expressao);
}

/** Os campos `children` e `level` escritos nos itens literais, em qualquer profundidade. */
function camposDosItens(lista, campos = new Set()) {
  for (const item of itensDoArray(lista) ?? []) {
    if (!objetoAberto(item)) continue;
    const filhos = trechoDoCampo(item, 'children');
    if (filhos !== undefined && filhos !== 'undefined') campos.add('children');
    const nivel = trechoDoCampo(item, 'level');
    if (nivel !== undefined && nivel !== 'undefined') campos.add('level');
    camposDosItens(filhos, campos);
  }
  return campos;
}

/** `SortableList`, `LinkList.Group`, `IconTile`, `Card.Header` e `Alert`, com o critério das demais peças. */
function verificarApoio(codigo, semStrings, achar) {
  const nomes = importadosDaBiblioteca(codigo, ['SortableList', 'LinkList', 'IconTile', 'Card', 'Alert']);
  if (!nomes.size) return;

  const pecaDe = (nome) => {
    const [, base, parte] = nome.match(/^(.*)\.(Group|Header)$/) ?? [];
    if (parte === 'Group' && nomes.get(base) === 'LinkList') return 'LinkList.Group';
    if (parte === 'Header' && nomes.get(base) === 'Card') return 'Card.Header';
    const peca = nomes.get(nome);
    return ['SortableList', 'IconTile', 'Alert'].includes(peca) ? peca : undefined;
  };
  const grupos = [];

  for (const { 1: nome, index } of semStrings.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    const peca = pecaDe(nome);
    if (!peca) continue;

    const sugerir = (regra, mensagem) => achar(index + 1, regra, mensagem);
    if (peca === 'LinkList.Group') {
      if (grupos.some((grupo) => envolve(semStrings, codigo, grupo.nome, grupo.index, index))) {
        sugerir(
          'grupo-de-links-aninhado',
          `\`${nome}\` dentro de outro: há um nível de grupo só, e o item atual do grupo de dentro não abre o de fora. Alternativa: grupos lado a lado, na mesma \`LinkList\`.`,
        );
      }
      grupos.push({ nome, index });
    }

    const { atributos, espalha } = atributosDaTag(codigo.slice(index, fimDaTag(codigo, index)));
    if (espalha) continue;
    const tem = (propriedade) => atributos.has(propriedade) && atributos.get(propriedade)?.expressao !== 'undefined';
    const expressao = (propriedade) => atributos.get(propriedade)?.expressao;
    const nomear = (propriedades) => propriedades.map((p) => `\`${p}\``).join(', ');
    const semIcone = !tem('icon') || /^(?:null|false)$/.test(expressao('icon') ?? '');

    if (peca === 'SortableList') {
      const campos = camposDosItens(listaEscrita(codigo, semStrings, expressao('items')));

      if (!tem('onMove')) {
        const escritas = PROPRIEDADES_DE_ARVORE.filter(tem);
        if (campos.has('children')) escritas.push('children');
        if (escritas.length) {
          sugerir(
            'arvore-sem-onmove',
            `${nomear(escritas)} sem efeito sem \`onMove\`: a lista fica plana. A árvore é ligada por \`onMove\`, com o movimento aplicado por \`moveTreeItem\`.`,
          );
        }
        continue;
      }

      // Com `onMove` condicional, o `onReorder` e o `level` atendem a lista plana.
      const sempreArvore = !podeFaltar(expressao('onMove'));
      const semEfeito = [
        sempreArvore && tem('onReorder') && '`onReorder`, que não é chamado: o movimento chega por `onMove`',
        sempreArvore && campos.has('level') && '`level` nos itens: o aninhamento vem de `children`',
        tem('expandedKeys') &&
          tem('defaultExpandedKeys') &&
          !podeFaltar(expressao('expandedKeys')) &&
          '`defaultExpandedKeys`, porque `expandedKeys` controla os pais abertos',
      ].filter(Boolean);
      if (semEfeito.length)
        sugerir('arvore-sem-efeito', `Sem efeito na árvore de \`${nome}\`: ${semEfeito.join('; ')}.`);

      if (tem('group') && !tem('listId')) {
        sugerir(
          'arvore-grupo-sem-id',
          '`group` sem `listId`: `from` e `to` levam um identificador gerado, que o produto não reconhece. Cada lista do grupo tem o próprio `listId`.',
        );
      }
      if (tem('expandedKeys') && !tem('onExpandedKeysChange')) {
        sugerir(
          'arvore-travada',
          '`expandedKeys` sem `onExpandedKeysChange`: os pais ficam controlados e não abrem nem fecham. Alternativas: guardar o valor de `onExpandedKeysChange`, ou `defaultExpandedKeys` para o estado inicial.',
        );
      }
      continue;
    }

    if (peca === 'LinkList.Group') {
      const recolhivel = tem('collapsible') && expressao('collapsible') !== 'false';
      if (!recolhivel) {
        const escritas = ['expanded', 'defaultExpanded', 'onExpandedChange'].filter(tem);
        if (escritas.length) {
          sugerir(
            'grupo-de-links-sem-efeito',
            `${nomear(escritas)} sem efeito sem \`collapsible\`: o grupo fica sempre aberto.`,
          );
        }
        continue;
      }
      if (!tem('expanded')) continue;
      if (tem('defaultExpanded') && !podeFaltar(expressao('expanded'))) {
        sugerir(
          'grupo-de-links-sem-efeito',
          '`defaultExpanded` sem efeito com `expanded`, que controla o grupo e vale no lugar dele.',
        );
      }
      if (!tem('onExpandedChange')) {
        sugerir(
          'grupo-de-links-travado',
          '`expanded` sem `onExpandedChange`: o grupo fica controlado e o cabeçalho não o abre nem fecha. Alternativas: guardar o valor de `onExpandedChange`, ou `defaultExpanded` para o estado inicial.',
        );
      }
      continue;
    }

    if (peca === 'IconTile') {
      if (semIcone) {
        sugerir(
          'ladrilho-sem-icone',
          `\`${nome}\` sem \`icon\`: o ladrilho sai vazio. O ícone vai em \`icon\`, e não como filho.`,
        );
      }
      continue;
    }

    if (peca === 'Card.Header') {
      if (tem('iconTone') && semIcone) {
        sugerir('tom-sem-icone', '`iconTone` sem `icon`: não há ladrilho no cabeçalho, e o tom não aparece.');
      }
      continue;
    }

    const semBotao = ['dismissLabel', 'returnFocusRef'].filter(tem);
    if (!tem('onDismiss') && semBotao.length) {
      sugerir(
        'fechar-sem-efeito',
        `${nomear(semBotao)} sem efeito sem \`onDismiss\`: o aviso não tem botão de fechar.`,
      );
    }
  }
}

/** Aplica as correcoes exatas, menos as dos achados excetuados. Devolve o texto novo de cada arquivo alterado. */
export function corrigir(achados, ler = (arquivo) => readFileSync(arquivo, 'utf8')) {
  const porArquivo = new Map();
  for (const achado of achados)
    if (achado.correcao && !achado.excecao)
      porArquivo.set(achado.arquivo, [...(porArquivo.get(achado.arquivo) ?? []), achado.correcao]);

  const novos = new Map();
  for (const [arquivo, correcoes] of porArquivo) {
    let texto = ler(arquivo);
    let limite = Infinity;
    for (const { inicio, fim, texto: troca } of correcoes.sort((a, b) => b.inicio - a.inicio)) {
      if (fim > limite) continue;
      texto = texto.slice(0, inicio) + troca + texto.slice(fim);
      limite = inicio;
    }
    novos.set(arquivo, texto);
  }
  return novos;
}
