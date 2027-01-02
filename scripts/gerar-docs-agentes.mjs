import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Gera a documentacao de consulta rapida que viaja no pacote, em `dist/docs/`:
 *
 * - `index.md`, o indice curto: as regras que valem para toda tela, as trocas que mais erram, cada peca numa linha e
 *   os nomes de todos os tokens. Quem le e quem programa com a biblioteca, pessoa ou agente de codigo.
 * - `tokens.json`, os tokens no formato DTCG, com o valor no tema claro e no escuro.
 *
 * Tudo sai do catalogo, dos tokens e do `package.json`: nada aqui e escrito a mao fora deste script.
 */

const raiz = resolve(import.meta.dirname, '..');
const saida = resolve(raiz, 'dist/docs');
const ler = (caminho) => readFileSync(resolve(raiz, caminho), 'utf8');
const { name: pacote, version } = JSON.parse(ler('package.json'));

// ---------------------------------------------------------------------------------------------------------------------
// Tokens

const pastasDeTokens = ['primitive', 'semantic'];

/** Declaracoes `--pl-*` de um bloco de seletor, na ordem. */
function blocos(css) {
  const semComentario = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...semComentario.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, seletor, corpo]) => ({
    seletor: seletor.trim().replace(/\s+/g, ' '),
    declaracoes: [...corpo.matchAll(/(--pl-[\w-]+)\s*:\s*([^;]+);/g)].map(([, nome, valor]) => [
      nome,
      valor.trim().replace(/\s+/g, ' '),
    ]),
  }));
}

function tipo(nome, valor) {
  if (/^-?[\d.]+(px|rem|em|%)$/.test(valor)) return 'dimension';
  if (
    /^(#|rgba?\(|hsla?\(|color-mix\(|light-dark\()/.test(valor) ||
    /-(color|palette|chart|code|scrollbar|neutral|brand|status)-/.test(`${nome}-`)
  ) {
    return 'color';
  }
  if (/^[\d.]+m?s$/.test(valor)) return 'duration';
  if (/^cubic-bezier\(/.test(valor)) return 'cubicBezier';
  if (/^\d{3}$/.test(valor)) return 'fontWeight';
  if (/font-(body|heading|mono)$/.test(nome)) return 'fontFamily';
  if (/shadow|elevation/.test(nome)) return 'shadow';
  return undefined;
}

/** Papel do token, onde a documentacao o descreve em tabela. */
const papeis = new Map();
for (const arquivo of readdirSync(resolve(raiz, 'docs')).filter((f) => /^TOKENS.*\.md$/.test(f))) {
  for (const [, nome, papel] of ler(`docs/${arquivo}`).matchAll(/^\| `(--pl-[\w-]+)` \| ([^|]+) \|/gm)) {
    papeis.set(nome, papel.trim());
  }
}

const tokens = {};
const nomesPorGrupo = new Map();

for (const pasta of pastasDeTokens) {
  for (const arquivo of readdirSync(resolve(raiz, 'src/tokens', pasta))
    .filter((f) => f.endsWith('.css'))
    .sort()) {
    const grupo = `${pasta}/${arquivo.replace(/\.css$/, '')}`;
    const itens = {};

    for (const { seletor, declaracoes } of blocos(ler(`src/tokens/${pasta}/${arquivo}`))) {
      const escuro = seletor === '[data-theme="dark"]';
      const claro = !escuro && !seletor.includes('data-theme="dark"') && !seletor.includes(':not([data-theme])');

      for (const [nome, valor] of declaracoes) {
        const item = (itens[nome] ??= {});
        if (claro && item.$value === undefined) item.$value = valor;
        if (escuro) item.dark = valor;
      }
    }

    for (const [nome, item] of Object.entries(itens)) {
      if (item.$value === undefined) continue;
      const $type = tipo(nome, item.$value);
      tokens[grupo] ??= {};
      tokens[grupo][nome] = {
        $value: item.$value,
        ...($type && { $type }),
        ...(papeis.has(nome) && { $description: papeis.get(nome) }),
        ...(item.dark !== undefined && item.dark !== item.$value && { $extensions: { 'tema-escuro': item.dark } }),
      };
    }

    nomesPorGrupo.set(grupo, Object.keys(tokens[grupo] ?? {}));
  }
}

// Variaveis que a biblioteca le com padrao no ponto de uso e que o produto define: as tabelas de "Ganchos de aparencia"
// em `docs/TOKENS.md`. Nao sao tokens da biblioteca, mas sao publicas: o catalogo as traz com o papel e o padrao.
const GRUPO_DO_PRODUTO = 'produto/ganchos';
const ganchos =
  ler('docs/TOKENS.md')
    .split(/^### Ganchos de aparência\s*$/m)[1]
    ?.split(/^## /m)[0] ?? '';
for (const [, nome, papel, padrao] of ganchos.matchAll(/^\| `(--[\w-]+)` \| ([^|]+) \| ([^|]+) \|\r?$/gm)) {
  const valor = padrao.match(/`([^`]+)`/)?.[1] ?? padrao.trim();
  const $type = tipo(nome, valor);
  tokens[GRUPO_DO_PRODUTO] ??= {};
  tokens[GRUPO_DO_PRODUTO][nome] = {
    $value: valor,
    ...($type && { $type }),
    $description: `Definida pelo produto. ${papel.trim()}`,
    $extensions: { papel: 'definida pelo produto' },
  };
}
if (!tokens[GRUPO_DO_PRODUTO]?.['--pl-sheet-border'])
  throw new Error('docs/TOKENS.md: as tabelas de "Ganchos de aparência" não foram encontradas');
nomesPorGrupo.set(GRUPO_DO_PRODUTO, Object.keys(tokens[GRUPO_DO_PRODUTO]));

// ---------------------------------------------------------------------------------------------------------------------
// Componentes, do catalogo

const catalogo = ler('docs/COMPONENTS-CATALOG.md');
const secoes = [];
let atual;

for (const linha of catalogo.split(/\r?\n/)) {
  const titulo = linha.match(/^## \d+\. (.+)$/);
  if (titulo) {
    atual = { titulo: titulo[1], pecas: [] };
    secoes.push(atual);
    continue;
  }
  // A celula do nome pode juntar pecas: "`RadioGroup` com `Radio`".
  const peca = linha.match(/^\| (`[^|]*`[^|]*?) \| (.+?) \| Disponível \|$/);
  if (peca && atual) atual.pecas.push([peca[1], peca[2]]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Regras do verificador (`pl-verificar`)

const nomesDasPecas = new Set(secoes.flatMap(({ pecas }) => pecas.flatMap(([nome]) => nome.match(/[A-Z]\w+/g) ?? [])));
const todos = Object.assign({}, ...Object.values(tokens));
const publicos = new Set(Object.keys(todos));

// Variaveis de componente que o catalogo documenta como ajuste do produto tambem sao publicas.
const definidasNoCss = new Set(ler('dist/design-system.css').match(/--pl-[\w-]+(?=\s*:)/g));
for (const [nome] of ler('docs/COMPONENTS-CATALOG.md').matchAll(/--pl-[\w-]+/g))
  if (definidasNoCss.has(nome)) publicos.add(nome);

// Variaveis que o `createPalette` emite. As que o CSS nao declara sempre, como `--pl-palette-fill-hover`, a biblioteca
// le com reserva, que continua necessaria.
const daPaleta = [...ler('src/utils/palette/createPalette.ts').matchAll(/'(--pl-[\w-]+)'/g)].map(([, nome]) => nome);
const daPaletaSemDeclaracao = daPaleta.filter((nome) => !definidasNoCss.has(nome));
for (const nome of daPaleta) publicos.add(nome);

/** Nomes antigos, que a biblioteca ainda aceita como alias do token atual. */
const aliases = Object.fromEntries(
  [...ler('src/styles/tokens.css').matchAll(/(--pl-[\w-]+)\s*:\s*var\((--pl-[\w-]+)\)\s*;/g)]
    .filter(([, antigo]) => !publicos.has(antigo))
    .map(([, antigo, atual]) => [antigo, atual]),
);

function resolver(valor, visitados = new Set()) {
  return valor.replace(/var\((--pl-[\w-]+)\)/g, (trecho, nome) => {
    if (visitados.has(nome) || !todos[nome]) return trecho;
    return resolver(todos[nome].$value, new Set([...visitados, nome]));
  });
}

function normalizarCor(valor) {
  const v = valor.trim().toLowerCase().replace(/\s+/g, '');
  const curto = v.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);
  return curto ? `#${curto[1]}${curto[1]}${curto[2]}${curto[2]}${curto[3]}${curto[3]}` : v;
}

const valorClaro = (nome) => resolver(todos[nome].$value);
const comPrefixo = (prefixo) => [...publicos].filter((nome) => nome.startsWith(prefixo) && todos[nome]);

const regras = {
  $description: `Regras do pl-verificar para ${pacote} ${version}. Gerado no build; nao edite.`,
  tokens: [...publicos].sort(),
  // Lidas pela biblioteca e definidas pelo produto: a reserva em `var(--x, reserva)` e necessaria, porque a biblioteca
  // nao as declara.
  definidasPeloProduto: [...Object.keys(tokens[GRUPO_DO_PRODUTO]), ...daPaletaSemDeclaracao].sort(),
  aliases,
  cores: comPrefixo('--pl-color-')
    .map((nome) => ({ nome, valor: normalizarCor(valorClaro(nome)) }))
    .filter(({ valor }) => /^(#[0-9a-f]{6,8}|rgba?\([\d.,]+\))$/.test(valor)),
  medidas: {
    espaco: Object.fromEntries(comPrefixo('--pl-space-').map((nome) => [valorClaro(nome), nome])),
    raio: Object.fromEntries(comPrefixo('--pl-radius-').map((nome) => [valorClaro(nome), nome])),
    fonte: comPrefixo('--pl-type-')
      .filter((nome) => nome.endsWith('-size'))
      .map((nome) => ({ nome, valor: valorClaro(nome) })),
  },
  sombras: comPrefixo('--pl-sh-').sort(),
  pecas: [...nomesDasPecas].sort(),
  html: {
    button: 'Button',
    select: 'Select (ou ComboBox, com busca)',
    textarea: 'Textarea',
    table: 'Table',
    dialog: 'Dialog',
    progress: 'Progress',
    meter: 'Meter (ou ChartBullet, com faixas e meta)',
  },
  entradas: {
    text: 'InputText',
    email: 'InputText',
    search: 'InputText',
    tel: 'InputText',
    url: 'InputText',
    number: 'InputNumber',
    password: 'InputPassword',
    checkbox: 'Checkbox',
    radio: 'RadioGroup com Radio',
    range: 'Slider',
    date: 'DatePicker',
    file: 'FileUpload',
    color: 'ColorField',
  },
  descontinuados: {},
};

for (const peca of [...Object.values(regras.html), ...Object.values(regras.entradas)]) {
  const nome = peca.match(/^\w+/)[0];
  if (!nomesDasPecas.has(nome)) throw new Error(`regras.json: a troca aponta para ${nome}, que o catalogo nao tem`);
}

function* arquivosTsx(pasta) {
  for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) yield* arquivosTsx(caminho);
    else if (/\.tsx?$/.test(entrada.name) && !/\.test\.tsx?$/.test(entrada.name)) yield caminho;
  }
}

// Membros descontinuados de peca composta: `export const X = Object.assign(Raiz, { /** @deprecated Use `Y`. */ Membro: ... })`.
for (const arquivo of arquivosTsx(resolve(raiz, 'src/components'))) {
  const codigo = readFileSync(arquivo, 'utf8');
  for (const [, dono, corpo] of codigo.matchAll(/export const (\w+) = Object\.assign\(\w+, \{([\s\S]*?)\}\);/g)) {
    for (const [, troca, membro] of corpo.matchAll(/\/\*\* @deprecated Use `([\w.]+)`[^*]*\*\/\s*(\w+):/g)) {
      regras.descontinuados[`${dono}.${membro}`] = troca;
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Indice

const raizDoPacote = `node_modules/${pacote}`;
const linhas = [
  `# ${pacote} ${version}: índice`,
  '',
  `Consulta rápida para programar com a biblioteca. O detalhe de cada peça está em \`${raizDoPacote}/docs/COMPONENTS-CATALOG.md\`, pelo nome da peça, e a API exata está nos tipos, em \`${raizDoPacote}/dist/types/\`. Os tokens, com valor no claro e no escuro, estão em \`${raizDoPacote}/dist/docs/tokens.json\`.`,
  '',
  'Este índice descreve o uso previsto da biblioteca e o que cada peça faz. As decisões de uso são do produto: limites de framework, de operação ou do próprio produto podem pedir outro caminho.',
  '',
  '> **Conferência recomendada:** `npx pl-verificar`, na pasta do projeto, aponta onde o código se afasta do uso previsto e indica a alternativa da biblioteca. `npx pl-verificar --fix` aplica as trocas exatas. Os achados são sugestões; a exceção que o produto decide fica registrada com `pl-verificar-ignorar` na linha ou em `pl-verificar.config.json`.',
  '',
  '## Uso previsto em toda tela',
  '',
  '1. Os estilos são importados uma vez, no ponto de entrada, nesta ordem:',
  '',
  '   ```ts',
  `   import '${pacote}/styles.css';`,
  `   import '${pacote}/reset.css';`,
  '   ```',
  '',
  '   O `styles.css` traz os componentes e os tokens. O `reset.css` dá à página o fundo, a cor do texto, a fonte do tema e a barra de rolagem; sem ele, o texto solto fora dos componentes fica com a fonte e a cor do navegador.',
  '2. O tema escuro vale com `data-theme="dark"` no `<html>`; sem `data-theme`, segue o sistema. O seletor de tema do produto usa o `useColorScheme`.',
  "3. Tudo vem de um só ponto: `import { Button, InputText } from '" +
    pacote +
    "'`. Ícones vêm de `'" +
    pacote +
    "/icons'`.",
  '4. Onde a biblioteca tem peça, ela já traz rótulo, foco, estados e tema: botão, campo, tabela, diálogo, lista, abas, aviso. O elemento nativo equivalente não traz.',
  '5. Cor, espaço, raio, tipografia e sombra têm tokens `--pl-*`, listados abaixo; nome fora da lista não existe na biblioteca. Não há `--pl-font-size-*`: o tamanho do texto é `--pl-type-<papel>-size`.',
  '6. Os textos de interface da biblioteca estão em português do Brasil.',
  '7. O `npx pl-verificar` lê `src`, ou as pastas passadas como argumento. Aponta token que não existe, cor e medida fixas, reserva dispensável em `var()`, elemento nativo onde há peça, data em campo de texto, propriedade de gráfico sem efeito (incluídos `virtualized` sem `height`, dependências sem `key`, leituras sem faixas, rotas sem `markers` e zoom sem efeito ou sem alternativa ao arrasto), painel do `Splitter` sem `label` ou sem efeito, atalho da `CommandPalette` inválido ou retido pelo navegador, propriedade sem efeito na paleta e no `ContextMenu`, propriedade de árvore da `SortableList` sem `onMove` ou sem efeito, `LinkList.Group` sem efeito, travado ou aninhado, `IconTile` sem `icon`, `iconTone` sem `icon`, fechamento do `Alert` sem `onDismiss`, legenda de gráfico escondida por estado de ponteiro, estilos não importados, peça descontinuada e barra de rolagem desenhada à mão, no CSS ou no estilo inline, sempre com a alternativa da biblioteca. Sai com código 0; com `--strict`, sai com código 1 quando há sugestões, para uso em integração contínua.',
  `8. A barra de rolagem já vem desenhada: nos componentes, pelo \`styles.css\`; na página e nos contêineres do produto, pelo \`reset.css\` ou, sem ele, por \`import '${pacote}/scrollbar.css'\`. Espessura e cor se ajustam por \`--pl-scrollbar-size\`, \`--pl-scrollbar-thumb\` e \`--pl-scrollbar-thumb-hover\`, sem CSS próprio de \`::-webkit-scrollbar\`; quem troca uma cor troca as duas, em cada tema em uso. Numa faixa que rola de lado e tem outra pista de continuidade, \`data-scrollbar="hidden"\` esconde a barra, com uma dessas folhas importada; sem nada focável dentro, a faixa recebe \`tabindex="0"\` e nome acessível para rolar pelo teclado. No Firefox e no toque vale a barra do navegador.`,
  '',
  '## Escolhas que mais se confundem',
  '',
  '- Data, inclusive a de nascimento ou de vencimento, é o papel do `DatePicker`, que valida e devolve a data; o `InputText` com máscara e o `<input type="date">` devolvem texto.',
  '- Período de datas (de, até; início, fim) é o papel do `DatePickerRange`, que garante o fim depois do início, em vez de dois `DatePicker`.',
  '- O papel tipográfico do `Text` é `variant` (`body`, `label`, `caption`, `micro`, `title`, `code`), e não `role`.',
  '- A conta no rodapé do submenu vai em `Sidebar.Panel account={<Sidebar.Account …/>}`.',
  '- Campo com rótulo, ajuda e erro: o campo da biblioteca recebe `label`, `hint` e `error` e faz a amarração entre eles, que o `<label>` montado à parte não faz.',
  '- Uma medida: `ChartBullet` (em barra) ou `ChartGauge` (em arco), quando há faixas de significado e meta; `ChartRadial`, o progresso de uma ou mais medidas contra a meta, em anéis; `Meter`, o valor numa faixa conhecida, sem escala desenhada.',
  '- Cor do valor pela faixa em que ele cai: `intent="segment"` no `ChartBullet` e no `ChartGauge`; o `colorBySegment` do `ChartGauge` continua e vence `color`. A faixa é a do valor real, mesmo além de `max`. Com `segmentPalette="tones"`, só no `ChartBullet`, as faixas ficam em tons de uma cor e a barra, na cor do texto.',
  '- Legenda de gráfico: `legend` diz o lado, e `showLegend`, quando. Para a legenda sumir até o ponteiro chegar, `showLegend="onHover"` devolve o lugar ao desenho e atende teclado e toque, sem estado de ponteiro no produto. `hidden` retira a legenda, e a série desligada passa a depender do produto. `legend="none"` a esconde sempre, e `ChartGauge` e `ChartBullet` só a mostram com `legend` ou `showLegend` informado.',
  '- Referência além da meta, como o ano anterior, é `comparison`, e o valor esperado no fim do período, calculado pelo produto, é `projection`, ambos do `ChartBullet`; o `ChartGauge` não os tem.',
  '- Medidor carregando: passe `target` e `segments` já com `loading`, e o `ChartBullet` guarda o lugar deles, para a altura não saltar quando o valor chega.',
  '- Marco, como aprovação ou entrega, é `milestones` no `ChartTimeline`, com nome, clique e dependências; o `marker` é o sinal sem esses recursos. Seta entre tarefas é `dependencies`, que liga a `key` de intervalos e marcos e aponta a violada; datas, folga e caminho crítico são do produto.',
  '- Período do `ChartTimeline`: `zoomable` dá o zoom por gesto, teclado e botões, sem trocar `domain` no produto; `showZoomControls={false}` tira os botões, e `visibleRange` controlado pede `onVisibleRangeChange`. Gráfico de até 1 dia em datas precisa de `minVisibleRange` menor que o padrão, de 1 dia.',
  '- Rotas entre pontos de um mapa são `flows` no `ChartMap`, ligando os `id` de `markers`, sem desenhar SVG por cima. A espessura é de `flowWidth`, `flowMinWidth` e `flowMaxWidth`; a cor, de `flowColor`; o traçado, de `flowCurvature` e `flowArrow`; o nome da medida, de `flowValueLabel`. As rotas têm `onFlowClick` e `onFlowHover`, com `ChartMapFlowEvent`; `onMarkClick`, `onHover` e `clickableMarks` não as recebem. Os `id` das séries de rotas entram em `hidden` e são únicos entre categorias, marcadores e rotas. `flowColor="value"` não vai junto com regiões pintadas. Passe até cerca de 100 rotas, cortadas no produto; não há roteirização por ruas, e fluxo sem geografia é o `ChartSankey`.',
  '- Muitas categorias no `ChartLine`, `ChartArea`, `ChartBar` ou `ChartCombo`: `zoomable` dá o zoom por gesto, teclado e botões, e `overview`, a visão geral, sem recortar `categories` e `series` no produto. `visibleRange`, ou `defaultVisibleRange` para a faixa inicial, são índices de `categories` (`ChartVisibleRange`), com as duas pontas incluídas (`null`, a vista inteira), e controlado pede `onVisibleRangeChange`; `minVisibleCategories` é o mínimo à vista. Com `showZoomControls={false}`, os controles são do produto, sobre `visibleRange`: `overview` move a faixa, mas não muda o tamanho sem arrasto; o mesmo estado em dois gráficos os sincroniza. O `index` de `onHover` e `onMarkClick` é o do array completo. A faixa não filtra dados, e `ChartScatter` e `ChartWaterfall` não têm zoom.',
  '- Métrica colorida por limite no tempo é `readings` com `thresholds` no `ChartTimeline`, sem converter em `states` no produto; `series` só fica para marcos e marcadores. Milhares de linhas: `virtualized` com `height`, e `overscan` para as linhas a mais.',
  '- Comandos e destinos buscados pelo teclado são a `CommandPalette`, e não um `Dialog` com `InputText` e lista montados à mão; escolher o valor de um campo é o `ComboBox`. O `shortcut` é opcional, do produto, escrito como `Mod+K`; um botão visível também a abre. Com `onSearch`, o produto descarta a resposta atrasada e o resultado anterior ao fechar.',
  '- Ações no botão direito são o `ContextMenu`, e nunca o único caminho: cada ação tem também um controle visível, como um `Menu` num botão. Numa tabela, um só `ContextMenu` em volta, com `items` em função e `data-*` na `Table.Row`.',
  '- Painéis que a pessoa redimensiona são o `Splitter` com `Splitter.Panel`, cada um com `label`, sem divisória própria com eventos de ponteiro. Na vertical, o pai precisa de altura; os tamanhos se guardam em `onSizesCommit`, e proporção fixa é `Columns` ou `Grid`.',
  '- Envio de arquivo com progresso e remoção é o papel do `FileUpload`, que já traz a lista dos arquivos.',
  '- Cor de marca que o `createPalette` recusa por sumir na superfície: `nearestPaletteColor(cor)` devolve o tom aceito mais próximo; quando a cor exata é decisão do produto, `createPalette(cor, { acceptFaintFill: true })`.',
  '- Registros com ação em cada item (contatos, pedidos, notificações) cabem numa `Table`, quando há colunas, ou num `Card` por registro. A `List` serve à escolha de itens e não comporta botão dentro do item; a `SortableList` serve à ordenação.',
  '- Ordem com hierarquia é a `SortableList` com `onMove` (árvore), com `children` nos itens, sem recuar por `level`; `moveTreeItem` aplica o movimento dentro de uma lista. Entre listas (`group` e `listId`), o `onMove` é o do destino, e o produto retira o item da origem, acrescenta ao destino e aplica o movimento. `canDrop`, chaves abertas, `autoScroll` e `group` valem só na árvore.',
  '- Links em grupos são o `LinkList.Group` (`collapsible` para abrir e fechar), e não um `Accordion`. O grupo abre pelo `aria-current` do `LinkList.Item` filho direto; com item em componente do produto, ou `aria-current` posto só pelo roteador, `defaultExpanded` ou `expanded`.',
  '- Ícone em ladrilho é o `IconTile`; no `Card.Header` e no `EmptyState`, `icon` com `iconTone`.',
  '- Aviso que a pessoa dispensa é o `Alert` com `onDismiss`, retirado da tela pelo produto; `returnFocusRef` diz para onde vai o foco. Aviso de sistema fica acima do `AppShell`, e o de página, dentro do `AppShell.Page`, fora do `PageBody`.',
  '',
  '## Peças',
  '',
];

for (const { titulo, pecas } of secoes) {
  if (pecas.length === 0) continue;
  linhas.push(`### ${titulo}`, '');
  for (const [nome, papel] of pecas) linhas.push(`- ${nome}: ${papel}`);
  linhas.push('');
}

linhas.push(
  '## Tokens',
  '',
  'Os primitivos de cor (`primitive/brand`, `primitive/neutral`, `primitive/status`) alimentam os semânticos. Só o semântico acompanha o tema escuro e a paleta própria.',
  '',
  `O grupo \`${GRUPO_DO_PRODUTO}\` reúne as variáveis definidas pelo produto: a biblioteca as lê com um padrão no ponto de uso, e o produto as declara num ancestral para mudar esse padrão.`,
  '',
);
for (const [grupo, nomes] of nomesPorGrupo) {
  if (nomes.length) linhas.push(`- ${grupo}: ${nomes.map((n) => `\`${n}\``).join(', ')}`);
}
linhas.push('');

mkdirSync(saida, { recursive: true });
writeFileSync(join(saida, 'index.md'), linhas.join('\n'));
writeFileSync(join(saida, 'regras.json'), `${JSON.stringify(regras, null, 2)}\n`);
writeFileSync(
  join(saida, 'tokens.json'),
  `${JSON.stringify({ $description: `Tokens de ${pacote} ${version}. $value vale no tema claro; $extensions["tema-escuro"], no escuro.`, ...tokens }, null, 2)}\n`,
);

const total = Object.values(tokens).reduce((soma, grupo) => soma + Object.keys(grupo).length, 0);
console.log(`docs para agentes: ${secoes.reduce((s, x) => s + x.pecas.length, 0)} peças, ${total} tokens`);
