# Changelog

Mudanças de cada versão publicada de `@plenustech/design-system`, da mais recente para a mais antiga.

A política de versão está em `CONTRIBUTING.md` §11. Cada versão tem uma seção `## [X.Y.Z] — AAAA-MM-DD`, com os grupos que se aplicarem, nesta ordem: **Incompatível**, **Adicionado**, **Alterado**, **Corrigido** e **Removido**. Mudanças ainda não publicadas ficam em `## [Não publicado]`.

## [Não publicado]

### Adicionado

- `ChartBullet`: medidor em barra, horizontal ou vertical, de uma medida, com faixas de significado numa linha fina ou ao fundo, meta, variação e legenda com `showLegend`. Aceita uma segunda marca (`comparison`), a projeção até o fim do período (`projection`, calculada pelo produto), faixas em blocos (`segmentGap`) e em tons de uma cor só (`segmentPalette="tones"`). O valor, cada faixa, a meta, a segunda marca e a projeção respondem em separado, com balão próprio, `onHover` e `onMarkClick`, e `intent="segment"` pinta a barra com a cor da faixa. É `meter` sem `onMarkClick` e `group` com botões com ele.
- `showLegend` (`visible`, `hidden` ou `onHover`) nos gráficos com legenda: `legend` diz o lado, e `showLegend`, quando ela aparece. Em `onHover`, o desenho usa a área toda e, com o ponteiro ou o foco no gráfico, cede o espaço à legenda numa passagem animada, sem mudar a altura da figura; em tela de toque, a legenda fica à vista. Vale em `ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`, `ChartScatter`, `ChartPie`, `ChartDonut`, `ChartRadial`, `ChartSunburst`, `ChartTreemap`, `ChartHeatmap`, `ChartMap`, `ChartTimeline` e `ChartGauge`.
- `ChartGauge`: `onHover` e `onMarkClick` por parte (valor, faixa e meta), com o tipo `ChartGaugePart`; com `onMarkClick`, o medidor passa de `meter` a `group` com botões. Também `intent="segment"`, a forma preferida de pintar o arco pela faixa (`colorBySegment` continua), `segmentGap`, `showLegend` e `legendAlign`.
- `pl-verificar`: sugestões para propriedade de gráfico sem efeito ou com armadilha, como `showLegend` junto de `legend="none"`, `defaultHidden` sem legenda, `segmentGap` sem faixas desenhadas e a legenda escondida por estado de ponteiro do produto.
- `@plenustech/design-system/scrollbar.css`: folha opcional com a barra de rolagem do sistema para a página e os contêineres do produto, para quem não importa o `reset.css`, que passa a incluí-la.
- Tokens `--pl-scrollbar-size`, a espessura da barra, e `--pl-scrollbar-thumb-hover`, a cor com o ponteiro sobre ela. O `--pl-scrollbar-thumb` passa a ser a cor suave, abaixo de 3:1; quem já o redefine mantém a cor escolhida na área que rola e, para mantê-la sob o ponteiro, redefine também o novo token.
- `data-scrollbar="hidden"`: com a `scrollbar.css` ou o `reset.css`, o atributo no elemento que rola esconde a barra, e a rolagem segue por roda, toque e teclado.
- `pl-verificar`: sugere a folha, os tokens ou o atributo onde o CSS ou o estilo inline do produto desenha ou esconde a barra de rolagem à mão (verificação `barra-de-rolagem`).
- Índice para agentes e `pl-verificar`: o `ChartBullet` entra na lista de peças, o índice orienta a escolha entre `ChartBullet`, `ChartGauge`, `ChartRadial` e `Meter` e a cor pela faixa, e o achado do `<meter>` nativo passa a indicar `Meter (ou ChartBullet, com faixas e meta)`.
- `ChartTimeline`: marcos próprios (`milestones`), um losango com nome, foco e clique, que ligam e desligam pela legenda e entram na tabela, com `showMilestoneLabels` e `onMilestoneClick`.
- `ChartTimeline`: dependências entre intervalos e marcos (`segments[].key` e `dependencies`, nos quatro tipos), com setas que desviam das barras, realce do caminho que o clique fixa (`highlightDependencies`), escolha de quando as setas aparecem (`showDependencies`), `onDependencyClick` e `onDependencyHover`. A dependência violada é apontada com seta tracejada, aviso com o atraso, legenda e texto para o leitor de tela; datas e caminho crítico continuam sendo do produto.
- `ChartTimeline`: zoom no tempo com `zoomable`, por arrasto, Ctrl ou ⌘ com a rolagem, dois dedos, teclado e botões no cabeçalho, que `showZoomControls={false}` retira; `visibleRange`, `defaultVisibleRange` e `onVisibleRangeChange` abrem e guardam o período, e `minVisibleRange` limita a aproximação.
- `ChartTimeline`: cor pelo valor com `readings` e `thresholds`, sem converter a métrica em estados, com `formatReading` e `thresholdRanges`; `series` passa a ser opcional e `null` é lacuna.
- `ChartTimeline`: `virtualized`, com `height` e `overscan`, desenha só as linhas visíveis de listas longas; o teclado alcança as linhas fora da vista, e a posição da linha é anunciada.
- Índice para agentes e `pl-verificar`: os recursos do `ChartTimeline` entram no índice, e o verificador sugere a correção de `series` esquecida, `virtualized` sem `height`, período controlado sem `onVisibleRangeChange`, dependências sem `key`, leituras sem faixas ou junto de `segments` e `states`, e propriedades sem efeito (`series-ausentes`, `virtualizacao-sem-altura`, `periodo-travado`, `dependencia-sem-chave`, `leituras-sem-faixas`, `leituras-em-conflito` e `cronograma-sem-efeito`).
- `ChartLine`, `ChartArea`, `ChartBar` e `ChartCombo`: zoom nas categorias com `zoomable`, por arrasto, Ctrl ou ⌘ com a rolagem, dois dedos, teclado, botões e campos "De" e "Até", com visão geral opcional (`overview`). `visibleRange`, `defaultVisibleRange` e `onVisibleRangeChange` abrem, guardam e sincronizam a faixa, `minVisibleCategories` limita a aproximação e `showZoomControls={false}` retira os botões. O eixo de valor se ajusta ao trecho, e a tabela e o arquivo exportado mostram a faixa.
- Índice para agentes e `pl-verificar`: o zoom dos gráficos cartesianos entra no índice, e o verificador sugere a correção de faixa controlada sem `onVisibleRangeChange`, faixa escrita com datas ou textos, botões retirados sem outra forma de aproximar, propriedades sem efeito e zoom pedido a gráfico que não o tem (`faixa-travada`, `faixa-sem-indice`, `zoom-sem-alternativa`, `zoom-sem-efeito` e `zoom-indisponivel`).
- `ChartMap`: rotas entre marcadores com `flows`, com espessura ou cor pela medida, curva e seta no destino, ida e volta separadas, realce do que está ligado, balão, legenda que liga e desliga cada série e a tabela "Rotas". `flowWidth`, `flowMinWidth`, `flowMaxWidth`, `flowColor`, `flowCurvature`, `flowArrow` e `flowValueLabel` ajustam o desenho, e `onFlowClick` e `onFlowHover` avisam a rota.
- Índice para agentes e `pl-verificar`: as rotas do `ChartMap` entram no índice, e o verificador sugere a correção de rotas sem `markers`, propriedades de rota sem `flows`, cor pela medida sobre regiões pintadas, curvatura fora de 0 a 1, rota procurada em `clickableMarks` ou `onMarkClick` e rota com ponta que não será desenhada (`rotas-sem-marcadores`, `rotas-sem-efeito`, `rotas-sobre-escala`, `curvatura-fora-do-intervalo`, `clique-de-rota` e `rota-sem-ponta`).
- `CommandPalette`: paleta de comandos num diálogo, operada pelo teclado, com grupos, recentes, busca local sem acento ou no servidor (`onSearch`), listas em páginas, itens como link, atalho de abertura opcional e tela cheia em janela estreita.
- `ContextMenu`: as ações de um alvo no botão direito, na tecla de menu, em Shift+F10 ou no toque longo, com os itens do `Menu`, fixos ou conforme o elemento clicado, mantendo o menu do navegador em campos, seleção e links. Complementa um caminho visível na tela.
- `Splitter`: painéis separados por divisórias arrastáveis e operadas pelo teclado, em px ou porcentagem, com recolhimento, tamanhos controlados para o produto guardar, empilhamento em largura estreita e uso aninhado.
- `Table.Row`: os atributos `data-*` chegam à linha da tabela.
- Índice para agentes e `pl-verificar`: a paleta, o menu de contexto e os painéis entram no índice, e o verificador sugere a correção de painel sem nome, menos de dois painéis, conteúdo fora de um painel, recolhimento sem `collapsible`, tamanhos controlados que não mudam, atalho da paleta em forma não aceita ou retido pelo navegador, paleta controlada que não fecha, propriedades sem efeito na paleta e no menu de contexto, fragmento como alvo do menu e item com lista e ação (`painel-sem-nome`, `paineis-insuficientes`, `filho-fora-de-painel`, `painel-sem-efeito`, `paineis-travados`, `atalho-invalido`, `atalho-reservado`, `paleta-sem-efeito`, `paleta-travada`, `menu-de-contexto-sem-efeito`, `menu-de-contexto-alvo` e `item-com-lista-e-acao`).

### Alterado

- `ChartGauge`: sob o ponteiro, cada parte realça e atenua as demais, e a meta ganha área e balão próprios. Com `segmentStyle="rim"`, o arco passa a responder como valor, e a linha fina, como faixa.
- Barra de rolagem: desenho novo e único para os componentes e para a página de quem importa o `reset.css`, com 6px, sem setas e sem trilho. Fica invisível em repouso, suave com o ponteiro na área que rola ou o foco dentro dela e mais escura com o ponteiro sobre a barra. No Firefox, que não aceita a espessura, vale a barra fina do navegador, na cor suave; no toque, a do navegador, sem cor em repouso; no macOS, a barra de sobreposição do sistema dá lugar à de 6px, que ocupa lugar no contêiner. A mudança de medida sai nesta correção por decisão do mantenedor, como exceção ao CONTRIBUTING §11. Uma regra global do produto com `::-webkit-scrollbar` ou `scrollbar-*`, antes anulada nos componentes, passa a valer neles quando carregada depois.
- O uso do pacote na aplicação (folhas de estilo, tema e paleta, ícones e fontes) passa do `README.md` para o `docs/USO.md`, que viaja no pacote. O `README.md` fica como apresentação, e a descrição do pacote no npm é reescrita.

### Corrigido

- `ChartTimeline`: em datas, com menos de 3 dias à vista, o eixo marca as horas e, abaixo de 3 horas, também 30 ou 15 minutos; em horas do dia, as marcas de 30 e 15 minutos aparecem com período em zoom.
- `ChartSunburst`: com a legenda à esquerda ou à direita e os rótulos externos, a legenda sumia e o desenho se deslocava.
- `dist/docs/tokens.json`: `--pl-type-code-size`, `--pl-type-code-line-height` e `--pl-color-picker-size` saíam com o tipo de cor e passam a medida.
- `AvatarGroup`: o painel com as pessoas que não cabem passa a ter o recuo de 8px previsto também para quem importa a folha inteira (`styles.css`). Nela, a regra do `Popover` vinha depois e deixava 12px; quem importa as folhas por componente já tinha 8px.
- `CardMetric.Bar`: o esqueleto do carregamento passa a ter as pontas arredondadas da barra também na folha inteira, pelo mesmo motivo. Só aparece em quem dá altura à barra.
- `ChartMap`: com `height="fill"` e legenda de mais de uma linha, mapa e legenda alternavam sem parar em alturas baixas. A decisão de tirar a legenda passa a usar a altura medida dela.
- `ChartMap`: com uma marca em foco pelo teclado, esvaziar os dados e devolvê-los reabria o balão e o realce sem foco, e `onHover` não recebia `null`.
- `ChartMap`, no toque: com uma marca fixada, tocar em outra soltava a primeira sem mostrar a segunda.
- `ChartTooltip`: a linha com `values` vazio, como "Sem dado" e "Oculta pela legenda" no `ChartMap`, mostrava um zero ao lado do rótulo.
- Gráficos, no toque: depois de o desenho recarregar com uma marca fixada pelo dedo, tocar nela de novo não a realçava, e tocar fora ou rolar a página não soltava o realce nem avisava `onHover` com `null`. Agora vale também quando o toque ou a rolagem acontece durante a recarga e quando os dados voltam com menos marcas.
- Gráficos, em cores forçadas: a amostra de cor da legenda, da barra de gradiente, do balão e da tabela do `ChartTimeline` sumia, e o nome ficava sem a cor que o liga ao desenho. Agora ela mantém a cor do desenho.
- `ChartGauge`: o valor acima do máximo, ou igual a ele, era classificado na última faixa que cabe na escala: com `max` igual à meta, 127% saía como "Atenção" em vez de "Atingida". A faixa passa a ser a do valor real, no texto do leitor de tela e na cor do `colorBySegment`, e também no balão quando o valor é igual ao máximo.

## [0.7.7] — 2026-12-18

### Corrigido

- `pl-verificar`: deixam de ser apontados como token inexistente o nome dentro de uma expressão regular (`/^--pl-z-/`), o começo de um nome citado ou montado em JSX (`--pl-type-*`, `--pl-palette-*`, `--pl-type-{papel}-size`) e o marcador de documentação `--pl-space-N`, quando algum token começa por eles; o começo que nenhum token tem continua apontado. As variáveis que o `createPalette` gera, como `--pl-palette-fill-hover`, passam a constar das regras, com a reserva em `var()` mantida como necessária. Um número como `#1042` na chave de um dado ou num atributo (`pedido: '#1042'`) deixa de ser lido como cor; o mesmo valor em estilo, numa chave de cor, numa constante ou no CSS continua apontado, assim como o cinza de um dígito repetido, como `#333`.
- `Rating`: as props de um modo passadas por engano no outro (como `clearable` na exibição, ou `compact` na entrada) não chegam mais ao HTML.
- `Popover`: o painel passa a ter nome acessível; sem `aria-label` ou `aria-labelledby`, é nomeado pelo gatilho. Em desenvolvimento, avisa no console quando o painel fica sem nome, com o gatilho ausente ou sem nome. Um teste que busca o painel pelo nome passa a achá-lo pelo do gatilho.
- `Select` e `DatePickerRange`: com a lista ou o painel aberto, o gatilho aponta para ele por `aria-controls`, e o leitor de tela liga o campo às opções ou ao calendário.
- `ChartTable`, `ChartTimeline` e `ChartMap`: na visão "Ver como tabela", a tabela só vira parada de Tab, como região nomeada "Tabela:" seguida do título, enquanto rola e não tem nada focável dentro. A que cabe, e a do mapa, que já tem os botões de ordenar, deixam de ganhar `tabindex`. Um teste que busca a região "Tabela:" numa tabela que não rola, como no jsdom, que não mede o transbordo, deixa de achá-la.

## [0.7.6] — 2026-12-18

### Corrigido

- Tipos: com `moduleResolution` `node16` ou `nodenext`, as partes do `AppShell.Navigation` e os tipos do núcleo dos gráficos não eram encontrados e perdiam o tipo. As declarações passam a apontar para o arquivo com extensão.

## [0.7.5] — 2026-12-04

### Adicionado

- `DataGrid`: `exportValue` na coluna, o valor que a exportação usa no lugar do texto da tela e do valor cru, e `exportable`, `true` por padrão; com `false`, a coluna sai do CSV, da cópia em texto, da matriz e do modelo de exportação, como numa coluna de ações.
- `DataGridExportColumn`: `type`, `align` e `width`, o tipo, o alinhamento e a largura da coluna na tela, para o exportador do produto escrever data, moeda, booleano e texto como tais. Só quebra quem compara o objeto inteiro num teste.
- `createCsvExporter({ fileName })`: o exportador de CSV do núcleo com o nome do arquivo dado pelo produto a partir do modelo, como o título e a data. O `dataGridCsvExporter` continua como está. Tipo `DataGridCsvExporterOptions`.
- `DataGrid`: `fullScreen`, `defaultFullScreen` e `onFullScreenChange` controlam a tela cheia, e a raiz leva `data-fullscreen` enquanto ela vale.
- `dist/docs/tokens.json` e `dist/docs/index.md`: o grupo `produto/ganchos`, com as variáveis que a biblioteca lê e o produto define (`--pl-sheet-*`, `--pl-shell-border`, `--pl-shell-height`, `--sidebar-*`, `--pl-avatar-group-ring`, `--pl-card-media-size`, `--pl-avatar-bg`, `--pl-avatar-fg`, `--pl-badge-surface`, `--pl-button-*`, `--pl-color-picker-size`, `--pl-color-picker-gap`, `--pl-input-icon-color`, `--pl-tag-radius`, `--pl-tag-bg`, `--pl-tag-shadow`, `--pl-field-row-label-width` e `--pl-tour-scrim`), com o papel "definida pelo produto" e o padrão em `$value`. A lista está em `docs/TOKENS.md`, "Ganchos de aparência".

### Alterado

- CSV do `DataGrid`: muda o conteúdo do arquivo. A coluna `number` ou `currency` com valor cru numérico sai como número, mesmo com `format`: `-R$ 10,00` sai `-10`, e `5 dia(s)` sai `5`. A proteção contra fórmula olha o primeiro caractere que não é espaço, e ` =1+1` passa a ganhar o apóstrofo; o texto que só tem sinal, dígitos e pontuação não ganha. O texto que a planilha converteria e perderia (zero à esquerda, 12 dígitos ou mais, sinal à frente, ponto entre dígitos ou forma de data, como `00123`, `7891234567890`, `24.10` e `+55 11 9999`) sai como `="00123"`, que a planilha mostra como texto; quem lê o CSV por programa recebe a fórmula literal. As colunas `date`, `time` e `datetime` não levam o `="…"` e saem como antes, e a forma de hora (`08:30`, `08:30:15`) numa coluna de texto não conta como zero à esquerda.
- `Sidebar.Rail`: o grupo `header` tem um divisor abaixo, na cor de `--pl-shell-border`, que o separa dos módulos.
- `Sidebar.RailItem`: o ícone fica num `span` com `aria-hidden` e lê `--sidebar-icon-color`, como o item do submenu; no módulo atual, mantém a cor de estado mesmo com a variável definida.
- `pl-verificar`: as variáveis definidas pelo produto que constam do catálogo deixam de ser token inexistente, e a reserva em `var(--pl-shell-border, …)` e nas demais continua necessária, sem sugestão de retirá-la, e o começo de um nome montado por concatenação em código, como `--pl-palette-${degrau}`, não é acusado quando algum token começa por ele.

### Corrigido

- `DataGrid`: os menus, os seletores e as dicas abertos de dentro da grade em tela cheia ficavam atrás dela quando o produto subia a camada da tela cheia. Agora vão para a própria grade e ficam acima dela.
- `ChartBar` vertical, `ChartCombo` e `ChartWaterfall`: a margem lateral reservava meio rótulo de categoria, mesmo com o rótulo no centro de uma faixa larga, e o eixo de valor `onHover` oculto não devolvia a largura dele ao desenho. Agora reserva só o que a metade do rótulo mais largo passa da meia faixa. A linha, a área e a escala contínua não mudam.
- `Sidebar.RailItem`: na gaveta, sem submenu, o item que não navega fechava a gaveta. Agora só o item que navega (`href` ou `linkProps`) a fecha.
- `SortableList`: o texto oculto das instruções e dos anúncios, dentro de um corpo que rola sem posição, estendia a rolagem da página. O texto, que fica ao lado da grade, passa a ser ancorado no topo do primeiro ancestral posicionado, e a raiz da lista passa a ser a referência de posição do que fica dentro dela.
- `Tour`: os pontos do progresso passavam por cima de Voltar acima de cinco passos; os que não cabem ficam ocultos. O fundo e o bloqueio do passo modal levam `data-react-aria-top-layer`, e o toque neles não fecha mais a gaveta aberta pelo passo. O alvo só é aceito com as animações e transições dele e dos ancestrais terminadas, e é recusado dentro de `[inert]`, como num submenu ou painel fechados.

## [0.7.4] — 2026-11-26

### Adicionado

- `pl-verificar`: exceções decididas pelo produto. `pl-verificar-ignorar`, num comentário, excetua a linha do comentário e, quando o comentário está sozinho na linha, também a seguinte; seguido de nomes de verificação separados por vírgula (`pl-verificar-ignorar cor-fixa: cor do logotipo`), excetua só essas. `pl-verificar.config.json`, na pasta em que o comando roda, desliga verificações (`"desligar"`) e exclui caminhos (`"ignorar"`); nome de verificação desconhecido encerra o comando com código 2 e a lista das disponíveis. O resumo informa quantos achados foram excetuados, e o `--fix` não altera as linhas excetuadas. No `--json`, o achado excetuado traz `excecao: "linha"` ou `"configuracao"`.
- `pl-verificar --strict`: sai com código 1 quando há sugestões, para uso em integração contínua.

### Alterado

- `pl-verificar` passa a orientar, e não a obrigar: os achados são sugestões, e o comando sai com código 0 por padrão. Na 0.7.3, saía com código 1 sempre que havia achado; a integração contínua que dependia disso passa a usar `--strict`. As mensagens foram redigidas em tom impessoal, com a alternativa da biblioteca (por exemplo, "Cor fixa `#e9e9e9`. Token equivalente: `var(--pl-color-border)`."), e o resumo fala em sugestões, não em erros. Os nomes das verificações e os campos do `--json` não mudam.
- `dist/docs/index.md` e README: o texto descreve o uso previsto e o que cada peça faz, sem condição de entrega. A seção "Regras de toda tela" passa a "Uso previsto em toda tela", e "Trocas que mais erram", a "Escolhas que mais se confundem". O índice registra que as decisões de uso são do produto e como marcar a exceção no `pl-verificar`.
- Avisos de desenvolvimento e mensagens de erro em tom impessoal e com acentuação: `Slider` e grupos sem nome acessível, `Tour`, `TourProvider`, `AppShell`, `DataGrid`, `ColorField`, `CardMetric.Trend`, `Rating` e `createPalette`. Quem compara o texto desses avisos em teste atualiza a expectativa; o momento e a condição de cada aviso não mudam.

## [0.7.3] — 2026-11-26

### Adicionado

- `dist/docs/index.md`: índice curto para programar com a biblioteca, pessoa ou agente de código. Traz as regras de toda tela (os estilos e a ordem deles, o tema, o ponto único de importação, peça no lugar de HTML cru, só tokens, português), as trocas que mais erram, cada peça numa linha e o nome de todos os tokens. Abre com a condição de entrega: `npx pl-verificar` zerado. Sai do catálogo e dos tokens no build, e o README aponta para ele.
- `dist/docs/tokens.json`: os tokens no formato DTCG, por grupo, com o valor no tema claro (`$value`), o do escuro (`$extensions["tema-escuro"]`), o tipo e, onde a documentação o descreve, o papel.
- `pl-verificar`: comando do pacote (`npx pl-verificar`, sem dependência) que lê o código do produto, `src` por padrão, e acusa o que foge da biblioteca, sempre com o que usar no lugar. São estes os desvios: token `--pl-*` que não existe, com o vizinho mais parecido; nome antigo de token; cor fixa, com o token de mesmo valor ou o mais próximo; espaço e raio fixos que têm token igual; tamanho de texto fixo; sombra fixa; `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<dialog>`, `<progress>` e `<meter>` crus, com a peça pelo tipo do campo; data num `InputText`; período montado com dois `DatePicker`; reserva depois de um token que existe, como `var(--pl-color-border, #e2e2e2)`; peça descontinuada; e os estilos da biblioteca ou o `reset.css` não importados. `--fix` aplica as trocas exatas: o nome antigo, a cor cujo token tem o mesmo valor e o mesmo papel da propriedade, o espaço e o raio de token igual, a reserva que sobra e o `reset.css` que falta. `--json` dá a saída em JSON, e o comando sai com código 1 quando há erro, dizendo o passo seguinte. Texto da interface não conta como cor ("Pedido #4821"), nem o valor de um campo de cor. As regras saem do build, em `dist/docs/regras.json`.

- `createPalette(cor, { acceptFaintFill: true })`: aceita a cor exata que mede menos de 1,5:1 contra a superfície clara, como o amarelo claro de uma marca, por decisão do produto. Avisa uma vez por cor em desenvolvimento, com a razão e o tom aceito mais próximo. O hover e o pressionado do botão primário escurecem em vez de clarear, para não sumirem na superfície: com `#FFE14D`, `#EED037` e `#E1C320`, com o texto grafite acima de 7:1. O contorno de `Switch` e `Checkbox` vem do traço, como em toda cor abaixo de 3:1. Sem a opção, a cor continua recusada.
- `measurePalette(cor, { acceptFaintFill: true })`: aceita a mesma cor e abre o laudo com a medida do preenchimento contra a superfície clara (`role: 'fill'`, mínimo 1,5), reprovada e `imposed` quando a cor fica abaixo do piso. Só a chamada com a opção tem o retorno com esse papel; sem ela, o tipo e o laudo são os de antes. Tipos `PaletteFillMeasure` e `FaintFillPaletteOptions`.
- `Rating`: avaliação em estrelas. Com `readOnly`, a exibição de uma nota, como imagem com a nota no nome ("4,5 de 5 estrelas, 128 avaliações"), meia estrela no desenho, o valor ao lado, a contagem (`count`) e a forma compacta (`compact`). Sem ele, a entrada num formulário: um grupo de rádio nativo, com `label`, `hint`, `error`, `required`, `disabled` e `name`, meia estrela com `step={0.5}`, o nome de cada nota (`valueLabels`), "Limpar nota" (`clearable`) e `onHover`. `max` de 3 a 10, tamanhos `sm`, `md` e `lg` e ícone próprio (`icon`). Tokens novos: `--pl-rating-fill` e `--pl-rating-stroke`, o contorno a 3:1 nos dois temas.

### Corrigido

- `Sidebar.Panel`: um `Sidebar.Account` posto entre os filhos vai para o rodapé, como pela propriedade `account`. Antes ficava dentro da lista, como item inválido.
- `Text`: um `role` com nome de variante (`body`, `label`, `caption`, `micro`, `title`) vale como `variant` e não chega ao HTML, onde seria papel ARIA inválido. `role="code"` continua sendo o papel ARIA, e com `variant` o `role` vai ao HTML como antes.
- `createPalette`: o hover e o pressionado do botão primário não somem mais na superfície numa cor clara sob texto escuro. Antes os dois clareavam sempre, e o pressionado de `#EED037` caía para 1,16:1 contra a superfície. Agora escurecem quando clarear levaria o pressionado abaixo de 1,5:1, e só até onde o texto ainda mede 4,5:1. Muda a cor do hover e do pressionado nessas paletas; as demais saem iguais.

## [0.7.2] — 2026-11-24

### Adicionado

- Token `--pl-control-border`: a borda de controle com ao menos 3:1 contra a superfície e a página nos dois temas (`#8F8F8F` no claro, `#6A6F74` no escuro). É a borda dos campos e dos controles, como descrito em Corrigido, e das peças novas: o trilho do `Slider`, o contorno do `Meter`, as caixas do `PinInput` e a amostra dentro do `ColorField`.
- `Tour`: tour guiado de uma tela, em passos curtos. Cada passo aponta um elemento (`target`, por `ref`, elemento, seletor ou função) com um recorte no fundo escurecido e um painel com título, texto, "Passo N de M", Voltar e Avançar, ou fica no centro da tela quando não tem alvo. Modal por padrão: o resto da página fica oculto à tecnologia assistiva, o foco fica no painel e o clique não chega à página, nem pelo recorte. `modal={false}` deixa a página usável. O passo com `advanceOn: 'click'` espera a pessoa usar o alvo: não é modal, o foco vai ao próprio alvo, que ganha a descrição do passo, e só o recorte recebe o clique. O Esc e o Fechar encerram o tour inteiro, e o foco volta a quem o tinha. O alvo que não aparece em `targetTimeout` (1500 ms) salta o passo, ou encerra o tour com `targetMissing="end"`. Abaixo de 480px de janela, o painel vira uma folha presa ao pé. Abre por `open`, `defaultOpen` ou `useTour().start(id)`, nunca sozinho; `step` e `onStepChange` controlam o passo, `onEnd` informa o motivo do fim (`completed`, `dismissed` ou `target-missing`) e `labels` troca os textos. Avisa em desenvolvimento acima de 5 passos e no passo sem título.
- `TourProvider` e `useTour`: um tour aberto por vez, o `storage` em que o produto guarda o "já visto" (`hasSeen` e `markSeen`, com o `id` e a `version` do tour) e `onEvent`, que recebe o início, cada passo, o passo saltado e o fim de todos os tours. Sem o provider, continua valendo um tour por vez, e a biblioteca não guarda nada. `useTour()` devolve `start`, `stop`, `hasSeen` e o `activeId`.
- `showToast.promise(promessa, { loading, success, error })`: um aviso só para a promessa inteira. Mostra o carregando, sem anúncio, sem tempo e sem ações, até a promessa terminar, e então troca o mesmo aviso por sucesso ou erro, que se anunciam como os demais. `success` e `error` aceitam texto, as opções do aviso sem o tom ou uma função do valor e do motivo. Devolve a mesma promessa, já com a rejeição tratada. No `useToast`, a mesma função é `promiseToast`. Tipos `ToastPromiseMessage` e `ToastPromiseOptions`.
- `Kbd`: uma tecla (`children`) ou uma combinação (`keys={['Mod', 'K']}`), num `<kbd>` por tecla dentro de um `<kbd>` externo. A tecla herda a cor e o tamanho do texto em volta e vale em superfície clara, dentro de uma dica escura ou de um botão. O `+` entre as teclas é só visual: o leitor de tela ouve os nomes separados por espaço ("Control Shift P"), e cada símbolo tem o nome falado em texto oculto. `Mod` vale Ctrl por padrão; com `platform="mac"`, ou `platform="auto"` no macOS, vira ⌘, e as teclas ficam lado a lado sem o `+`. `labels` troca os nomes falados, em português por padrão. Só mostra: não registra atalho nem escuta o teclado. `formatShortcut(keys, platform)` devolve o mesmo atalho como texto ("Ctrl+K" ou "⌘K"). Tipos `KbdKeyName`, `KbdLabels`, `KbdPlatform` e `KbdProps`.
- `PinInput`: código de verificação em caixas, sobre um único `<input>` transparente, com rótulo, ajuda e erro pelo `Field`. O leitor de tela ouve um campo comum, colar entra de uma vez e o cursor fica sempre no fim. `length` (6 por padrão); `type="numeric"`, o padrão, com o teclado numérico e `autocomplete="one-time-code"`, ou `"alphanumeric"`, que escreve as letras em maiúsculas. O que se digita ou cola é filtrado pelo tipo e cortado no comprimento: "482-913" vira "482913". `value`, `defaultValue` e `onChange` trabalham com o texto; `onComplete` é chamado uma vez quando o código enche, sem enviar nada. `mask` mostra pontos no lugar dos caracteres, e `groups`, como `[3, 3]`, desenha um traço entre os grupos sem mudar o valor. Sem `label` nem `aria-label`, o campo tem o nome "Código de N dígitos" (ou "caracteres"). As caixas usam a borda de controle a 3:1. Com `error`, as caixas ganham a borda de perigo e o campo, `aria-invalid`. `size` `sm`, `md` ou `lg`. Tipos `PinInputProps`, `PinInputSize` e `PinInputType`.
- `Meter`: uma medida dentro de uma faixa conhecida, como armazenamento, cota ou nota, com `role="meter"`. Não é progresso: o `Progress` continua sendo `progressbar`. `label` é obrigatório e fica escrito acima do trilho; `value` é limitado entre `min` (0) e `max` (100). `low`, `high` e `optimum` decidem o tom pela regra do `<meter>` do HTML: na faixa do ideal, sucesso; na vizinha, atenção; na oposta, perigo. Sem nenhum dos três, o preenchimento fica na cor da marca. O valor sai sempre escrito abaixo do trilho e no `aria-valuetext`: vem de `valueLabel`, em texto ou função do valor, ou da porcentagem do intervalo formatada pela localidade (`locale`). O tom nunca é o único sinal. O trilho de 8px tem contorno a 3:1 e vale em cores forçadas. Tipos `MeterProps` e `MeterTone`.
- `Slider` e `RangeSlider`: ajuste de um valor (`number`) ou de uma faixa (`[number, number]`) por arrasto, toque ou teclado, no padrão WAI-ARIA Slider, com rótulo, ajuda e erro pelo `Field`. Cada polegar tem `role="slider"` e `aria-valuetext` formatado por `format`, as opções do `Intl.NumberFormat` na localidade de `locale`; na faixa, os nomes são "<rótulo>, mínimo" e "<rótulo>, máximo", e `labels` troca os textos. O valor fica escrito à direita do rótulo, sem balão. `min` (0), `max` (100), `step` (1), `largeStep` (dez passos) e `marks` opcionais, número ou `{ value, label }`, que só mostram: o encaixe é sempre o `step`. Teclado: setas um passo, PageUp e PageDown o passo grande, Home e End nos extremos. Clicar no trilho leva o polegar mais próximo; os polegares não se cruzam, e `minDistance` mantém um intervalo mínimo. No `RangeSlider`, arrastar entre os polegares move a faixa inteira com a mesma largura, e clicar ali sem arrastar não muda nada. `onValueChange` dispara durante o arrasto e `onValueCommit` ao soltar, e os dois a cada tecla. `value` e `defaultValue`; `name`, ou `startName` e `endName`, enviam o valor no formulário, e o `reset` volta ao inicial. `size` `sm`, `md` ou `lg`, com polegar de 16, 20 e 24px e área de toque de 44px nos três. Sem halo: no arrasto, o polegar cresce e a borda engrossa, e o anel de foco só aparece pelo teclado. Vale em cores forçadas e com movimento reduzido. Tipos `SliderProps`, `RangeSliderProps`, `RangeSliderLabels`, `SliderCommonProps`, `SliderMark`, `SliderRange` e `SliderSize`.
- `DatePicker` e `DatePickerRange`: `granularity="day" | "month" | "year"`, com padrão `"day"`. Em mês e ano, o painel mostra uma grade de 3 por 4 com os doze meses do ano ou doze anos por página, e as setas do cabeçalho trocam o ano ou a página. Na grade, `←` e `→` andam um, `↑` e `↓` andam três, `Home` e `End` vão ao começo e ao fim da linha e Enter escolhe; passar da borda vira o ano ou a página. O valor continua texto ISO, com o primeiro dia do período (`2026-06-01`, `2026-01-01`), e outro dia recebido vale como o primeiro. A máscara vira `mm/aaaa` ou `aaaa`, `+` e `-` andam um mês ou um ano, e o botão do painel vira "Este mês" ou "Este ano". O mês ou o ano atual fica em negrito e sublinhado, `min` e `max` recusam só os períodos que não tocam a faixa, e `isDateUnavailable` recebe o primeiro dia do período. No `DatePickerRange`, cada ponta é o primeiro dia do seu período, o gatilho mostra "01/2026 – 06/2026" ou "2024 – 2026", e as setas do gatilho deslocam o intervalo um período ou três. Tipos `DatePickerGranularity` e `DatePickerRangeGranularity`.
- `Calendar`: o calendário solto na página, o mesmo miolo do painel do `DatePicker`, sem borda nem fundo e com um mês por vez. `selectionMode="single"` escolhe uma data, e `onChange` recebe o texto ISO. Com `"range"`, o primeiro clique marca o início e o segundo, o fim; se vier antes, as pontas se invertem, e `onChange` recebe `{ start, end }`. Controlado por `value` ou não por `defaultValue`, com `minValue`, `maxValue`, `isDateUnavailable` e `aria-label` no grupo. O dia indisponível fica riscado, além de apagado, não se escolhe e tem ", indisponível" no nome; fora de `minValue` e `maxValue`, o dia só se apaga. Tipos `CalendarProps`, `CalendarSingleProps` e `CalendarRangeProps`.
- `SplitButton`: a ação principal e as variações dela, num grupo (`role="group"`, com o nome do `label`) de dois botões colados. O primeiro é a ação, com `label` e `onAction`. O segundo é um `ButtonIcon` que abre o `Menu`, com o nome `menuLabel`, por padrão "Mais opções de <label em minúsculas>", e anuncia o menu recolhido ou expandido. `items` segue o formato do `Menu`, com atalho, grupos com divisor, item desabilitado, tom de perigo e submenu, e `onMenuAction` recebe o `key` do item escolhido, depois do `onSelect` dele. A ação principal não muda sozinha para a última escolha do menu. `variant` `primary`, com um fio de 1px na cor do texto a 25% entre as partes, ou `secondary`, com a borda dividida; cantos de dentro retos; `size` `sm`, `md` ou `lg`, como no `Button`. `disabled` trava as duas partes e fecha o menu aberto; um item desabilitado no menu não trava a ação principal. Tipos `SplitButtonProps` e `SplitButtonVariant`.
- `AvatarGroup`: quem participa, num espaço curto, como os responsáveis de um registro ou quem o visualizou. É um `role="group"` com nome e total ("Responsáveis, 7 pessoas"), e cada avatar visível mantém o nome próprio. `label` é obrigatório; `people` recebe `name`, `src` e `initials` opcionais, como o `Avatar`, na ordem em que aparecem. `max` conta o "+N": com `max={4}` e sete pessoas, aparecem três avatares e "+4". Sem `overflow`, o "+N" é texto, com o nome "e mais 4", fora da ordem do Tab; com `overflow="popover"`, vira o botão "Ver mais 4 pessoas", que abre um `Popover` com a lista dos que não couberam, cada um com avatar e nome, e o Esc devolve o foco ao botão. Os círculos se sobrepõem em um quarto do tamanho, com um anel na cor da superfície, que `--pl-avatar-group-ring` troca. `size` `xs`, `sm`, `md` ou `lg`, os do `Avatar`. `labels` troca os textos, cada um uma função da quantidade, para o plural. Tipos `AvatarGroupLabels`, `AvatarGroupOverflow`, `AvatarGroupPerson` e `AvatarGroupProps`.
- `Sparkline`: tendência compacta ao lado de um número, sem eixo, grade nem balão, em linha (`variant="line"`, o padrão) ou barras (`"bar"`). Tem 24px de altura por padrão (`height`) e a largura do contêiner, ou `width`. É uma imagem, `role="img"`, cujo nome junta o `label` e a tendência do primeiro ao último valor válido: "Vendas nos últimos 30 dias: sobe 12%, de 18,2 mil a 20,4 mil". Não há leitura ponto a ponto. Os números saem compactos pela localidade; `format` recebe as opções do `Intl.NumberFormat` e `locale` a localidade, e `labels` troca "sobe", "cai", "estável", "sem dados" e o trecho "de … a …". Uma variação que arredonda para 0% é estável. Usa uma cor só, a da primeira série dos gráficos, sem tom de status. A linha marca o último ponto, as barras partem do zero e um valor que não é número abre um vão. O traço não se deforma quando a largura muda. Sem animação com movimento reduzido; em cores forçadas, `CanvasText`. Dentro do `CardMetric.Body`, acompanha a moldura: carregando vira esqueleto e, com erro, sai. `sparklineTrend` e `sparklineName` expõem o cálculo. Tipos `SparklineProps`, `SparklineVariant`, `SparklineLabels`, `SparklineTrend`, `SparklineDirection` e `SparklineNameOptions`.
- `Tabs`: `overflow="menu" | "scroll"`, para muitas abas numa largura curta. Sem ele, nada muda. Em `"menu"`, a faixa é medida por `ResizeObserver` e as abas que não cabem vão para o botão "Mais (N)", no fim da faixa e fora do `tablist`, que abre o `Menu` com elas; em `"scroll"`, a faixa rola na horizontal e leva a aba escolhida para a vista, sem rolar a página. A escolhida fica sempre na faixa: escolhida pelo menu, toma o lugar da última visível e recebe o foco. As setas, Home e End andam só pelas abas da faixa, e cada uma leva `aria-posinset` e `aria-setsize` contando também as do menu. Vale só na horizontal e sem `fitted`: na vertical a lista cresce para baixo, e com `fitted` as abas dividem a largura. `closable` no item põe um × dentro da aba, com `aria-hidden` e fora da ordem do Tab, e o Delete fecha a aba focada, que ganha a descrição "Delete para fechar"; os dois só avisam `onClose(key)`, e a aba some quando sai de `items`, o que deixa quem usa pedir confirmação antes. Clicar no × não escolhe a aba. Fechada a aba focada, o foco vai à vizinha da direita ou, na última, à da esquerda; fechada a escolhida, a escolha vai junto, por `onSelectedKeyChange` no modo controlado. `labels` troca "Delete para fechar" (`closeHint`), "Mais (N)" (`more`) e o nome do menu, "Mais abas" (`moreMenu`). Vale nas duas aparências. Tipos `TabsLabels` e `TabsOverflow`.
- `ComboBox`: `loading` troca as opções por uma linha "Carregando", com o indicador, e marca a lista com `aria-busy`; as opções antigas somem até o resultado chegar. Uma região de status oculta anuncia a espera uma vez, só se passar de 300 ms, e a contagem quando o resultado chega ("20 resultados", ou a mensagem de vazio). `labels` passa a valer também na escolha simples, e `ComboBoxLabels` ganha `loading`, `loadingMore` e `results`, uma função da contagem.
- `ComboBox` e `Select`: `onLoadMore` e `hasMore` carregam a lista por páginas. Chegar a três opções do fim, ou descer da última pela seta, pede a próxima página uma única vez; o pedido vale até as opções mudarem de tamanho, e fechar a lista ou buscar de novo permite pedir outra vez. Uma linha "Carregando mais" fica no rodapé sem tirar o foco nem mover a rolagem, e a contagem é anunciada quando a página chega ("40 resultados"). Com uma página a caminho, o `loading` do `ComboBox` não apaga as opções. No `Select`, os textos ficam em `loadingMoreMessage` e `loadedMessage`.
- `ComboBox` e `Select`: acima de 200 opções, a lista desenha só as linhas visíveis, sem propriedade a ligar, e cada opção leva `aria-setsize` e `aria-posinset` com a posição no total.
- `references` em `ChartBar`, `ChartLine`, `ChartArea` e `ChartCombo`: linhas (`{ type: 'line', value, label, tone? }`) e faixas (`{ type: 'band', from, to, label, tone? }`) de referência no eixo dos valores. A linha é tracejada, na cor do texto, com o rótulo e o valor na ponta direita; a faixa é um fundo a 12% do tom de status, atrás das marcas. Entram na legenda, no nome acessível e na visão em tabela, com uma coluna por referência e o "acima", "dentro" ou "abaixo" de cada ponto, e a escala se estende para alcançá-las. Tipos `ChartReference`, `ChartReferenceLine`, `ChartReferenceBand` e `ChartReferenceTone`.
- `exportable` nos gráficos da moldura comum (`ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`, `ChartWaterfall`, `ChartScatter`, `ChartHeatmap`, `ChartPie`, `ChartDonut`, `ChartRadial`, `ChartTreemap`, `ChartSunburst`, `ChartSankey`): menu "Opções do gráfico" com "Baixar PNG" e "Baixar SVG". O arquivo leva o título, o subtítulo e a legenda, sempre no tema claro e com fundo branco; o SVG sai com os estilos embutidos e o PNG no dobro da resolução, sem dependência nova.
- `exportChart(element, { format, fileName? })`: a mesma exportação como função, para pôr o botão onde o produto quiser. Sem `fileName`, o nome segue o título, sem acento nem espaço. Tipos `ChartExportFormat`, `ChartExportOptions` e `ChartCardProps`.
- `subtitle` nos mesmos gráficos: linha abaixo do título, que entra também no arquivo exportado.
- `Drawer`: `side="bottom"`, o painel que sobe da base da tela, sem alça de arrastar, com cantos de cima arredondados, a área segura de baixo dentro do rodapé e a altura do conteúdo até o teto do `size` (`sm` 50%, `md` 75%, `lg` 90% da tela). A mecânica é a mesma do `Dialog`; sem `title`, não há botão Fechar, e o produto põe o próprio. `DrawerSide` passa a aceitar `'bottom'`; os lados `left` e `right` não mudam.
- `TabsNav`: `followScroll`, para abas que são seções da mesma página (`href="#id"`). A barra fica presa ao topo da área que rola, a página ou um contêiner, e a seção atual é a última cujo topo chegou à borda de baixo da barra; no fim da rolagem, é a última. A aba atual vem para o meio da faixa, leva `aria-current="location"`, e `onCurrentChange` avisa só quando a seção muda. `current` passa a ser opcional, com `defaultCurrent`: sem ele, a barra guarda a seção sozinha. `stickyOffset` é o `top` do sticky, e um `top` em `style` vence. No clique, a seção recebe um `scroll-margin-top` com a altura da barra, para o título não ficar por baixo. Sem `followScroll`, nada muda.
- `Card.Media`: imagem do cartão, no topo (`placement="top"`) ou ao fim da linha (`placement="end"`), com `ratio` `1:1`, `4:3` ou `16:9`. Ao fim, a largura vem de `--pl-card-media-size` (88px por padrão), que o produto define em qualquer ancestral. Sem `src`, ou se a imagem não carregar, não é desenhada, e o cartão fica como sem imagem. Nada muda nos cartões sem `Card.Media`.
- Token `--pl-color-primary-outline`: a borda do preenchimento primário no `Switch` ligado e no `Checkbox` marcado. `createPalette` o declara, com o traço da paleta no tema claro e o próprio preenchimento no escuro, quando o preenchimento fica abaixo de 3:1 contra a superfície clara. As paletas fixas não o declaram, e cada escopo de `data-palette` o zera, para a paleta aninhada não herdar o contorno da de fora.
- `measurePalette(cor, opcoes)`: o laudo da paleta de `createPalette`, para o produto mostrar a quem escolheu a cor o que ficou como estava e o que mudou. Uma medida por papel (`text-on-fill`, `hover`, `active`, `strong`, `outline` e `container`), no tema claro e no escuro (`theme`), com as cores, a razão de contraste arredondada a duas casas, o mínimo, `passes`, decidido pela razão sem arredondar, `adjusted`, quando a biblioteca escolheu outra cor que não a informada ou o passo padrão, e `imposed`, quando a cor veio do produto, como o texto de `onSolid`. Recusa as mesmas cores que `createPalette`, com o próprio nome na mensagem, e não avisa no console. Tipos `PaletteMeasure`, `PaletteRole` e `PaletteTheme`.
- `FilePreview`: quadro de prévia de arquivo, em 40, 56 ou 96px, com imagem ou pôster, ícone de reserva, play num disco escuro no vídeo, estado em borda e ícone (também no `sm`), progresso e selo. A imagem vem de `src` ou de `file`, o próprio `File` ou `Blob`, e com `file` o quadro cria a URL de objeto ao montar e a revoga quando o arquivo troca e ao desmontar. A imagem que falhou antes da hidratação também cai no ícone de reserva; o progresso é limitado de 0 a 100, e `NaN` o deixa indeterminado. Em cores forçadas, o erro ganha borda dupla. `FileUploadItem` ganha `preview` (`{ file, src, kind }`), que põe o quadro `sm` no lugar do ícone do item. Tipos `FilePreviewKind`, `FilePreviewProps`, `FilePreviewSize` e `FilePreviewStatus`.
- `ColorField`: campo de cor livre, com o código hexadecimal, as amostras sugeridas pelo produto (`suggestions`) e o conta-gotas do navegador onde ele existir. Exporta também `normalizeHex`.
- `form` no `ColorPicker`: o `id` do formulário dos rádios, como o atributo nativo. Leva a escolha a um formulário fora do grupo.
- `CopyField`: valor copiável, com rótulo, valor em fonte mono, botão "Copiar" que passa a "Copiado" e anuncia como status, e valor oculto opcional (`masked`) com "Mostrar". O nome do botão leva o rótulo do campo ("Copiar <rótulo>"). A recusa da cópia é anunciada ("Não foi possível copiar"), e o valor à vista fica selecionado para copiar pelo teclado. `labels` troca os textos. Tipos `CopyFieldLabels` e `CopyFieldProps`.

### Corrigido

- Borda dos controles a 3:1: `--pl-control-border` (`#8F8F8F` no claro e `#6A6F74` no escuro, ao menos 3:1 contra a superfície e a página), passa a ser a borda de `InputText`, `Textarea`, `Select`, `ComboBox`, `DatePicker`, `TimePicker`, `InputPassword`, da caixa do `Checkbox` e do `Radio`, do cartão do `RadioGroup` e do `CheckboxGroup`, do trilho do `Switch` desligado, da zona do `FileUpload`, da caixa e da busca da `List` e da classe de campo do `Field`. A borda clara de `--pl-color-border-strong` ficava entre 1,2:1 e 1,7:1 contra a superfície e a página, abaixo dos 3:1 que o contorno de um controle exige (WCAG 1.4.11). Pela política de versão, é correção de acessibilidade: a tela muda só onde reprovava, e a borda passa a um contorno cinza visível. O hover derivado, `--pl-control-border-hover` em `control.css`, passa a misturar o traço primário com `--pl-control-border`, e por isso muda também a borda sob o ponteiro de peças que não usam `--pl-control-border` em repouso: o `Button` secundário (no hover e no pressionado) e a `Tag`, que seguem em `--pl-color-border-strong`, e o `ButtonTile`, que segue em `--pl-color-border`. `--pl-color-border-strong` continua para divisas e gráficos, e o par "contorno do campo" sai das exceções aceitas do laudo. Quem quiser a borda clara redefine `--pl-control-border` no produto.
- `Switch` e `Checkbox`: numa paleta própria de cor clara, como o amarelo, o `Switch` ligado e o `Checkbox` marcado ficavam abaixo de 3:1 contra a superfície clara e se perdiam na tela. Agora ganham uma borda no traço da paleta, mais escura que o preenchimento. Nas paletas fixas e nas cores que já chegam a 3:1, nada muda.
- `TabsNav`: sem `fitted`, as abas também dividiam a largura em partes iguais e a faixa nunca rolava, por um seletor quebrado na folha. Agora cada aba tem o tamanho do rótulo e a faixa rola quando não cabe, como nas `Tabs`.
- `DatePicker`, `DatePickerRange` e `DateTimePicker`: o dia recusado por `isDateUnavailable` só se distinguia pela cor. Agora também fica riscado no calendário e se anuncia com ", indisponível".
- `DatePicker`, `DatePickerRange` e `DateTimePicker`: o título do mês no calendário punha maiúscula em todas as palavras ("Novembro De 2026"). Agora só a inicial ("Novembro de 2026").
- `Drawer`: em cores forçadas, a sombra sumia e a gaveta da esquerda ou da direita não se separava da página. Agora a face de dentro tem uma borda, transparente no uso comum, que vira a cor do texto do sistema.
- `CodeBlock`: quando o navegador recusava a cópia, ou a página não tinha a Clipboard API, como em HTTP, o botão "Copiar" não fazia nada e não avisava. Agora a região de status anuncia "Não foi possível copiar" e o código fica selecionado para copiar pelo teclado. Copiar de novo antes do fim do aviso recomeça os dois segundos e anuncia outra vez.

## [0.7.1] — 2026-11-24

### Adicionado

- Tokens `--pl-color-primary-fill-hover` e `--pl-color-primary-fill-active`: o fundo do hover e do pressionado do `Button` primário, sob o texto `--pl-color-on-primary`. Nas paletas fixas valem `--pl-color-primary-hover` e `--pl-color-primary-active`, como antes; uma paleta de `createPalette` os declara quando o texto não se lê sobre os passos 60 e 70 da rampa. `--pl-color-primary-hover` e `--pl-color-primary-active` continuam sendo a cor de links, do `Breadcrumb`, do texto do `Button` secundário e do `Progress`.
- `Button`: `variant="neutral"`, um tonal cinza sem a cor da marca, e `variant="link"`, uma ação em linha que herda a fonte do texto, sempre sublinhada e com foco por contorno. As duas valem também com `href`.
- `Button`: `disabledReason`, que com `disabled` mantém o botão focável com `aria-disabled`, bloqueia clique, Enter e Espaço e o descreve com o motivo.
- `Button`: o estado ligado de `aria-pressed`, tonal da marca, vale em qualquer variante, dentro ou fora da `Toolbar`.
- `Button`: ganchos `--pl-button-bg`, `--pl-button-fg`, `--pl-button-border`, `--pl-button-bg-hover`, `--pl-button-bg-active` e `--pl-button-bg-pressed`, lidos com o valor da variante como reserva. Definidos em qualquer ancestral, vencem sem depender da ordem das folhas.
- `ButtonIcon`: `size="xs"` (24px, tipo `ButtonIconSize`), `count` e `countLabel` para o selo de contagem no canto, que entra no nome ("Filtros, 3"), e `disabledReason`, com a dica "rótulo — motivo".
- `Badge`: `variant="count"`, o selo de contagem solto, e o gancho `--pl-badge-surface`.
- `ButtonTile`: `hideLabel` mostra só o ícone e mantém o rótulo como nome e na dica; o rótulo visível hifeniza a palavra que não cabe.
- `InputText`: `end` põe um controle dentro da borda, ao fim do campo e depois da `unit`. `clearable` (com `clearLabel`) mostra um botão de limpar quando há texto, que esvazia o campo, chama `onValueChange('')` e devolve o foco. `loading` (com `loadingLabel`) mostra um indicador e anuncia o carregamento numa região de status. Com qualquer uma delas, a borda e o foco passam ao invólucro, sem mudar a medida do campo. A cor do ícone inicial vem de `--pl-input-icon-color`.
- `Field`: `labelAddon` põe um selo, uma dica ou um link ao lado do rótulo, fora do nome do campo. `aside` põe um controle na linha do campo, com a mensagem abaixo dos dois. `InputText`, `InputPassword`, `Textarea`, `Select` e `ComboBox` repassam as duas.
- `InputPassword`: `onValueChange` entrega o texto a cada mudança.
- `FieldRow`: `labelAddon` ao lado do título, `align="start"` para o controle alto e `--pl-field-row-label-width` para dar a todas as linhas a mesma coluna de rótulos.
- `ColorPicker`: `--pl-color-picker-size` e `--pl-color-picker-gap` ajustam o tamanho das amostras e o espaço entre elas.
- `Select`: a opção aceita `group`, como no `ComboBox`.
- `Checkbox`, `Radio` e `Switch`: `description`, um texto abaixo do rótulo, dentro da área clicável, que descreve o controle pelo `aria-describedby`; o nome continua só o rótulo.
- `RadioGroup` e `CheckboxGroup`: `variant="card"` põe cada opção num cartão inteiro clicável, com a borda, o anel e o fundo da marca na escolhida e o foco no cartão; as opções continuam rádios e caixas nativos. `labelAddon` põe um conteúdo ao lado da legenda, fora do nome do grupo. O `Switch` também ganha `labelAddon`.
- `FileUpload`: `acceptPaste` recebe o arquivo colado com o foco dentro do componente, pela mesma conferência de tipo e tamanho; `labels` troca a instrução e o botão da zona; `hideLabel` tira o rótulo da vista sem tirar o nome; `showRestrictions={false}` tira da vista a linha dos tipos e do limite, que segue na descrição; `statusLabel` em cada item vence "Enviando" e "Enviado" e nomeia a barra de progresso.
- `Dialog`: `title` e `description` aceitam conteúdo rico, e o corpo que rola passa a ser nomeado por `aria-labelledby`. `help` põe uma dica ao lado do título, fora do `h2`. `flush` tira o respiro do corpo. `placement="top"` prende o cartão perto do topo. No `Drawer` valem o título, a descrição e o `help` em nó.
- `Menu`: o item com `href` ou `linkProps` vira link (`<a role="menuitem">`), com o `as` do `Menu`; `detail` escreve um valor à direita, que entra no nome do item; `header` põe um bloco no topo, fora da lista, que a descreve.
- Token `--pl-z-popover`: a camada dos painéis ancorados de `Popover`, `Menu`, `Select`, `ComboBox`, seletores de data e hora e `Toolbar` ancorada, no lugar do `z-index` fixo do react-aria. O `Tooltip` passa a usar `--pl-z-tooltip`. O destino do portal não pode criar outro contexto de empilhamento.
- `Sidebar.Panel`: `enteredPath`, `defaultEnteredPath` e `onEnteredPathChange` controlam o caminho da pilha (`nestedMode="stack"`) pelos `value` dos ramos; `followCurrent` leva o caminho ao pai do item atual; `header` põe conteúdo entre a marca e a lista, fora da rolagem.
- `Sidebar.Item`: `value` é a identidade estável do ramo que o caminho da pilha usa.
- `Sidebar.RailItem`: `toggleSubmenu={false}` faz o módulo atual navegar em vez de alternar o submenu. `Sidebar.Rail`: `header`, um grupo abaixo da marca, simétrico ao `footer`.
- `Sidebar`: aceita `className`, `style`, atributos e `ref`, que vão à navegação e à superfície da gaveta; com `{...createPalette(cor)}`, a cor própria fica só na navegação. As subpartes levam `data-part` (`list`, `group`, `group-title`, `branch`, `item`, `back`), e as variáveis `--sidebar-icon-color`, `--sidebar-item-weight`, `--sidebar-branch-weight` e `--sidebar-stack-offset` ajustam o desenho. A conta em `accountMode="cover"` entra com o movimento da pilha.
- `Breadcrumb`: `compact` põe a trilha numa linha só: o primeiro nível, os intermediários num botão "…" que abre um menu com eles, e o último com reticências. O nome do botão traz os níveis recolhidos, e `compactLabel` troca o começo dele.
- `SidePanel`: `narrowBelow` escolhe a largura em que o painel vira gaveta. Sem ele, o painel segue o `narrowBelow` do `SidebarProvider` ou do `AppShell` em volta.
- `AppShell`: na impressão, a página sai inteira no fluxo do documento, sem a navegação, o `SidePanel` e o botão de abrir, e com a barra só com a trilha. A tela não muda.
- Ganchos de folha e de casca: `Card`, `CardMetric`, `DataGrid`, `AppShell.Page` e o trilho da `Sidebar` leem `--pl-sheet-border`, `--pl-sheet-radius` e `--pl-sheet-shadow`; a folha da página, o trilho, a `AppShell.PageBar` e o `PageHeader` leem `--pl-shell-border`. Sem eles, nada muda.
- `EmptyState`: `headingLevel` faz do título um cabeçalho de `h1` a `h6`, com o mesmo desenho.
- `Card.Header`: `headingLevel` aceita 1; `icon` põe um ícone decorativo num ladrilho tonal à esquerda do título; `href`, `linkProps` e `as` fazem do título um link, sem tornar o cartão clicável. `--card-gap` passa a ser variável pública documentada.
- `Table`: `surface="inherit"` deixa a tabela sem fundo e o cabeçalho translúcido sobre a superfície em volta; com `stickyHeader`, o cabeçalho fica opaco na cor de `--table-surface`. `hideBelow` aceita uma largura em pixels, como `hideBelow={640}`.
- `Tabs` e `TabsNav`: `count` no item mostra um selo depois do rótulo, e a contagem entra no nome da aba ("Em aberto, 24"). `actions` põe ações ao lado das abas, fora da lista de abas. `appearance="segmented"` desenha o trilho do `SegmentedControl` sem mudar a semântica de abas. Nas `Tabs`, `muted` dá menor peso à aba, que continua focável e selecionável; na `TabsNav`, `icon` põe um ícone decorativo antes do rótulo.
- `SegmentedControl`: por item, `className`, `trailing` (conteúdo visível depois do rótulo, fora do nome) e `description` (texto ligado ao rádio por `aria-describedby`). O segmento leva `data-selected` e `data-disabled`. Quando o trilho rola, o escolhido entra na vista ao montar e a cada troca, sem rolar a página.
- `Pagination`: `hideOnSinglePage={false}` mantém o intervalo e as setas desabilitadas quando há uma página só. `formatPaginationRange` exporta o texto padrão do intervalo, como `1.201–1.250 de 4.380`, para usar fora dela.
- `Steps`: `layout="inline"`, com o número num círculo ao lado do nome e uma linha até a próxima etapa; `showPosition` mostra a posição da etapa atual, como "Etapa 2 de 3", e `formatPosition` troca o texto.
- `DataGrid`: `height="auto"` com `maxHeight`: a grade cresce com as linhas até a altura máxima, e só então rola; sem `maxHeight`, mostra todas as linhas.
- `Avatar`: `decorative` tira o avatar da árvore de acessibilidade, para quando o nome já está escrito ao lado; `initials` troca as iniciais tiradas do nome; `size="xs"`, de 24px; `--pl-avatar-bg` e `--pl-avatar-fg` trocam o fundo e o texto das iniciais; a foto ganha um contorno sutil para dentro, que a separa da superfície.
- `Tag`: `appearance="filled"`, com fundo neutro e sem contorno; `removeLabel` troca o verbo do nome do botão de remover; a raiz leva `data-selected` e `data-disabled`; `--pl-tag-radius`, `--pl-tag-bg` e `--pl-tag-shadow` trocam o raio, o fundo e a sombra.
- `Alert`: `tone="neutral"`, para o contexto sem urgência, que não é anunciado ao aparecer; `icon`, decorativo, antes do texto; `action`, ao lado do texto quando a mensagem tem 480px ou mais e abaixo dele quando é mais estreita; `title` aceita conteúdo rico.
- `Accordion`: `indicator="plus"`, que vira o sinal de menos ao abrir; `appearance`, com `separated` para um cartão por seção; `headerStyle="compact"`, cabeçalho denso em texto de legenda; por item, `icon`, `overline`, `end` e `endLabel`, com `overline` e `endLabel` no nome do cabeçalho; `data-expanded` no item aberto; `--accordion-header-surface` e `--accordion-panel-surface` trocam o fundo do cabeçalho e do painel.

### Alterado

- `CONTRIBUTING.md` §11: ampliar o tipo de uma propriedade de entrada (um membro novo numa união, `ReactNode` onde só se aceitava `string`) é compatível; estreitar uma entrada, ou mudar o tipo do que o componente entrega, é incompatível. Correção de acessibilidade que muda a medida visual só onde ela reprovava é correção.

### Corrigido

- `createPalette`: quando nem branco nem grafite chegam a 4,5:1 sobre a cor, o texto passa a ser o que medir mais entre branco, grafite e preto. Quando o texto não se lê sobre o hover ou o pressionado do botão primário, esses fundos passam a ser o próprio preenchimento, clareado ou escurecido para longe do texto. As paletas que já passavam não mudam. Com `createPalette('#F26B35')`, o texto do botão primário passa de grafite (4,06:1) a preto (6,93:1), e o hover e o pressionado clareiam em vez de escurecer. O que o produto precisa fazer: atualizar as imagens de referência dos testes de imagem com botão primário numa paleta própria.
- `ButtonIcon`: a dica, que repete o nome, deixa de ser ligada como descrição, e o leitor de tela anuncia o nome uma vez só.
- `Checkbox`: o visto e o traço do indeterminado passam a ter a cor de `--pl-color-on-primary`, e não branco fixo; numa paleta própria de cor clara, a marca sai escura e legível. Marcada ou indeterminada e desabilitada, a caixa mantém o fundo e a borda da marca, apagados pela opacidade do desabilitado, em vez de perder o fundo. Vale também para as caixas do `DataGrid` e da `Table`.
- `InputPassword`: com `showToggle={false}`, o texto não reserva mais no fim o espaço do botão de mostrar.
- `FieldRow`: sem controle a apontar, o título sai como texto em vez de um `<label>` sem alvo, com o mesmo desenho.
- `ToastRegion`: com um `Dialog` ou `Drawer` aberto, os avisos continuam visíveis ao leitor de tela, o foco entra neles e o clique num aviso não fecha mais o diálogo.
- `Dialog`, `Drawer` e `Popover`: `onKeyDown`, `onKeyUp`, `onFocus` e `onBlur` passados pelo produto somam-se aos do componente, em vez de serem apagados.
- `Popover`: o Esc fecha o painel também com o foco fora dele, sem mover o foco; com painéis aninhados, fecha o de cima.
- `Tooltip`: aberta pelo foco do teclado, a dica deixa passar o ponteiro e fecha no primeiro toque fora, sem receber o clique do controle vizinho. Aberta pelo ponteiro, continua aceitando o ponteiro.
- `Menu`: rolar a página não fecha mais o menu, que acompanha o gatilho; ele fecha quando rola um contêiner interno que contém o gatilho. O foco nos itens não rola mais a página nem o contêiner do gatilho. O Esc avisa `onOpenChange(false)` uma vez só.
- `Sidebar`: na pilha, entrar num ramo dentro de outro, ou usar `defaultExpanded` num item de segundo nível, não deixa mais a lista vazia; o voltar sobe um nível com o nome do pai e devolve o foco ao item de origem.
- `Sidebar.Account`: a conta tem a própria pilha. Entrar num ramo dela e fechá-la não esvazia mais a lista do módulo, abrir um ramo não fecha mais a conta, e em `cover` a conta fecha ao trocar de módulo.
- `Sidebar.Item` e `Sidebar.RailItem`: o `aria-current` passado pelo produto não é mais sobrescrito; o módulo atual que alterna o submenu anuncia `aria-expanded` e `aria-controls`.
- `Sidebar`: o respiro da gaveta do celular no lado esquerdo não depende mais da ordem em que as folhas de estilo carregam.
- `SkipLink`: escolher o link leva o foco ao conteúdo principal, que ganha `tabindex="-1"` quando não é focável, e rola até ele sem mudar o endereço.
- `AppShell.PageBar`: a barra tem 46px de altura mínima e cresce com o conteúdo, em vez de cortar uma trilha em duas linhas.
- `Breadcrumb`: um nível intermediário sem `href` deixa de ter o estilo da página atual, que fica só no último.
- `Tabs`: com `fillHeight` na orientação vertical, o painel ocupa a altura e rola por dentro.
- `TabsNav`: a `className` do `linkProps` soma às classes da aba em vez de apagá-las, e o `aria-current` do `linkProps` não sobrescreve o `aria-current="page"` da aba atual.
- `DataGrid`: as colunas flexíveis dividem a largura fracionada da tela, arredondada para baixo, e não mais o `clientWidth` arredondado, que podia somar um pixel a mais, abrir a barra de rolagem e entrar em laço de redimensionamento. Com `height` numérico, a calha da barra vertical fica reservada, e as colunas não mudam de largura quando as linhas passam da altura; nos sistemas de barra clássica, as colunas flexíveis ficam mais estreitas pela largura da barra.
- `Avatar`: o fundo fica só nas iniciais e não aparece mais nas bordas transparentes da foto.
- `AvatarItem`: o `Avatar` passa a ser decorativo, porque o título já mostra o nome, e o leitor de tela o lê uma vez só. O que o produto precisa fazer: um teste que procure o avatar por `getByRole('img', { name })` dentro do `AvatarItem` passa a procurar pelo título; com `decorative={false}` no `Avatar`, ele continua nomeado.
- `Tag`: na etiqueta de alternar, a área de clique cobre a pílula inteira, com o respiro, e não só o texto; o botão de remover continua acima dela.
- Laudo de contraste (`npm run check:contraste`): passa a medir o texto sobre o fundo do hover e do pressionado do botão primário. No laranja, o branco sobre o hover mede 3,98:1, como sempre mediu sem ser conferido; fica registrado como exceção, junto da do preenchimento.

## [0.7.0] — 2026-11-13

### Incompatível

- `Table`: o `hideBelow` passa a medir a largura da própria tabela, a do envoltório que rola e que vem do elemento pai, por container query, e não a da janela, com os mesmos valores: `sm` 900px, `md` 1180px e `lg` 1280px. Uma tabela de 745px numa janela de 1280px agora esconde a coluna `lg`, e uma de 1300px numa janela de 800px agora a mostra. O envoltório vira contêiner de medida (`container-type: inline-size`): sua largura deixa de depender do conteúdo, então uma `Table` dentro de um pai que se ajusta ao conteúdo, como um item flex sem largura, encolhe a zero. O que o produto precisa fazer: conferir as telas em que a largura da tabela difere da da janela, como as de coluna lateral, `SidePanel` e `Card` estreito, e dar largura ao pai que se ajusta ao conteúdo, por exemplo `width: 100%` ou `flex: 1; min-width: 0` no item flex. O `DataGrid` não tem `hideBelow` e não muda.
- Barra de rolagem: todo contêiner que rola dentro dos componentes passa a ter barra fina, com o polegar transparente em repouso, que aparece quando o ponteiro paira sobre o contêiner ou o foco está dentro dele, e não mais a barra padrão do navegador, que ocupa espaço e destoa do layout. Vale para a `Table`, o `DataGrid` e o filtro de valores dele, o `CodeBlock`, a `List` e as listas do `Select` e do `ComboBox`, o `Menu`, o `Popover`, o corpo do `Dialog`, do `Drawer` e do `SidePanel`, as `Tabs`, a `TabsNav`, o `SegmentedControl`, a legenda lateral dos gráficos, as tabelas de leitura dos gráficos, o `ChartTimeline`, o corpo do `AppShell` e o submenu e a conta da `Sidebar`; o trilho da `Sidebar` segue sem barra. A rolagem por roda, toque e teclado não muda, e a barra da página inteira continua sendo do produto. A cor é o novo token `--pl-scrollbar-thumb`, a cor do texto a 54% no tema claro e a 37% no escuro, o menor valor de cada tema que dá ao polegar ao menos 3:1 contra o fundo da página, do cartão e do `Dialog`, nas três paletas. A barra fica mais fina, e as imagens dos testes de imagem desses componentes mudam. O que o produto precisa fazer: atualizar a referência dos testes de imagem que mostram contêineres que rolam e conferir as telas em que a largura da barra importava. No Safari 17.5, que não aplica `scrollbar-width` nem `scrollbar-color`, sem o `reset.css` do pacote vale a barra do sistema, e com ele vale a barra do `::-webkit-scrollbar` dele, com polegar de 10px sempre visível; do Safari 18.2 em diante vale a barra fina.
- `CheckboxGroup`: o `onValueChange` passa a entregar `readonly string[]`, e não `string[]`, como o `ComboBox`, a `Table` e o `DataGrid`; `value` e `defaultValue` já eram `readonly string[]`. O que entra e o que sai em tempo de execução não muda. O que o produto precisa fazer: onde o código muta a lista recebida (`push`, `sort`, `splice`) ou a guarda num estado tipado `string[]`, como `useState<string[]>`, copiar a lista (`[...valores]`) ou tipar o estado como `readonly string[]`.
- `DataGrid`: a direção da ordenação passa a ser `'ascending'` e `'descending'`, o vocabulário da `Table`, do `aria-sort` e do React Aria, no lugar de `'asc'` e `'desc'`. Vale para `DataGridSortDirection`, para `DataGridSortItem` e para tudo que o carrega: `sort`, `defaultSort`, `onSortChange`, o `sort` do `onQueryChange` e do retrato de `onStateChange`. O que o `DataGrid` entrega passa ao vocabulário novo; `sort` e `defaultSort` seguem aceitando `'asc'` e `'desc'`, obsoletos, até a 0.8.0, com aviso no console só em desenvolvimento, e o retrato salvo com os nomes antigos continua sendo restaurado. O que o produto precisa fazer: onde compara a direção recebida com `'asc'` ou `'desc'`, ou a manda ao servidor como texto, comparar com `'ascending'` e `'descending'`, e trocar os nomes nas propriedades que passa. O tipo de entrada das duas propriedades é `DataGridSortItemInput`.
- `AppShell`: a moldura passa a ocupar a janela (`100dvh`) por padrão, em vez de a altura do elemento que a contém. Quem embute a moldura numa caixa de altura fixa, como um cartão ou uma demonstração, ou põe algo acima dela, passa a vê-la transbordar a caixa. O que o produto precisa fazer: redefinir `--pl-shell-height`, por exemplo para `100%`, na caixa ou num ancestral. Quem dava altura a `html`, `body` e `#root` não precisa mudar nada.
- `Sidebar.Panel`: a largura padrão do submenu passa de 232 para 256 px: a página perde 24 px de largura onde o submenu está aberto, e a gaveta do celular fica 24 px mais larga. A medida agora é do produto, pelo `width`. O que o produto precisa fazer: para manter a medida antiga, passar `width={232}`.
- `PageHeader.Back`: o voltar passa a ser um link acima do título, alinhado à borda do conteúdo, com a seta e o texto visível, e a 12 px do título. O cabeçalho com voltar fica mais alto, e o título passa a começar na borda, alinhado à descrição e ao contexto. O texto vem de `children`; sem ele, aparece o `label` inteiro, que segue como nome acessível e deve conter o texto visível. O que o produto precisa fazer: para um texto curto, passá-lo em `children` e manter o `label`: `<PageHeader.Back href="/pedidos" label="Voltar para Pedidos">Pedidos</PageHeader.Back>`.
- `PageHeader`: com ou sem voltar, o título, os selos e as ações se alinham pela primeira linha do título. Quando o título ocupa mais de uma linha, ele deixa de ficar centralizado na altura das ações, e os selos e a primeira fileira de ações ficam na altura da primeira linha dele. Sem busca, as ações que quebram em duas fileiras descem ao lado da descrição e do contexto, sem abrir espaço entre o título e a descrição; com busca, continuam na linha do título. Por isso a altura do cabeçalho muda: com ações numa fileira, fica 4 px mais baixo quando há descrição ou contexto e 2 px sem eles, e com ações em duas fileiras, mais baixo pelo espaço que deixa de existir entre o título e a descrição. Abaixo de 640 px de largura do cabeçalho, nada muda. O que o produto precisa fazer: conferir as telas e os testes visuais que dependem da altura do cabeçalho.
- `Card.Header`: o `trailing` fica centrado na primeira linha do título. Antes, alinhado pelo topo, um botão de 32 px ficava 4 px abaixo dela. A altura do cabeçalho não muda. Mais alto que o maior controle, de 56 px, o `trailing` para de subir e não sai do cabeçalho. Vale para `size="md"` com `trailingWhenNarrow="keep"`, o padrão. O que o produto precisa fazer: atualizar a referência dos testes de imagem que mostram o cabeçalho com `trailing`.
- `DatePicker`, `TimePicker` e `DateTimePicker`: o valor não vira mais `null` durante a digitação. Antes, a data ou a hora pela metade passava `onValueChange(null)`; agora o valor anterior fica até o texto formar um valor inteiro, e só esvaziar o campo por inteiro passa `null`. O que o produto precisa fazer: nos testes e na lógica que esperavam `null` ao digitar pela metade, esperar o valor anterior, sem nova chamada, e tratar o texto incompleto ao sair do campo, quando ele se completa ou fica inválido, com a mensagem do campo e o `onInvalidText`.
- `DatePicker`, `TimePicker` e `DateTimePicker`: o separador digitado, a barra, os dois pontos ou o espaço do `DateTimePicker`, fecha o grupo em andamento, e o grupo de um dígito ganha o zero à esquerda. Antes, o texto ficava como digitado; agora as teclas `1`, `/` mostram `01/`, `1/3/2026` mostra `01/03/2026` e `8:3` mostra `08:3`, que vale 08:30. O valor gravado não muda: `1/3/2026` continua valendo 01/03/2026. O separador no começo do campo, repetido ou depois do último grupo é ignorado, e o espaço só fecha a data com o ano de 2 ou 4 dígitos. O texto colado é lido do mesmo jeito, e a data em ISO, como `2026-03-01`, continua aceita no `DatePicker`. O que o produto precisa fazer: nos testes que digitam a data ou a hora tecla a tecla com o separador e conferem o texto do campo, esperar o grupo com o zero à esquerda.
- `DateTimePicker`: durante a digitação, o valor só grava com a data e a hora completas. Antes, a data inteira sem hora gravava meia-noite na hora; agora a meia-noite vale ao confirmar com Enter ou sair do campo. O que o produto precisa fazer: nos testes que esperavam `onValueChange` com meia-noite logo após digitar a data, confirmar ou sair do campo antes.
- `Sidebar`: trilho e submenu andam numa grade comum de 36 px, a linha de 34 px mais 2 px de intervalo. O item do trilho passa de 38 para 34 px de altura e o filho de terceiro nível do submenu, de 30 para 34 px, o que muda o espaço vertical que o trilho e o submenu ocupam. O botão de voltar do terceiro nível em pilha também passa de 30 para 34 px. O título de grupo ocupa uma linha de 34 px, em 13 px, negrito, na cor do texto e sem caixa alta, no lugar do texto pequeno, em caixa alta e na cor terciária. A marca do trilho e o cabeçalho do submenu começam na mesma altura, e há 24 px, e não 8 px, entre eles e o conteúdo. O que o produto precisa fazer: atualizar os testes visuais e as telas que dependem dessas medidas.
- Títulos de seção e rótulos deixam de ser em caixa alta com espaçamento entre letras, em todo o design system: o título de grupo da `Sidebar`, o do `Menu`, o da `List`, o cabeçalho das colunas do `DataGrid`, os títulos de grupo do `ChartTimeline` e os da `Columns`, além do Showcase, passam a caixa normal, em negrito, com o espaçamento normal. Tamanho e cor não mudam, exceto no título de grupo da `Sidebar`, que ganha a cor do texto e o tamanho descrito acima. Sem o espaçamento entre letras, o texto muda de largura. O que o produto precisa fazer: atualizar a referência dos testes de imagem que mostram esses títulos (`CONTRIBUTING.md` §11) e conferir as telas em que a largura do texto importa.
- `Sidebar.Account`: com `accountMode="inline"`, o cartão surge por cima da lista do módulo e deixa de empurrá-la ou encolhê-la; antes, a lista encolhia e rolava. Clicar fora do cartão, dentro do submenu, só fecha a conta, sem acionar o item que está embaixo, e devolve o foco ao bloco da conta. Com `accountMode="cover"`, as opções ocupam o lugar da lista como itens do submenu, sem cartão, e o cabeçalho com o avatar e o nome, no alto delas, deixa de existir: o bloco do rodapé continua mostrando a identidade e fecha a conta. O que o produto precisa fazer: conferir o desenho onde dependia da altura que a lista perdia ou do cabeçalho de identidade.
- `Sidebar.Account`: o avatar do bloco da conta passa a ter o tamanho de `--sidebar-avatar-size`, 40px por padrão, mesmo com `size` passado no `Avatar`. O que o produto precisa fazer: para outro tamanho, redefinir a variável.
- Densidade de toque: quando o ponteiro principal é o dedo (`@media (pointer: coarse)`), as alturas de controle `--pl-control-height-sm` e `--pl-control-height-md` sobem de 32 e 36 px para 44 px, a referência da Apple, e o `Button` grande, o `ButtonIcon` grande e o `SegmentedControl` grande passam a 48 px; os números e as setas da `Pagination` passam a 44 px, em altura e largura mínima. Vale para todo componente que usa esses tokens (campos, `Button`, `ButtonIcon`, `Select`, `ComboBox`, seletores de data e hora, `PageHeader`, `Sidebar`), sem opção para desligar. Na `Sidebar`, a linha do trilho e do submenu passa de 34 para 42 px e a grade, de 36 para 44 px, com o cabeçalho do submenu e a marca do trilho em 44 px, para caber o botão de recolher ou fechar; a marca mantém o tamanho e fica centralizada. Um valor de `--sidebar-row` ou `--sidebar-brand-size` definido pelo produto vale em qualquer ponteiro. O computador e o tamanho grande dos campos, que já tem 56 px, não mudam. O que o produto precisa fazer: nada no código; conferir, num aparelho de toque ou na emulação de toque, os layouts que somam alturas de controle à mão ou fixam altura em pixels ao lado desses controles, e os testes de imagem feitos em toque.
- Escrita da direita para a esquerda (`dir="rtl"`): o `side` do `Drawer` passa a ser o lado físico da janela; antes, `side="left"` abria o `Drawer` à direita, e `side="right"`, à esquerda. O `SidePanel`, que vira `Drawer` na largura estreita, acompanha. Na mesma escrita, o `AppShell` passa a dispor a navegação, a página e o `SidePanel` na mesma ordem da escrita da esquerda para a direita: a navegação, que ficava à direita, passa à esquerda, e o `side` vale como o lado físico. A barra da página do `AppShell` passa a dar o respiro maior no início do texto, e não sempre à esquerda. O que o produto precisa fazer, só se usa `dir="rtl"`: no `Drawer` e no `SidePanel` que devem abrir do lado de antes, trocar `side="left"` por `side="right"` e vice-versa, e passar `side="right"` ao `AppShell` para manter a navegação à direita.
- `Card`: o `Card.Body` logo depois do `Card.Header` perde o respiro de cima, e o título e o corpo ficam a 24px um do outro, e não a 48px (24px do cabeçalho e 24px do corpo); no `size="sm"`, a 16px, e não a 32px. O `Card.Header` com `description` ou `trailing` tem o mesmo espaço. O corpo sem cabeçalho antes dele, o `Card.Body flush`, o `Card.Footer` e o `CardMetric` não mudam. Cada cartão com cabeçalho e corpo fica 24px mais baixo (16px no `sm`). O que o produto precisa fazer: conferir as telas e os testes de imagem que dependem da altura do cartão, e, onde o corpo precisava do respiro de cima, dar o espaço ao primeiro elemento do corpo.
- `Pagination`: passa a medir a largura que o pai concede e a manter os passos numa linha só, sem rolagem lateral. Onde não cabem os números, tira primeiro as páginas vizinhas da atual, como se o `siblings` fosse menor, e, se ainda não couber, vira o modo compacto: anterior, o texto `3 de 12` e próxima, com `aria-current="page"` no texto, e sem os passos para a primeira e a última página só se nem assim couber; sem largura nem para o texto, ficam só as setas, anterior e próxima, e o `3 de 12` fica só para o leitor de tela. O intervalo e o seletor de itens por página descem de linha quando não cabem ao lado. A medida vem de uma cópia invisível das formas, e não do próprio `nav`: ele encolhe no pai flex e dentro de um pai que se ajusta ao conteúdo, e volta a crescer quando o pai alarga. Antes, sem largura para tudo numa linha, os números quebravam em linhas entre os botões de anterior e próxima. Onde a navegação já cabia, nada muda. `compact` força o modo compacto, e `formatCompact(page, pageCount)` troca o texto; com `totalItems`, só o intervalo é anunciado e o `3 de 12` fica visível, fora da região viva, e sem `totalItems` o `3 de 12` é anunciado, também quando restam só as setas. O `nav` passa a conter uma `div` com a linha e uma cópia invisível, aria-hidden e inerte, e a classe do consumidor vai ao `nav`. O `Card.Footer` sem `start` não muda, e a paginação ao lado de um texto à esquerda deve usar o `start` para o texto, porque é o `start` que faz o rodapé quebrar a linha. O que o produto precisa fazer: passar o conteúdo à esquerda do rodapé de uma `Pagination` no `start` do `Card.Footer`; em largura estreita, os testes e2e e de imagem que procuram os botões "Página N" ou a medida antiga precisam mudar, porque a forma reduzida troca os números pelo `3 de 12`, e a mais estreita, pelas setas; quem estiliza o `nav` como contêiner flex deve estilizar a linha interna, e quem usa `compact` ou `formatCompact` deve conferir o texto anunciado.
- Gráficos: saem os nomes antigos que a 0.6.0 marcou como obsoletos e prometeu manter até a 0.7.0, 63 propriedades em 15 gráficos. Quem ainda passa um deles perde o aviso ou o efeito, e o TypeScript recusa a propriedade. O que o produto precisa fazer, trocando pelo nome novo, com o mesmo argumento, salvo onde indicado:
  - `hiddenSeries` (`ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`, `ChartScatter`, `ChartTimeline` e `ChartMap`), `hiddenSlices` (`ChartPie` e `ChartDonut`), `hiddenTracks` (`ChartRadial`) e `hiddenGroups` (`ChartTreemap` e `ChartSunburst`) → `hidden`.
  - `defaultHiddenSeries`, `defaultHiddenSlices`, `defaultHiddenTracks` e `defaultHiddenGroups`, nos mesmos gráficos → `defaultHidden`.
  - `onHiddenSeriesChange`, `onHiddenSlicesChange`, `onHiddenTracksChange` e `onHiddenGroupsChange`, nos mesmos gráficos → `onHiddenChange`.
  - `onHoverCategory(index)` (`ChartBar`, `ChartLine`, `ChartArea` e `ChartCombo`) → `onHover({ category, index })`; quem usava o índice lê `.index`.
  - `onHoverStep(index)` (`ChartWaterfall`) → `onHover({ index, step })`.
  - `onHoverSlice` (`ChartPie` e `ChartDonut`), `onHoverNode` (`ChartTreemap` e `ChartSunburst`) e `onHoverCell` (`ChartHeatmap`) → `onHover`, com os mesmos argumentos.
  - `onHoverRegion(id)` (`ChartMap`) → `onHover(mark)`; quem só quer o id lê `mark.id`.
  - `onBarClick` (`ChartBar`), `onPointClick` (`ChartLine`, `ChartArea` e `ChartScatter`), `onSliceClick` (`ChartPie` e `ChartDonut`), `onTrackClick` (`ChartRadial`), `onNodeClick` (`ChartTreemap` e `ChartSunburst`) e `onCellClick` (`ChartHeatmap`) → `onMarkClick`, com o mesmo argumento.
  - `onStepClick(step, index)` (`ChartWaterfall`) → `onMarkClick({ index, step })`.
  - `onFlowClick(flow)` e `onNodeClick({ label, value })` (`ChartSankey`) → `onMarkClick(mark)`, ramificando por `mark.kind` (`'flow'` ou `'node'`). O `clickableMarks` passa a valer só para o `onMarkClick`, e as ligações e os nós só viram botões com ele.
  - `onRegionClick(region)` e `onMarkerClick(marker)` (`ChartMap`) → `onMarkClick(mark)`, com `mark.kind` `'region'` ou `'marker'`.
  - `onSegmentClick(segment, row)` (`ChartTimeline`) → `onMarkClick({ segment, row })`.

### Adicionado

- `ChartsProvider`: define o padrão do botão "Ver como tabela" de todos os gráficos da árvore, com a prop `showTableToggle`, e não mais gráfico a gráfico; o provider mais próximo vale, e o `showTableToggle` de cada gráfico, `true` ou `false`, vale mais que ele. Sem provider, o botão segue ligado. O `CardMetric.Chart` continua sem o botão em qualquer caso. Exportado pelo pacote.
- `useColorScheme`: hook público que dá e troca o esquema de cor da aplicação, `'light'`, `'dark'` ou `'system'`. Devolve `colorScheme` (a escolha), `resolvedColorScheme` (`'light'` ou `'dark'`, o que vale na tela, que em `'system'` acompanha o `prefers-color-scheme` mesmo quando o sistema muda) e `setColorScheme`. Guarda a escolha no `localStorage`, na chave `storageKey` (`'pl-color-scheme'` por padrão), sem quebrar quando o armazenamento não está disponível, e a sincroniza entre as abas pelo evento `storage`. Aplica `data-theme` no `<html>`: o valor escolhido em `'light'` e `'dark'`, e nenhum atributo em `'system'`. `defaultColorScheme` define a escolha de quem nunca escolheu. É seguro no servidor, onde a escolha é o padrão e o esquema resolvido é o claro. O catálogo traz o uso e o script curto, inline no `<head>`, que evita o piscar na carga.
- Tokens: `--pl-color-primary-tint` e `--pl-color-primary-tint-hover`, os fundos leves do item ativo e do hover, e `--pl-sh-up`, a sombra em degradê que sobe de uma superfície ancorada na base.
- `Sidebar`: as medidas viram variáveis CSS, redefinidas no `:root`, no padrão do `--sidebar-panel-width`: `--sidebar-rail-width` (56px), `--sidebar-row` (34px, a altura da linha do trilho, do submenu, do subnível e do título de grupo, com intervalo de 2px), `--sidebar-icon-size` (18px), `--sidebar-rail-icon-size` (20px), `--sidebar-brand-size` (36px, o quadrado da marca e o cabeçalho do submenu), `--sidebar-avatar-size` (40px, o avatar da conta) e `--sidebar-drawer-width` (a gaveta do celular, que se ajusta ao conteúdo por padrão). No toque, os padrões de `--sidebar-row` e do cabeçalho sobem para 42 e 44 px; um valor definido pelo produto vale em qualquer ponteiro. O alinhamento da marca e da grade se mantém com outros valores.
- `Sidebar.Panel`: a propriedade `width` define a largura do submenu aberto, em pixels (`width={280}`) ou em medida CSS (`width="18rem"`), com 256 px por padrão. Na gaveta do celular, a largura vale e fica limitada à largura da tela. O trilho segue com 56 px.
- `Sidebar`: o `SidebarProvider`, e o `AppShell` com as mesmas propriedades, passa a aceitar a personalização da navegação, com os padrões de antes. `labels` troca os nomes acessíveis dos botões de abrir e fechar o menu e de abrir e recolher o submenu (`openMenu`, `closeMenu`, `openSubmenu` e `collapseSubmenu`) e também o nome da gaveta (`menu`, "Menu"), o da navegação do trilho (`modules`, "Módulos") e o da conta (`account`, "Conta"), e só os textos passados mudam; a propriedade de cada peça, `menuLabel` da `Sidebar` e `label` do `Sidebar.Rail` e do `Sidebar.Account`, continua valendo e ganha do `labels`. A gaveta do celular e a conta ganham estado controlável, como o submenu: `menuOpen`, `defaultMenuOpen` e `onMenuOpenChange`, e `accountOpen`, `defaultAccountOpen` e `onAccountOpenChange`. `narrowBelow` define a largura abaixo da qual a navegação vira gaveta (900 px por padrão), e a barra da página do `AppShell` acompanha. `side`, `'left'` ou `'right'`, põe o trilho e o submenu do outro lado da página, com a gaveta abrindo pelo mesmo lado e as dicas, a barra do item atual e a entrada do terceiro nível em pilha espelhadas; o recuo e a guia do subnível seguem no início do texto. O `side` é o lado físico da página, também com a escrita da direita para a esquerda (`dir="rtl"`): nela, o recuo, a guia, o chevron, o ícone de link externo e a seta de voltar da pilha acompanham o sentido do texto e espelham, e a barra do item atual fica junto do trilho. `useSidebar()` também devolve `accountOpen` e `setAccountOpen`: abrir a conta pelo código abre o submenu, ou a gaveta na largura estreita, e leva o foco à primeira opção, como o clique no bloco, menos quando o foco está num campo editável. `icons` troca os ícones de abrir, recolher, fechar, voltar, link externo e seta da conta. `tooltipDelay` define a espera das dicas do trilho e da marca (150 ms por padrão). `shortcut`, desligado por padrão, liga um atalho como `"mod+b"` (Ctrl+B ou Cmd+B), que alterna o submenu ou, em largura estreita, a gaveta, e é ignorado quando o foco está num campo editável.
- `AnnotatedSection`: seção com título e explicação num trilho à esquerda e o conteúdo à direita, para telas de configuração e formulários por assunto. O título nomeia a seção e sai em `h2` (`headingLevel` para outro nível); `description` e `action` ficam abaixo dele. Seções vizinhas se separam por uma linha.
- `Columns`: conteúdo principal com uma coluna ao lado. O `Columns.Aside` é a coluna de complemento, em um terço da largura. O `Columns.Index` é o índice "Nesta página": marca a seção à vista enquanto a página rola, e escolher um link rola até a seção e leva o foco para ela, sem alterar o endereço.
- As duas medem a própria largura: abaixo de 900px passam a uma coluna, o `Columns.Aside` desce para baixo do conteúdo e o `Columns.Index` some.
- `Sidebar`: a navegação da aplicação, que sai do `AppShell` com todas as formas que ele já tinha. São o trilho de módulos (`Sidebar.Rail`, `Sidebar.RailItem` e `Sidebar.RailAccount`), o submenu (`Sidebar.Panel`) com grupos (`Sidebar.Group`) e itens com ícone, contagem, link externo e terceiro nível no lugar ou em pilha (`Sidebar.Item`), a conta (`Sidebar.Account`), o recolher e a gaveta no celular. Funciona dentro do `AppShell` ou de um `SidebarProvider`, que guarda o estado; `useSidebar()` lê e muda esse estado, e `Sidebar.Trigger` é o botão de abrir, para quem monta a própria moldura.
- `Sidebar.Brand`: a marca do produto no alto do trilho e do submenu, posta no `brand` de `Sidebar.Rail` e de `Sidebar.Panel`. No trilho, mostra só o símbolo (`logo`), num quadrado na cor principal ou puro (`logoFrame={false}`), nomeado por `name`; no submenu, o nome e a `description`, em uma linha cada. Com `wordmark`, o submenu mostra o logotipo no lugar do texto, com uma versão para cada tema (`light` e `dark`), e o nome segue para o leitor de tela. Com `href` (ou `as` e `linkProps`), a marca é um link para o início da aplicação nos dois lugares.
- `LinkList`: lista de links em que cada item leva a uma página, com ícone, título, descrição e complemento ao fim, em linhas (`layout="list"`, com a seta) ou em grade (`layout="grid"`). `tone="danger"` marca o item que pede atenção.
- `ActivityFeed`: registro do que aconteceu, do mais recente ao mais antigo. Cada `ActivityFeed.Item` traz o acontecimento, o momento (`time`, com `dateTime` legível por máquina) e, quando houver, um comentário citado (`comment`). Diferente da `Timeline`, não tem estado atual.
- `NumberedList`: sequência numerada de passos, com título e descrição, em lista (`layout="list"`) ou em ladrilhos (`layout="grid"`). Diferente de `Steps`, não tem etapa atual nem navegação.
- `Stack`: pilha flex que espaça os filhos num eixo, na vertical por padrão ou na horizontal (`direction`), com `gap` de 1 a 7 nos espaçamentos dos tokens, `align`, `justify` e `wrap`. `as` troca o elemento da raiz.
- `Grid`: grade de colunas iguais que se ajusta à própria largura, e não à da janela: entram quantas colunas couberem, cada uma com ao menos `minColumnWidth` (240px por padrão), e `columns` limita o máximo. O `Grid.Item` com `span` ocupa várias colunas e, quando a grade tem menos que isso, ocupa a linha inteira. Quando o número de colunas não é múltiplo do `span`, sobra espaço vazio na linha; para larguras diferentes, uma `Grid` para cada grupo.
- `Container`: coluna de conteúdo centrada, com largura máxima (`maxWidth`) e o respiro lateral dos tokens. Com o mesmo `maxWidth` do `PageHeader`, os dois alinham na mesma borda; o respiro vertical fica com quem o usa.
- `Text`: texto com papel tipográfico (`variant`: corpo, rótulo, legenda, microtexto, título e código) e tom (`tone`: padrão, secundário, terciário e perigo). `truncate` corta o excesso com reticências, `numeric` usa algarismos tabulares e `as` troca o elemento, que por padrão é `span`.
- `Table.Toolbar`: barra acima da tabela, com a busca e as ações dela. Vem como irmã antes da `Table` ou como filha dela; como filha, a `Table` a desenha antes do `<table>`, no mesmo contêiner, e o HTML segue válido. Nos dois casos, ela fica parada quando a tabela rola de lado. É um grupo rotulado (`label`), e não `role="toolbar"`, que pediria navegação por setas e impediria o campo de busca. O primeiro filho cresce até 360px, os demais ficam ao lado, os itens se alinham pela base, tudo quebra de linha, e o respiro lateral alinha com a primeira coluna da tabela.
- `SaveStatus`: texto curto da situação do salvamento, na família de formulários. O `status` (`idle`, `dirty`, `saving`, `saved` ou `error`) escolhe o indicador: o `Spinner` em `saving`, o sinal de pronto em `saved` e o de erro em `error`, e o produto escreve o texto. Fica numa região `role="status"` sempre montada, para a mudança ser lida; na situação do `AppShell.PageFooter`, que já é essa região, não cria outra.
- `Card.Footer`: a propriedade `start` leva conteúdo à esquerda do rodapé, como uma ação secundária ou a `SaveStatus`, e os filhos ficam juntos à direita, e podem faltar. Com ela, o rodapé quebra a linha quando o `start` e os filhos não cabem juntos, e o bloco dos filhos encolhe até a largura da linha, sempre à direita. Sem ela, o rodapé não muda: os filhos continuam diretos, nas pontas, sem quebra. É o caminho para o texto à esquerda ao lado de uma `Pagination`.
- `VisuallyHidden`: componente de acessibilidade. Texto que só o leitor de tela lê, para dar nome ao que a tela mostra só por ícone, cor ou posição, como uma coluna de ações sem título. Sai da vista e continua na árvore de acessibilidade.
- `DescriptionList`: pares de termo e descrição, em `layout="stacked"` (o termo em cima) ou `layout="inline"` (o termo à esquerda e a descrição à direita, com algarismos tabulares). `emphasis` no `DescriptionList.Item` destaca a linha de total, com separador acima e peso de rótulo.
- `AvatarItem`: avatar ao lado de um título e de uma descrição opcional, numa linha que não estoura a largura: o texto longo vira reticências e a linha mantém a altura do avatar.
- `CardMetric`: vários indicadores num cartão, um `CardMetric.Body` por indicador, com o `label` do `Value` nomeando cada um. Os corpos seguidos se separam por uma linha e se empilham a partir do topo; o cartão de um indicador só não muda.
- `AppShell.PageFooter`: rodapé fixo da página, sempre à vista, fora da área que rola, com a situação à esquerda (`status`, anunciada ao leitor de tela, como a do rascunho salvo sozinho) e as ações à direita. A `SaveBar` continua sendo o aviso de alteração por salvar.
- `DatePicker`, `TimePicker` e `DateTimePicker`: teclas de atalho. `H` dá a data, a hora ou os dois de agora, e `+` e `-` mudam um dia, uma hora ou um minuto, conforme o campo e a posição do cursor, com a virada de relógio passando para a data. O valor novo é anunciado ao leitor de tela, como "22 de novembro de 2026", "14:37" ou "22 de novembro de 2026, 14:37". Os campos aceitam só números e os separadores.
- `DatePicker`, `TimePicker` e `DateTimePicker`: o que foi digitado pela metade se completa pelos dígitos ao sair do campo ou com Enter, como `215` em 21/05 do ano atual e `830` em 08:30.
- `DatePicker`, `TimePicker` e `DateTimePicker`: o valor inválido, ou fora de `min` e `max`, fica no campo, com mensagem no lugar do erro e `aria-invalid`, sem mudar o valor. O `error` do produto prevalece sobre a mensagem.
- `DatePicker`, `TimePicker` e `DateTimePicker`: a propriedade `onInvalidText(text, reason)` avisa o produto do texto recusado ao confirmar ou sair do campo, com `reason` igual a `'invalid'` ou `'outOfRange'`. O dia barrado por `isDateUnavailable` conta como `'outOfRange'`. O `onInvalid` nativo continua indo ao campo de texto.
- `DatePickerRange`: com o painel fechado, `H` marca hoje como início e fim, e as setas deslocam o intervalo inteiro, um dia com `←` e `→` e sete dias com `↑` e `↓`. O intervalo novo é anunciado ao leitor de tela como o gatilho o mostra. Além de Enter e Espaço, o painel abre com Alt+`↓`.
- `DataGrid`: as colunas `type: 'time'` (hora, `"HH:mm"`) e `type: 'datetime'` (data e hora, `"AAAA-MM-DDTHH:mm"`). A célula mostra o valor como o campo, a coluna ordena pela hora, ou pela data e hora, e o filtro oferece "Às" na hora e "Em" na data e hora, "Antes de", "Depois de", "Entre", "Vazio" e "Preenchido", com o `TimePicker` ou o `DateTimePicker` no lugar da caixa de texto.
- Showcase: família Predefinições, com a página de cada componente, e páginas da `Sidebar`, com todas as formas de navegação, da `LinkList`, do `ActivityFeed` e da `SaveStatus`; a do `AppShell` passa a mostrar a moldura e o rodapé. As composições passam a usar `AnnotatedSection`, `Columns`, `Sidebar`, `LinkList`, `ActivityFeed` e o rodapé fixo, que leva o rascunho do Novo cliente; o Novo pedido continua com a `SaveBar`. A Tela inicial reúne três indicadores num `CardMetric`, e o vazio de Contas explica os passos com a `NumberedList`, no mesmo cartão. As composições passam a usar também `Stack`, `Grid`, `Container`, `Text`, `VisuallyHidden`, `DescriptionList` e `AvatarItem`, no lugar do leiaute e do texto que montavam à mão, e ainda `Table.Toolbar`, `SaveStatus` e o `start` do `Card.Footer`, no lugar da barra de busca, do texto de salvamento e do espaçador de rodapé que faziam em CSS próprio. O `SkipLink` passa da família Navegação para a nova Acessibilidade, ao lado do `VisuallyHidden`.
- Showcase: a seção Patterns, com um índice e uma página por pattern, a forma recomendada de montar um aspecto comum da interface com os componentes que já existem (`COMPONENTS.md` §16). Cada página traz o problema e quando usar, os componentes e o papel de cada um, um exemplo que funciona com o código para copiar, as decisões de acessibilidade e de comportamento e as variações e o que evitar. São doze: folha de página, painel de filtros, barra da tabela, visões salvas, salvar por cartão, bloco de ajustes, coluna de ação de linha, totais no rodapé, assistente, vazio da primeira vez, controle do usuário e menu de ações do cabeçalho. Os patterns não são componentes e não fazem parte do pacote.
- `Button` e `ButtonIcon`: com `href`, ou com `as` e `linkProps` para o componente de link da aplicação, viram link de verdade, com as mesmas variantes, tamanhos, ícones e estados. Abrem em outra aba, têm o endereço copiável e o leitor de tela anuncia "link". `disabled` tira o destino e a tabulação e o marca com `aria-disabled`; `loading` mantém o destino, marca `aria-busy` e não navega. Sem essas propriedades, nada muda, e a `ref` continua aceitando o elemento do botão.
- `RadioGroup`: a propriedade `orientation` (`'vertical'` ou `'horizontal'`, padrão `'vertical'`), a mesma do `CheckboxGroup`. Na horizontal, as opções ficam lado a lado e quebram de linha quando não couberem.
- `InputNumber` e `InputText`: a propriedade `unit` mostra uma unidade ou um sufixo, como `%` ou `kg`, ao fim do campo. Ela não entra no valor, e o leitor de tela a ouve como descrição do campo.
- `FieldRow`: a função do filho recebe também `labelId`, o id do rótulo da linha, para os grupos que o `<label for>` não nomeia, como o `SegmentedControl`, o `RadioGroup` e o `CheckboxGroup`: vai ao `aria-labelledby` do grupo. O rótulo só ganha id quando a função lê o `labelId`, como só aponta para o `id` quando a função o lê; `id` e `describedBy` não mudam.
- `SegmentedControl`, `RadioGroup` e `CheckboxGroup`: o `label` passa a ser opcional quando o grupo já é nomeado por `aria-labelledby` ou `aria-label`, como no `RadioGroup` do React Aria; sem `label`, o `RadioGroup` e o `CheckboxGroup` não desenham a legenda, e o nome da linha do `FieldRow` aparece uma vez só. Sem `label`, `aria-labelledby` nem `aria-label`, o grupo avisa no console, só em desenvolvimento. Com `label`, nada muda.
- Pacote: o npm passa a levar também a documentação de quem usa o design system, em `docs/`: o `COMPONENTS-CATALOG.md`, o `TOKENS.md`, o `TOKENS-REFERENCE-COLORS.md`, o `TOKENS-REFERENCE-TYPOGRAPHY.md` e o `CONTRIBUTING.md`, ao lado do `CHANGELOG.md`, que já ia. O `ARCHITECTURE.md` e o `COMPONENTS.md`, que são de quem mantém, ficam no repositório. O `check:pacote` confere a lista.

### Alterado

- Campos de texto (`InputText`, `InputNumber`, `InputCurrency`, `InputPassword`, `Textarea`, `ComboBox`, `DatePicker`, `DatePickerRange`, `TimePicker`, `DateTimePicker`, a busca da `List` e a edição na célula do `DataGrid`): quando o ponteiro principal é o dedo, a fonte passa a 16 px em todos os tamanhos, o que evita o zoom que o iOS faz ao focar um campo menor. No computador, nada muda. Novo token `--pl-control-font-size-touch`.
- `Checkbox`, `RadioGroup`, `CheckboxGroup`, `Switch` e `ColorPicker`: quando o ponteiro principal é o dedo, a área de toque passa a ter pelo menos 44 px, sem mudar o desenho do controle. O rótulo ganha respiro vertical, os itens de um grupo ficam sem espaço entre as linhas, as opções lado a lado mantêm o espaço entre si e as amostras de cor se afastam, para que as áreas não se sobreponham.
- `AppShell`: a navegação passa à `Sidebar`, e o `AppShell` fica com a moldura e monta por dentro o `SidebarProvider`, que guarda o estado; dentro de um `SidebarProvider` já montado, usa o estado dele. Os nomes antigos continuam aceitos, marcados como obsoletos, até a 0.8.0. Troque `AppShell.Navigation` por `Sidebar`, `AppShell.PanelGroup` por `Sidebar.Group`, `AppShell.PanelItem` por `Sidebar.Item`, e `AppShell.Rail`, `RailItem`, `RailAccount`, `Panel` e `Account` pelas partes de mesmo nome da `Sidebar`. Os tipos trocam o prefixo `AppShell` por `Sidebar`, com `AppShellNavigationProps` virando `SidebarProps`, `AppShellPanelGroupProps` virando `SidebarGroupProps` e `AppShellPanelItemProps` virando `SidebarItemProps`.
- `Sidebar`: o item ativo do submenu ganha um fundo leve na cor principal (8% no tema claro e 12% no escuro) e uma barra de 3 px solta do fundo, no tom forte da cor principal, o mesmo do anel de foco e do ícone ativo, com pelo menos 3:1 sobre o fundo da página em todos os temas e paletas, sem borda nem sombra; o texto e o ícone seguem nos tons escuros da cor principal. O subnível ativo e o pai recolhido com um filho ativo mantêm o tom do texto e do ícone, e só o ativo leva fundo e barra. O hover do trilho e do submenu passa a um fundo mais leve (4% no claro e 6% no escuro), com o texto na cor normal, e o item ativo do trilho usa o mesmo fundo leve do submenu, sem barra. A conta na altura das opções destaca o cartão com uma sombra em degradê que sobe dele, sem véu sobre a lista.
- Showcase: as composições seguem o catálogo em mais pontos. A paginação recebe o total de itens, a navegação usa `Button` com `href`, os filtros ativos voltam como `Tag` removível, as ações repetidas de uma tabela têm nome único por linha, a situação de cada registro tem um selo só, e o índice das composições é uma `LinkList`. O modo de janela inteira passa a ser um diálogo modal, com o fundo inerte e o foco levado para dentro e devolvido ao sair.

### Corrigido

- `Dialog`, `Drawer`, `SidePanel` e `Table`: o corpo ou o envoltório que rola passa a receber foco do teclado, como região nomeada ("Conteúdo de" seguido do título, ou "Tabela:" seguido do rótulo), enquanto transborda e não tem nada focável dentro, para quem usa só o teclado alcançar o que está fora da vista e rolar com as setas. Conteúdo que cabe, ou que já tem algo focável dentro, não ganha `tabindex`. O foco inicial do `Dialog` e do `Drawer` continua no botão de fechar.
- `Card.Header`: com o título em mais de uma linha, o `badge` fica logo depois da última palavra, e não na ponta direita do cabeçalho. Sem espaço nessa linha, ele desce para a seguinte, rente ao título. Com o título numa linha só, a posição do selo não muda. Em `size="sm"`, em que o título para na terceira linha, o selo continua ao lado dele.
- Documentação: o catálogo traz a receita mínima da moldura, com a `Sidebar`, a página por rota e o lugar do `SidePanel`; descreve os patterns, com o que cada um resolve, os componentes que monta e a regra principal; e completa o contrato do link com `Button`, `ButtonIcon`, `LinkList` e os itens da `Sidebar`. O `useSidebar` aparece entre os hooks públicos.
- `Toast`: ao acionar uma ação de um aviso ou fechá-lo pelo teclado, o foco volta ao elemento que o tinha antes de entrar na região de avisos, como no Radix Toast, quando não há outro aviso para receber o foco e o elemento ainda está na página e habilitado. Antes, o foco ia para o contêiner de avisos, que ficava vazio quando o último aviso saía. Com outro aviso na região, o foco segue para ele, como antes; sem elemento de origem válido, o foco não é prendido na região vazia.
- `SaveBar`: ao fechar a barra com o foco dentro dela, pelo Salvar ou pelo Descartar, o foco volta ao elemento que o tinha antes de entrar na barra, normalmente o último campo editado, se ele ainda estiver na página e habilitado; senão, vai à área de rolagem em que a barra está. Antes, o foco caía no `body`. Com o foco fora da barra, nada muda.
- `Button` e `ButtonIcon`: o hover e o estado pressionado da variante de perigo usam tokens, no mesmo padrão do primário, que usa `--pl-color-primary-hover` e `--pl-color-primary-active`, e não mais um escurecimento por `filter`. Os tokens são novos: `--pl-color-danger-hover`, `#9E181D` no tema claro e `#AD3327` no escuro, com 8,07:1 e 6,40:1 do texto branco sobre ele, e `--pl-color-danger-active`, `#8E1519` no claro e `#A12F23` no escuro, com 9,25:1 e 7,13:1. Os dois entram no laudo de contraste (`npm run check:contraste`). O tom de cada tema fica próximo do que o filtro produzia, e o produto pode redefinir os tokens.
- `SaveBar`: dentro de um `Drawer`, no topo ou no pé, o recorte da janela (`env(safe-area-inset-*)`) deixa de ser somado duas vezes. O `Drawer` já o soma no próprio padding, e a barra o somava de novo pelos tokens `--pl-safe-top` e `--pl-safe-bottom`, ficando afastada da borda do corpo pelo recorte além do respiro. Agora o `Drawer` zera `--pl-safe-*` para o que está dentro dele, como o `AppShell` já fazia. Medido com o recorte emulado em 40px no alto e 30px no pé: a barra no topo ficava a 64px da borda do corpo e passa a 24px, e a do pé, a 54px, passa a 24px.
- `DataGrid`: sob `pointer: coarse`, a borda de redimensionar a coluna passa a ter 24px de largura de área de pegar, centrada na divisa e acima da coluna vizinha, e não 8px, como o MUI X e o AG Grid. O desenho, a linha de 2px, fica onde estava. Para a área não cobrir os botões de menu e de filtro do título, eles ficam a 16px da divisa, e não a 8px, também só no toque. O arrasto com o dedo, por pointer events com `touch-action: none` e captura do ponteiro, e o duplo toque que ajusta a coluna ao conteúdo já funcionavam e ficam como estavam. No mouse nada muda.
- `Sidebar`: os ícones padrão de abrir e de recolher o submenu, e de abrir a gaveta, passam a desenhar o painel do lado físico da `Sidebar`, como o `PanelLeft` e o `PanelRight` do lucide: com `side="left"`, o padrão, o painel fica à esquerda, e com `side="right"`, à direita, também com `dir="rtl"`. Antes, o painel era sempre desenhado à direita, mesmo com a `Sidebar` à esquerda. O `IconSidebar` público não muda de desenho; o lado esquerdo é o `IconLayoutSidebarInset`, da suíte de ícones. Quem passa os próprios `icons` não é afetado, e os testes de imagem que mostram o botão do submenu à esquerda devem atualizar a referência.
- `AppShell`, `Sidebar` e `ChartMap`: no CommonJS, importar um deles deixa de carregar a suíte inteira de ícones, de 1,1 MB, só pelos ícones de recolher a barra lateral e de zoom do mapa. Eles passam a usar o próprio desenho, idêntico ao da suíte, e o `require` do `AppShell` ou do `ChartMap` carrega só o que o componente usa. O desenho e a API não mudam.
- `Dialog`: o respiro de 16 px em volta do cartão passa a ser o maior entre ele e a safe area (`env(safe-area-inset-*)`), dentro ou fora do `AppShell`. Só tem efeito com `viewport-fit=cover` na meta `viewport` do produto; sem isso, nada muda.
- `Button` e `ButtonIcon`: como link, segurar Enter deixa de repetir a navegação, e o Espaço, que não aciona link, segue com o navegador.
- Showcase: o playground da `Sidebar` ganha "Tablet" e "Celular" em "Largura da prévia", com a prévia numa janela própria dessa largura, de até 768 e 390 px, e a gaveta do celular entra de fato.

### Removido

- Gráficos: os nomes antigos de ocultar séries, de passar o ponteiro e de clicar na marca, marcados como obsoletos desde a 0.6.0. Os nomes novos, `hidden`, `defaultHidden`, `onHiddenChange`, `onHover` e `onMarkClick`, seguem como estavam. A lista, uma a uma, está em Incompatível.

## [0.6.4] — 2026-11-13

### Adicionado

- Tokens `--pl-safe-top`, `--pl-safe-right`, `--pl-safe-bottom` e `--pl-safe-left`, em `src/tokens/semantic/shell.css`, que guardam o recorte da janela (`env(safe-area-inset-*, 0px)`). O `AppShell` os zera para o que está dentro dele, porque a moldura já soma o recorte ao próprio respiro.
- `package.json`: o campo `browserslist` declara o piso de navegador do pacote (Chrome, Edge e Chrome Android 123, Firefox 120, Safari e iOS Safari 17.5), para que as ferramentas do produto o leiam sem consulta manual. Ele só informa as ferramentas do produto; o build do pacote não o usa, e a saída é a mesma.
- `SaveBar`: a propriedade `placement` (`'top'` ou `'bottom'`, padrão `'top'`) escolhe se a barra se prende ao topo ou ao pé da área de rolagem. No pé, a borda passa para cima e a barra deve ser montada depois do conteúdo.

### Alterado

- Hover: o realce de passar o ponteiro vale só onde há ponteiro que paira (`@media (hover: hover)`), em todos os componentes, como no Tailwind CSS 4. No toque, ele deixa de ficar preso depois do dedo sair. O que só aparecia no hover, como as ações do título de coluna do `DataGrid`, o eixo `onHover` do `ChartTimeline` e os rótulos `onHover` do `ChartGauge`, fica sempre visível onde não há hover.
- Pressão: `Button`, `ButtonIcon`, `ButtonTile`, os itens de `Menu`, `List`, `Tabs`, `Pagination` e `SegmentedControl`, o item do `AppShell`, o `CardMetric` clicável e as linhas clicáveis do `DataGrid` e do `SortableList` ganham o estado pressionado (`:active`), um passo mais forte que o hover, em qualquer ponteiro. O texto sobre o fundo pressionado mantém 4,5:1, e o laudo de contraste passa a medi-lo.
- `Button` e `ButtonIcon`: na variante `ghost`, o hover só tinge o fundo, sem a sombra, que no tema escuro aparecia como um halo cinza. As demais variantes não mudam.
- Showcase: toda demonstração das páginas de componente mostra o código que a reproduz, atrás de "Ver código". Valem as variantes, os modos e estados e os quadros de Faça e Evite, além dos exemplos de uso, que já mostravam.

### Corrigido

- `SortableList` e `AppShell`: o texto de apoio sobre o fundo da seleção passa do tom terciário ao secundário e chega a 4,5:1. Vale para o resumo da linha selecionada do `SortableList` e para a descrição da conta no gatilho do `AppShell`, no hover e com o menu aberto. Antes, ficava entre 4,13 e 4,49:1 em cinco dos seis temas.
- `Dialog` e filtro do `DataGrid`: a altura máxima passa a acompanhar a janela visível do celular (`dvh`), com a barra do navegador e o teclado virtual. Antes, usava `vh`, e o rodapé do diálogo podia ficar atrás da barra.
- `AppShell`, `SaveBar`, `Toast` e `Drawer`: o que encosta na borda da janela respeita a safe area (`env(safe-area-inset-*)`), somada ao respiro de antes, para não ficar sob o entalhe nem a barra de gestos. Só tem efeito com `viewport-fit=cover` na meta `viewport` do produto; sem isso, nada muda.
- `SidePanel`: na janela abaixo de 900 px, onde vira gaveta, `id`, `className`, `data-*`, `aria-*` e as demais propriedades chegam ao painel, como na janela larga. Antes, só chegavam o título, o rodapé, o lado e o tamanho, e o `data-*` do produto sumia.
- `Dialog` e `Drawer`: o `aria-describedby` dado pelo produto chega ao diálogo; antes, era descartado. Com a propriedade `description`, os dois se somam: o id da descrição primeiro, depois o do produto, separados por espaço.
- Documentação: o catálogo orienta ligar `loading` de forma síncrona no próprio handler da ação assíncrona do `Button`, e `saving` na `SaveBar`, explica que descartar respostas fora de ordem e a idempotência no servidor ficam com o produto, e completa o contrato do `onBeforeClose` com a resposta antiga e a consulta que falha.
- `DataGrid`, construtor de filtros: o clique duplo na lixeira de uma condição ou de um grupo deixa de remover também o item de baixo.
- `Dialog` e `Drawer` com `onBeforeClose` assíncrono: a resposta de uma consulta antiga deixa de fechar o diálogo que o produto já fechou e reabriu, e o Esc do diálogo reaberto volta a consultar. Se a consulta falhar, o diálogo continua aberto e o erro vai para o console, sem virar rejeição sem tratamento.
- Depois de remover uma `Tag` ou um arquivo do `FileUpload`, ou de acionar uma ação de um aviso do `Toast`, o foco passa para o próximo botão de remover do mesmo grupo; sem próximo, para o anterior; sem nenhum, para o contêiner da etiqueta ou para o campo de arquivo. Antes, o foco caía no fim da página e quem usa o teclado perdia o lugar.
- `DatePicker`, `DatePickerRange`, `DateTimePicker`, `TimePicker`, `Select` e `ComboBox`: o segundo clique de um clique duplo em "Aplicar" ou na opção que fecha o painel deixa de atravessar para a página atrás.
- `Dialog`, `Drawer`, `Menu` e `Popover`: o segundo clique de um clique duplo que fecha a camada deixa de atravessar para a página atrás, onde acionava outro botão ou linha. O clique duplo no botão que abre um `Dialog` ou um `Drawer` deixa de abri-lo e fechá-lo em seguida, e o clique duplo no gatilho do `Menu` deixa de fechá-lo logo depois de abrir.
- O clique duplo deixa de acionar duas vezes ações que fecham ou removem: o "Desfazer" e as outras ações do `Toast`, o X da `Tag`, a lixeira, o cancelar e o tentar de novo do `FileUpload` e os itens do `Menu`. Antes, ao sair o primeiro item, o seguinte subia para o mesmo lugar e o segundo clique o removia também, ou desfazia outro aviso.
- Segurar Enter ou Espaço deixa de repetir a ação em `Menu`, `Select`, `ComboBox`, `DatePicker`, `DatePickerRange`, `DateTimePicker`, `TimePicker`, `DataGrid`, nos gráficos, em `Tag`, `ButtonTile`, `Accordion`, `Pagination`, `Table`, `Toast` e nos botões de fechar. Antes, com a tecla segurada, o `Menu` rodava o item várias vezes e acabava acionando um item que a pessoa não escolheu, o `Select` abria, escolhia e fechava em ciclo, e a marca de um gráfico disparava `onMarkClick` a cada repetição.
- `Button` e `ButtonIcon`: segurar Enter ou Espaço no botão focado deixa de repetir o clique a cada repetição da tecla. Antes, uma ação como salvar ou excluir rodava várias vezes.
- `ComboBox` de seleção múltipla: o clique na moldura do campo, fora do texto, nas etiquetas dos escolhidos e no respiro, abre a lista, como o clique no texto. Antes, só dava foco.
- `CardMetric.Chart`: o botão "Ver como tabela" deixa de aparecer no gráfico do cartão. Antes, a partir de cerca de 300 px de largura, ele tomava parte do espaço e o desenho passava da borda do cartão. Agora o desenho cabe exatamente no espaço que o cartão concede, nas larguras de 200 a 400 px.
- `Table`: um texto só para leitor de tela no título de uma coluna, como "Ações", deixa de alargar a página inteira quando a tabela rola de lado, por exemplo no celular. Antes, ele se ancorava na página e criava uma rolagem horizontal do documento.
- `ComboBox`: o Escape com a lista aberta fecha só a lista; antes, dentro de um `SidePanel`, de um `Dialog` ou de um `Drawer`, fechava a camada junto, inclusive no `SidePanel` que vira gaveta na janela estreita. O próximo Escape fecha a camada. Com a lista fechada, o Escape segue adiante como antes.
- `SidePanel`: o foco volta a quem abriu também quando o painel fecha por uma ação de dentro dele, como "Aplicar filtros"; antes, ficava perdido. E o Escape que fecha o painel não fecha junto outra camada que também ouve a tecla.
- `Tooltip`: o Escape com o tooltip aberto fecha só o tooltip, também quando ele foi aberto só pelo ponteiro, com o foco em outro lugar, e quando está ancorado a um elemento fora dele; antes, dentro de um painel, de um `Dialog` ou de um `Drawer`, fechava a camada junto, inclusive o `SidePanel` que vira gaveta na janela estreita. O próximo Escape fecha a camada.
- Showcase: na página do `SidePanel`, em janela abaixo de 900 px, como a prévia em "Tablet" ou "Celular", o painel do playground, os exemplos "Filtros ao lado da página" e "À esquerda, estreito" e a demonstração de tamanhos começam fechados. Antes, abriam já como gaveta e tomavam o foco, e quem escolhia a largura da prévia pelas setas ia parar dentro dela. Em janela de computador, continuam começando abertos. Na demonstração de tamanhos, o botão "Filtros" passa a abrir e fechar o painel, que antes ficava sempre aberto.
- Documentação: os exemplos de tokens usam os nomes reais (`--pl-*`), conferidos no CSS, no lugar de nomes que não existiam.
- Documentação: o catálogo diz o que o `AppShell` pede para ocupar a janela: `html`, `body` e o elemento raiz da aplicação com `height: 100%`, e o `body` sem margem. Sem isso, a moldura cresce com o conteúdo, e a barra e o rodapé saem da vista ao rolar.
- Documentação: os exemplos de hooks citam os hooks reais do pacote. Fica claro que só o `useToast` é público e que os demais são internos.
- Documentação: o catálogo traz o contrato do link da aplicação (`as` e `linkProps`), o ícone como filho do `Button`, os valores do `hideBelow`, o uso do `FieldRow` e as props `hideTitle`, `formatRightValue` e `height` dos gráficos. O `README.md` lista os oito ícones de mesmo nome nas duas entradas. `ARCHITECTURE.md`, `COMPONENTS.md`, `CONTRIBUTING.md` e `TOKENS.md` dizem no topo para quem são.
- Showcase: nos playgrounds do `AppShell` e do `SidePanel`, "Tablet" e "Celular", em "Largura da prévia", mostram o componente numa janela própria dessa largura, de até 768 e 390 px, e o modo celular entra de fato: o `AppShell` vira barra com o menu em gaveta, e o `SidePanel` vira gaveta. Antes, só estreitavam a caixa e o componente seguia a janela inteira, então em "Celular" o `AppShell` mostrava trilho e submenu espremendo a página. Em "Livre", a prévia segue a janela do navegador, como antes.
- `FieldRow`: o rótulo da linha aponta para o campo quando a função dos filhos pega o `id`. Com um controle que se nomeia pelo próprio conteúdo, como um botão, que recebe só a explicação, o rótulo deixa de apontar para um campo que não existe, já no HTML do servidor. O campo que monta depois, como o que espera dados, continua ligado ao rótulo.
- `Pagination`: sem largura para todas as páginas numa linha, como no rodapé de um cartão estreito ao lado de uma contagem, os números quebram em linhas entre os botões de anterior e próxima, em vez de vazar do contêiner e ter as últimas páginas cortadas. Onde a navegação já cabia, nada muda.
- Showcase: nas composições de tela e na página do `AppShell`, a área de conteúdo do Showcase deixa de ser um `main`, porque a moldura demonstrada já traz o dela no `AppShell.Page`. Antes, um `main` ficava dentro do outro.
- `Button` e `ButtonIcon`: o anel de foco deixa de sumir quando o ponteiro passa sobre o botão com foco de teclado.
- `Button` e `ButtonIcon`: o ícone guarda a medida num espaço apertado, como a coluna de ações de uma tabela. Antes, encolhia até sumir, e o botão de ícone ficava sem ícone. Agora o botão mantém o tamanho e a tabela rola na horizontal.
- `reset.css`: o teto `max-width: 100%` vale só para imagem e vídeo, como no Tailwind. No `svg`, deixava um ícone encolher até sumir.
- `PageHeader`: o título com uma palavra longa sem espaço, como um código ou um e-mail, quebra dentro da própria caixa em vez de cobrir os selos. Na descrição e no contexto, a palavra longa também quebra, em vez de alargar o cabeçalho para fora da tela.
- `Card`: no cabeçalho, a descrição com uma palavra longa sem espaço, como um código, um e-mail ou um endereço, quebra dentro da própria caixa em vez de passar da borda do cartão ou cobrir a ação ao lado. No `size="sm"`, ela continua cortada na segunda linha. Descrições que já cabiam não mudam.
- Showcase: a coluna "Remover" de Novo pedido e da seção de configuração perde a largura fixa de 56 px, que não cabia o botão, e alinha à direita, como na página da `Table`.
- Showcase: nos quadros Evite de `Tabs`, `Toast`, `Alert`, `CheckboxGroup`, `Timeline`, `ChartGauge` e `AppShell`, a prévia e o código mostram o uso que o texto desaconselha. Antes, mostravam a alternativa certa embaixo do "Evite".

## [0.6.3] — 2026-11-06

### Corrigido

- `ChartLine`, `ChartArea`, `ChartBar` e `ChartCombo`: com série no eixo direito e sem `yAxisRight`, o eixo direito ficava sempre visível, mesmo com `yAxis="onHover"`, e a calha dele seguia reservada sem o ponteiro. Sem valor, o eixo direito passa a seguir o `yAxis`.
- Gráficos cartesianos: o título de um eixo em `onHover` aparece e some junto com ele, e a sala do título entra no recolhimento. Antes, o título ficava à vista e a sala reservada, e o desenho não ocupava o espaço todo sem o ponteiro. Com o eixo `visible` ou `hidden`, nada muda.
- `ChartTooltip`: o conteúdo próprio (`content`), como o balão de comparações do `CardMetric.Trend`, encostava no título. O corpo do balão, em grade ou próprio, fica a 12 px do título, o mesmo respiro da borda.

## [0.6.2] — 2026-11-06

### Adicionado

- `CardMetric.Trend`: máscara das comparações. Cada produto escolhe quais partes aparecem, em que ordem e com que texto entre elas.
  - `mask`, uma linha da comparação por linha do texto, com as partes `{change}`, `{magnitude}`, `{icon}`, `{label}`, `{value}` e `{description}`. A parte ausente leva o separador junto, e o trecho entre `[ ]` aparece inteiro ou não aparece. Parte desconhecida fica de fora, com aviso em desenvolvimento.
  - `layout`: `'stack'`, o padrão, faz cada linha fluir; `'table'` alinha a primeira linha em colunas entre as comparações. Cada um tem a sua máscara padrão.
  - `badgeMask`, a máscara do selo, `{icon}{magnitude}` por padrão; `tonedParts`, as partes no tom da comparação, variação, ícone e rótulo por padrão; e `tooltipMaxWidth`.
  - O texto quebra livre e os números nunca quebram. A máscara é só visual: o nome acessível continua sendo a frase inteira, na ordem da lib.
  - Os tipos `CardMetricTrendLayout` e `CardMetricTrendPart` são exportados.
- `CardMetricComparison`: `description`, a explicação da comparação, que quebra livre no balão e entra no nome acessível.
- `ChartTooltip`: `content`, conteúdo próprio no lugar da grade de `rows`, que passa a ser opcional; e `maxWidth`, 360 px por padrão.
- `IconTrendUp` e `IconTrendDown`, linhas de tendência desenhadas pela lib, fora do Bootstrap Icons.
- `ChartPie`, `ChartDonut`, `ChartSunburst` e `ChartRadial`: a marca sob o ponteiro ou o foco acende a entrada dela na legenda, que ganha `data-active`, um fundo e o tom de texto principal. As demais recuam, com a amostra apagada e o texto terciário. No `ChartSunburst`, acende o grupo de onde o arco vem; a fatia agrupada acende "Outros".
- `groupSmallSlices` e o tipo `GroupSmallSlicesOptions` exportados: a regra com que o `ChartPie` e o `ChartDonut` reúnem as fatias pequenas, para o balão próprio listar as mesmas fatias do desenho. Sem opções, vale o padrão dos dois, "Outros" abaixo de 2%.

### Alterado

- `CardMetric.Trend`: o balão de comparações passa a ser, por padrão, a variação, o ícone e o rótulo no tom de cada comparação, com a diferença e a explicação embaixo e um traço entre as comparações, tudo em `caption`. O selo e o balão trocam as setas pelas linhas de tendência.
- `ChartPie`, `ChartDonut` e `ChartRadial`: a marca fora do realce recua para a opacidade de 0,35, a mesma do `ChartSunburst`. Em 0,82, o realce mal se via.
- `ChartTooltip`: o lado em que o balão abriu vale enquanto couber. Antes ele trocava de lado a cada marca, porque a largura mudava com o conteúdo.
- Legenda dos gráficos: com o ponteiro, o balão segue o cursor, como sobre o desenho, e o `anchor` do `onHover` é o ponto do ponteiro. A âncora na caixa da entrada fica para o foco pelo teclado.
- Pacote: os mapas de fonte não levam mais o código-fonte. O erro no consumidor continua apontando arquivo e linha.

### Corrigido

- Legenda dos gráficos: o espaço entre duas entradas não apaga mais o realce. A saída passa a ser medida na lista, e a marca deixa de piscar com o ponteiro descendo a legenda.
- Com `height="fill"` e a legenda ao lado, o corpo encolhe até a altura imposta e a legenda que não cabe rola, com um respiro até a barra de rolagem. Antes, ela empurrava o gráfico para fora do contêiner.
- `ChartTooltip` envolvendo o gráfico inteiro não segura mais a altura: com `height="fill"`, o gráfico encontra a altura do contêiner do produto.
- Os tokens de tipografia lidos pelos gráficos e pelo `CardMetric.Value` são resolvidos em pixels. Um token redefinido em `rem`, `calc()` ou `clamp()` dava um tamanho errado ou caía no padrão.

## [0.6.1] — 2026-11-04

### Adicionado

- `ChartMap`: zoom e arraste com `zoomable`, desligado por padrão. A vista fica no trio `view`, `defaultView` e `onViewChange`, com o tipo `ChartMapView` (`{ center: [longitude, latitude], scale }`). A escala 1 é o enquadramento de `focus` e `focusMarkers`, e o teto é o mesmo do `focusMarkers`, 100 vezes o mapa inteiro.
  - Os botões "Aproximar", "Afastar" e "Voltar ao enquadramento" ficam no canto do desenho e saem abaixo de 200 px de largura.
  - Ponteiro: arrastar move o mapa, e o arraste além da folga não ativa a marca. A rodinha só aproxima com Ctrl ou ⌘; sem a tecla, a página rola e uma dica ensina o gesto.
  - Toque: um dedo segue rolando a página, e dois dedos aproximam e arrastam. Só com `zoomable`, a área do mapa passa a ter `touch-action: pan-x pan-y`.
  - Teclado: `+` aproxima, `-` afasta, `0` volta e Shift com as setas arrasta. As setas continuam passando de marca em marca, e a marca focada fora da vista traz a vista até ela.
  - A escala é anunciada numa região de status. As bordas e o raio dos marcadores ficam constantes em pixels, e os rótulos de região são refeitos para a vista.
- `ChartSankey` e `ChartMap`: `clickableMarks`, as espécies de marca que viram botão com `onMarkClick`. O padrão são todas, como antes; as que ficam de fora seguem como símbolo gráfico, fora da tabulação. Substitui a escolha que os nomes obsoletos `onFlowClick`, `onNodeClick`, `onRegionClick` e `onMarkerClick` faziam, e também os limita.
- `ChartArea`, `ChartLine` e `ChartBar`: eixo de valor por série, com `axis: 'left' | 'right'`, `formatRightValue` e `minRightTickStep`, como no `ChartCombo`. A escala da direita usa só as séries dela, e o zero fica na mesma altura nos dois eixos. Sem série à direita, nada muda.
  - Com `stacked`, cada eixo tem a sua pilha. No `ChartBar`, as duas pilhas dividem a faixa da categoria, e o total do balão sai quando há série à direita.
  - No `ChartBar`, só na orientação vertical: na horizontal, `axis` é ignorado, com aviso em desenvolvimento. O `ChartBar` ganha `yAxisRightTitle`.
  - O tipo `ChartValueAxis` é exportado, e `ChartComboAxis` passa a ser um nome dele.

### Corrigido

- Grade e linha de base dos cartesianos alinhadas ao centro do pixel. Em coordenada fracionária, a linha de 1 px se espalhava por dois e saía mais clara que `--pl-chart-grid`.

## [0.6.0] — 2026-11-04

### Incompatível

- Saem os nomes marcados como obsoletos na 0.4.0. Troque o nome antigo pelo novo; o comportamento é o mesmo:
  - `Accordion`: `onExpandedChange` → `onExpandedKeysChange`.
  - `List`: `onSelectionChange` → `onValueChange`.
  - `SortableList` e `Tabs`: `onSelectionChange` → `onSelectedKeyChange`.
  - `Table`: `onSelectionChange` → `onSelectedIdsChange`.
  - `Steps`: `onStepChange` → `onCurrentChange`. As etapas viram botões só com `onCurrentChange`.
  - `Dialog`, `Drawer` e `Popover`: `onClose` → `onOpenChange`, que recebe `false` ao fechar.
  - `Badge`: `tone="ok"` → `tone="success"`, `tone="warn"` → `tone="warning"` e `tone="primary"` → `variant="brand"`.
- Saem os formatadores em português. Troque pelo nome em inglês e as opções pelas novas:
  - `formatarNumero` → `formatNumber`, `formatarMoeda` → `formatCurrency`, `formatarPercentual` → `formatPercent`, `formatarData` → `formatDate`, `formatarHora` → `formatTime`, `formatarDuracao` → `formatDuration`, `formatarTamanhoDeArquivo` → `formatFileSize`.
  - Opções: `casasDecimais` → `decimals`, `localidade` → `locale`, `moeda` → `currency`, `segundos` → `seconds`, `formato` → `format` (`'curto'`, `'longo'` e `'numerico'` → `'short'`, `'long'` e `'numeric'`) e `compacto` → `compact` (`'sigla'` → `'symbol'`).
  - Tipos: `OpcoesDeNumero`, `OpcoesDeMoeda`, `OpcoesDePercentual`, `OpcoesDeData`, `OpcoesDeHora` e `OpcoesDeTamanhoDeArquivo` → `FormatNumberOptions`, `FormatCurrencyOptions`, `FormatPercentOptions`, `FormatDateOptions`, `FormatTimeOptions` e `FormatFileSizeOptions`; `Compacto` → `CompactNotation`.
- Saem os tipos `ChartMapColorScale` e `ChartMapCategory`: use `ChartColorScale` e `ChartColorCategory`.
- `Card.Header` em `size="sm"`, `trailingWhenNarrow="wrap"` e `"hide"`: a descrição fica logo abaixo do título, na mesma coluna, enquanto o `trailing` estiver ao lado dele. Antes ela descia para baixo do `trailing` alto, com um vão de cerca de 44px, e tinha a largura do cabeçalho inteiro; agora tem a largura da coluna do título. Quando o `trailing` desce de linha, ele fica abaixo da descrição. A frase "abaixo do `trailing`" da 0.5.0 passa a valer o contrário. Em `size="md"` com `trailingWhenNarrow="keep"`, nada muda; em `size="sm"`, a mudança vale também com `keep`. Quem ajustava o leiaute pela posição da descrição deve revê-lo.
- O tema vale por subárvore e segue `prefers-color-scheme`. `:root[data-theme="dark"]` dá lugar a `[data-theme="dark"]` e `[data-theme="light"]`, que valem em qualquer elemento; sem `data-theme`, o sistema decide. Quem tinha o claro como padrão fixo passa a ver o escuro com o sistema em modo escuro: para manter o claro, ponha `data-theme="light"` no `<html>`. Quem sobrescrevia tokens com `:root[data-theme="dark"]` deve usar `[data-theme="dark"]` e repetir a regra em `@media (prefers-color-scheme: dark) { :root:not([data-theme]) }`. Uma variável derivada de token de cor deve ser declarada também em `[data-theme]` e `[data-palette]`, para se recalcular na subárvore. `color-scheme` acompanha o tema: no escuro, o fundo padrão da página, o texto sem cor declarada, os controles nativos e as barras de rolagem do produto também ficam escuros. Não sobrescreva `color-scheme` dentro de um tema: a cor primária se resolve por ele. Os overlays em portal seguem o tema do documento, e não o do gatilho. A cor primária usa `light-dark()`: Chrome 123, Firefox 120 e Safari 17.5 ou mais novos.
- `InputNumber` e `InputCurrency` trabalham com número: `value?: number | null`, `defaultValue?: number | null` e `onValueChange(value: number | null)`, no lugar do texto pt-BR (`'1234,56'`). `null` é o campo vazio; enquanto o texto digitado não forma número (`-`, `,`), o valor é `null`. O texto em edição continua em pt-BR. Com `name`, o formulário recebe o número com ponto decimal (`'1234.56'`), e não mais o texto do campo: no `InputCurrency`, antes ia a máscara `R$ 1.234,56`. O `name` vai para um `<input type="hidden">`, e o campo visível fica sem ele: quem lia o campo por `input[name=...]` ou `form.elements` passa a ler o oculto. O que fazer: guarde o estado como número, tire a conversão manual, troque `value=""` por `null` e ajuste o servidor ao formato com ponto. Por exemplo, `<InputCurrency defaultValue="165789,50" />` passa a `<InputCurrency defaultValue={165789.5} />`.
- `Card.Footer` com um filho só: o filho vai ao fim da linha, coerente com as ações do `Dialog` à direita; vale também para um texto sozinho. Com dois ou mais filhos, nada muda. Para manter o filho único no começo, dê a ele `margin-inline-start: 0`; a regra do rodapé não tem especificidade, e qualquer classe do consumidor a vence.
- `hidden` dos gráficos com legenda que alterna (`ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`, `ChartScatter`, `ChartPie`, `ChartDonut`, `ChartRadial`, `ChartTreemap`, `ChartSunburst`, `ChartTimeline` e `ChartMap`): a propriedade passa a ser a lista de rótulos ocultos, e não o atributo nativo `hidden` da figure. Quem escondia o gráfico com `hidden` deve usar `style={{ display: 'none' }}` ou esconder o contêiner. Os demais gráficos não mudam.
- `Tooltip`: a dica abre só no foco por teclado, e não mais no foco que vem do clique nem no de `element.focus()` depois de um clique; o ponteiro continua abrindo. O teste que abria a dica com `fireEvent.focus` passa a simular o teclado antes do foco, com `userEvent.tab()` ou com `fireEvent.keyDown(document.body, { key: 'Tab' })` seguido de `element.focus()`.
- `DrawerProps` passou de interface a união de tipos, para exigir `aria-label` sem `title`, como o `DialogProps` na 0.2.4. Quem declarava `interface X extends DrawerProps` passa a usar `type X = DrawerProps & {...}`.
- `DataGrid`, filtro de coluna numérica: o valor que a condição leva em `filter`, `onFilterChange`, `onQueryChange` e no retrato de `onStateChange` passa a ser número (`1234.56`), e não mais o texto pt-BR do campo (`'1234,56'`), porque o `InputNumber` do painel trabalha com número. Na faixa, as duas pontas também. Quem lia o texto no servidor, trocando a vírgula pelo ponto, tira essa conversão: o número chega pronto. O filtro e o retrato guardados com texto continuam valendo.
- Visão em tabela em todos os gráficos com marca: `ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`, `ChartWaterfall`, `ChartScatter`, `ChartPie`, `ChartDonut`, `ChartRadial`, `ChartTreemap`, `ChartSunburst` e `ChartSankey` ganham o botão "Ver como tabela" que `ChartMap`, `ChartTimeline` e `ChartHeatmap` já tinham, ligado por padrão em `showTableToggle?: boolean`, agora também nesses três. O botão entra no cabeçalho, que passa de cerca de 20 para 32 px de altura, medido em Chrome; em `height="fill"`, o desenho perde esses 12 px. Para manter o cabeçalho e o desenho de antes, passe `showTableToggle={false}`. A tabela mostra o dado inteiro, inclusive as séries desligadas na legenda, e por isso a legenda sai enquanto ela está aberta, como já faziam o `ChartMap` e o `ChartTimeline`; no `ChartHeatmap`, a legenda da escala, que antes ficava ao lado da tabela, também sai. O `ChartGauge` fica de fora, porque o medidor já diz o valor, a faixa e a meta no texto. A estrutura é do core (`ChartTable`), e a do `ChartHeatmap` passa a ser a mesma.
- Decomposição por encaixe, em todos os gráficos. Abaixo do espaço que o gráfico inteiro pede, ele retira partes, na ordem do que menos pesa na leitura, em vez de encolher tudo: nos cartesianos, a legenda, o título dos eixos, os rótulos do eixo de valor (o direito primeiro), os eixos e, por fim, a grade, os pontos e os rótulos de dado; nas formas radiais, a legenda e o texto do centro; no `ChartGauge`, as marcas e os rótulos da escala; no `ChartTreemap`, a legenda e os rótulos que não cabem em cada retângulo; no `ChartSunburst`, a legenda e os rótulos dos nós; no `ChartSankey`, os rótulos dos nós; no `ChartHeatmap`, a legenda da escala, os rótulos dos eixos e os valores das células; no `ChartMap`, a legenda e a coluna de rótulos; no `ChartTimeline`, o resumo das linhas e depois o encurtamento dos rótulos. A parte sai quando, medida, a área que sobra ao desenho fica abaixo de 120 por 96 px (96 px de diâmetro nas formas radiais) e a saída devolve espaço na dimensão que falta; não há ponto de quebra próprio. A leitura continua pelo `aria-label` de cada marca e pela visão em tabela; o que se perde é o controle da legenda, e o botão "Ver como tabela" sai abaixo de 200 px de largura. Com espaço, o desenho é o mesmo. No `ChartTimeline`, o limite do resumo ao lado passa a ser a medida do texto das colunas, e não mais 200 px fixos. Não há propriedade que desligue a decomposição: quem mostra o gráfico em espaço apertado e conta com uma parte, como a legenda que liga e desliga séries, dá ao contêiner o espaço que o gráfico inteiro pede, e refaz as capturas e os testes visuais feitos nesse espaço.
- Toque nos gráficos. Tocar numa marca fixa o realce e o balão, tocar em outra troca, e tocar fora do desenho, na legenda ou rolar a página solta. O primeiro toque só fixa (`onHover` avisa, `onMarkClick` não); o toque na marca já fixada ativa `onMarkClick`. Antes, o primeiro toque ativava. O dedo na marca não a foca. O balão sobe acima do dedo. A rolagem da página não é afetada, e mouse, caneta e teclado seguem como antes. Não há como voltar a ativar no primeiro toque: o teste de toque que ativava a marca com um toque passa a tocar duas vezes.

### Adicionado

- `AppShell`: moldura da aplicação em camadas, em composição. `AppShell.Navigation` reúne `Rail` (trilho de módulos, com `RailItem` e `RailAccount`) e `Panel` (submenu do módulo, com `PanelGroup`, `PanelItem` e a conta em `Account`); `Page`, `PageBar` e `PageBody` formam a folha da página. Abrir o submenu empurra a página; o terceiro nível abre no lugar ou em pilha (`nestedMode`); a conta abre acima do rodapé ou cobrindo a lista (`accountMode`). Abaixo de 900px, o trilho e o submenu passam a uma gaveta com a interação do `Drawer`. O submenu tem o trio `open`/`defaultOpen`/`onOpenChange`; módulo sem submenu leva o `Panel` sem itens, só como lugar da conta. A marca e o recolher do submenu ficam dentro da navegação do módulo, e os botões de recolher, abrir e fechar seguem o destaque da paleta, como os itens. Os links são os da aplicação, como no `Breadcrumb`.
- `SidePanel`: painel não modal ao lado do conteúdo, de qualquer lado (`side`) e em três larguras (`size`). Empurra a página, não prende o foco nem torna o fundo inerte; fechado, fica inerte. Abaixo de 900px passa a se comportar como o `Drawer`.
- Token `--pl-color-primary-selected`: o fundo do item selecionado, entre o container e a linha da cor primária (`palette.20` no claro; `palette.40` a 26% sobre a superfície no escuro).
- `PageHeader`: cabeçalho de página, em composição. `PageHeader.Title` é o `h1`; `Back` (link da aplicação, como no `Breadcrumb`, só com a seta e nomeado por `label`), `Badges`, `Description`, `Context`, `Actions` e `Search` ocupam a grade em qualquer ordem. A linha separadora vai de borda a borda do elemento que o contém, `maxWidth` alinha o texto à coluna do conteúdo, e abaixo de 640px de largura do cabeçalho os selos, as ações e a busca descem para sob o título. Ao lado de um título longo, os selos guardam a largura do maior deles, e quem quebra é o título.
- `FieldRow`: linha de ajuste, com rótulo e explicação de um lado e o controle do outro. O controle desce quando a linha estreita, pela largura da linha e não da janela: com menos de 560px por dentro da linha, todo controle desce, e as linhas de uma lista descem juntas; acima, desce só o controle que não cabe ao lado do texto. `children` pode ser uma função que recebe `{ id, describedBy }` para ligar o rótulo e a explicação ao controle. O `Switch` passa a aceitar a ausência de `label`, para ser nomeado pela linha ou por `aria-label`.
- `SaveBar`: barra de alterações não salvas, com descartar e salvar. `open` é do produto; a barra desliza ao abrir e fechar (sem transição com `prefers-reduced-motion`), anuncia a mensagem numa região de status ao abrir, tira os botões do foco enquanto fechada e fica presa ao topo da área de rolagem em que for montada. `message`, `saveLabel`, `discardLabel` e `saving` configuram textos e o salvamento em curso.
- Showcase: seção própria de **Composições** de tela, com as do protótipo `composicoes.html` montadas só com componentes do pacote dentro de um `AppShell` (tela inicial, lista com tabela e filtros, detalhe, formulários com `SaveBar` e anotado, painel de dados, índice sem grade, formulário rápido, assistente com `Steps`, estado vazio e a configuração nos três arranjos), cada uma com a regra de composição, os componentes usados e a estrutura; e a página de **Fundamentos** reposta (cores, tipografia, espaçamento, raios e sombras, movimento e leiaute, camadas e estratégia de CSS), lida dos tokens do pacote.
- `ToastProvider` e `useToast`: estado de avisos por árvore, para duas aplicações na mesma página ou testes isolados. O `ToastRegion` dentro do provider mostra só os avisos disparados por `useToast()`, que devolve `{ showToast, dismissToast }`; o provider é só o estado e não renderiza o canto. Sem provider, `useToast`, `showToast` e `ToastRegion` agem no estado global, como antes.
- `PortalProvider` e `portalContainer`: destino dos overlays em portal. `<PortalProvider container={elemento}>` leva para dentro do elemento os overlays abaixo dele, que passam a herdar o tema e o `data-palette` da subárvore; `container={null}` mantém o `document.body`. `Dialog`, `Drawer`, `Popover`, `Tooltip`, `Menu` (com os submenus), `Toolbar` ancorada, `ChartTooltip`, os painéis de `Select`, `ComboBox`, `DatePicker`, `DateTimePicker` e `TimePicker` e o `ToastRegion` aceitam também `portalContainer?: HTMLElement | null`, que vale sobre o provider. O `ToastRegion` só vai a um portal quando o destino foi escolhido; sem escolha, continua onde foi montado.
- Nomes comuns nos gráficos (`COMPONENTS-CATALOG.md` §6). Cada gráfico com marca ou legenda que alterna passa a ter os mesmos três contratos, e continua com o nome dos seus dados (`series`, `slices`, `tracks`, `steps`, `nodes`, `flows`, `cells`):
  - `hidden`, `defaultHidden` e `onHiddenChange(hidden)`: os rótulos desligados pela legenda, em `ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`, `ChartScatter`, `ChartPie`, `ChartDonut`, `ChartRadial`, `ChartTreemap`, `ChartSunburst`, `ChartTimeline` e `ChartMap` (categorias e séries de marcadores; `hiddenClasses` e `selectedRegion` ficam como estão). `ChartTimeline` mantém `collapsedGroups`.
  - `onHover(mark | null)`: o que está sob o ponteiro ou o foco. Nos cartesianos entrega `ChartCategoryHover` (`{ category, index }`); no `ChartScatter`, `ChartScatterPointClick`; em `ChartPie`, `ChartDonut`, `ChartRadial`, `ChartTreemap` e `ChartSunburst`, a fatia, o anel ou o caminho, como antes; no `ChartWaterfall`, `ChartWaterfallMark` (`{ index, step }`); no `ChartHeatmap`, a célula; no `ChartSankey` e no `ChartMap`, `ChartSankeyMark` e `ChartMapMark`, que se distinguem por `kind`. `ChartPie`, `ChartDonut`, `ChartSunburst` e, agora, `ChartRadial` trazem o segundo argumento `{ anchor, color }` quando o aviso vem da legenda.
  - `onMarkClick(mark)`: a marca ativada por clique, Enter ou Espaço, e com ele as marcas viram botões. Entrega `ChartMarkClick` nos cartesianos, `ChartScatterPointClick`, a fatia, o anel, o caminho, `ChartWaterfallMark`, a célula, `ChartSankeyMark`, `ChartMapMark` e `ChartTimelineMark` (`{ segment, row }`).
  - Novos avisos: `onHover` em `ChartScatter`, `ChartRadial` e `ChartSankey` (a ligação e o nó). Novos tipos exportados: `ChartCategoryHover`, `ChartWaterfallMark`, `ChartSankeyMark`, `ChartMapMark` e `ChartTimelineMark`. `ChartWaterfallStep` passa a estender `SeriesAppearance`, sem mudar os campos.
- `Drawer`: aceita a forma sem título, nomeada por `aria-label` e sem cabeçalho nem botão de fechar, como o `Dialog`; e `flush`, que tira o respiro interno do corpo, como no `Card.Body`. Sem as duas, nada muda. A gaveta do `AppShell` passa a usar o `Drawer`, e os botões de ícone do `AppShell` passam a ser `ButtonIcon`, com dica.
- `DatePickerRange`: escolha de um intervalo de datas em painel com calendário. `value` e `defaultValue` são `{ start, end }` em ISO, `onValueChange` recebe o intervalo ou `null`, e `startName` e `endName` levam as pontas ao `FormData`. A escolha vale só em `Aplicar`; `Limpar` esvazia. `shortcuts` recebe os atalhos do produto (`{ label, range }`, com `range` uma função); sem a propriedade não há atalho, e `defaultDateRangeShortcuts` é uma lista pronta e opcional. Atalho fora de `min` e `max` fica desabilitado.
- `Menu`: `placement` define o lado e o alinhamento do painel em relação ao gatilho, com os nomes do `Popover` (`bottom start`, `bottom end`, `top`, `right`...). O padrão continua `bottom start`.
- `Dialog`: tamanho `xl`, de até 1040px. `Dialog` e `Drawer`: `onBeforeClose`, `() => boolean | Promise<boolean>`, consultado antes de fechar por Esc, pelo clique no véu e pelo botão Fechar; `false` mantém aberto, e uma promessa permite confirmar de forma assíncrona. Não vale quando o produto muda `open`.
- `Toast`: `actions`, até duas ações por aviso, na ordem dada; a terceira em diante não aparece. `action` continua valendo e é ignorada quando `actions` vem.
- `ComboBox` múltiplo: `selectAll` ("Selecionar todos", sobre o resultado da busca), `clearable` ("Limpar") e `confirmSelection`, em que a escolha só vale em "Aplicar" e fechar de outro modo descarta o rascunho. `labels` troca os textos. O Tab do campo percorre os botões do rodapé, e uma região de status anuncia a contagem.
- `InputText`: `mask` formata o que a pessoa digita ou cola, com um padrão (`'000.000.000-00'`: `0` é dígito, `a` letra, `*` letra ou dígito, e o resto é literal) ou uma função `(texto) => texto formatado`. O cursor fica onde a pessoa estava ao digitar, apagar e colar no meio, e o `value` e o `defaultValue` também passam pela máscara, então podem chegar crus. `onValueChange` entrega o texto formatado, o mesmo do campo e do `name`; `onRawValueChange` entrega o cru: no padrão, só o que preencheu posições; na função, as letras e os dígitos do texto. Novo tipo exportado: `InputMask`. A biblioteca não traz máscara de domínio (CPF, telefone, CEP): elas são do produto, e o Showcase as mostra como exemplo. Sem `mask`, o campo não muda.
- `DataGrid`, copiar: `copyable` faz o Ctrl+C levar para a área de transferência, em texto separado por tabulação, as linhas selecionadas na ordem da tela ou, sem seleção, a célula com foco, como as vê a pessoa. `copyHeaders` junta os títulos das colunas na primeira linha. O que tem tabulação, quebra de linha ou aspas vai entre aspas. A célula de título e o campo dentro da célula ficam com a cópia do navegador. Sem `copyable`, nada muda.
- `DataGrid`, linhas fixas no topo: `pinnedRows` fixa sob o título as linhas do produto, como um resumo, fora da ordem, da busca, do filtro, da paginação e da seleção. Têm as mesmas colunas, `renderCell` e `aria-rowindex` logo depois do título, e a navegação por setas passa por elas.
- `DataGrid`, edição de célula: `editable` na coluna (verdadeiro ou função da linha) abre a edição com Enter, F2 ou duplo clique; Enter ou Tab confirmam, Esc cancela, e o foco em outra célula, na linha de resumo ou no detalhe confirma o valor válido e descarta o recusado, anunciando o motivo. Com `rowClickAction`, o Enter fica com a ação da linha e o F2 edita, e o duplo clique roda a ação uma vez só antes de abrir a edição. A célula editável é descrita ao leitor de tela: "Editável: Enter ou F2 edita.", ou "Editável: F2 edita." com `rowClickAction`. O campo padrão é de texto, e `parse` converte o texto em valor (o número em pt-BR já vem convertido). `validate(value, row)` devolve a mensagem de recusa: a edição fica aberta, o campo ganha `aria-invalid` e `aria-describedby`, e a mensagem é anunciada. `renderEditor` troca o campo pelo editor do produto, que recebe `{ value, onChange, commit, cancel, error, errorId, row, columnId }`. `onCellEdit({ row, rowId, columnId, value, previousValue })` avisa o valor novo; a grade não guarda a linha, e o produto a troca em `rows`. A abertura, a confirmação, o cancelamento e a recusa são anunciados. Tipos `DataGridCellEdit` e `DataGridEditorContext`.
- `DataGrid`, agrupar por coluna: `groupBy`, com `defaultGroupBy` e `onGroupByChange`, agrupa as linhas em níveis pelo texto exibido da coluna, depois da busca, do filtro e da ordem. A linha do grupo mostra o valor, a quantidade e, em cada coluna com `summary`, o agregado do grupo (soma, média, contagem, mínimo, máximo ou o próprio), formatado como a coluna. O valor do grupo fica na primeira coluna, onde o texto longo é cortado: ponha as colunas que agrupam primeiro. O grupo abre e fecha por clique, Enter ou Espaço, pelo mesmo `expandedIds` da árvore, com a chave que `dataGridGroupKey(valores)` monta dos valores do grupo, do primeiro nível ao dele, como a célula os mostra (`dataGridGroupKey(['Sul', 'Atacado Sul'])`); o formato da chave não é contrato. A seta à esquerda na primeira coluna de uma linha do grupo volta à linha do grupo. A paginação é pelos grupos do primeiro nível. O menu da tabela ganha "Expandir todos os grupos". `groupable` na coluna põe "Agrupar linhas por esta coluna" no menu dela. O grupo não se seleciona, e com `groupBy` o `renderDetail` não vale. Só no cliente e fora da árvore; id de coluna desconhecido em `groupBy` é ignorado.
- `DataGrid`, construtor de filtros: a parte `DataGrid.FilterBuilder` abre um painel com condições de qualquer coluna que filtre, combinadas por E ou OU, em grupos dentro de grupos. Escreve no mesmo `filter` do funil, então o estado é o trio `filter`, `defaultFilter` e `onFilterChange`, e `filterApplyMode` vale para ele. A grade recebe só as condições completas. O botão mostra quantas condições filtram.
- `DataGrid`, virtualização de colunas: `virtualizeColumns` desenha só as colunas que cruzam a tela, mais duas de cada lado, as fixas e a com foco, para dezenas ou centenas de colunas. `aria-colcount` e `aria-colindex` continuam os reais.
- `DataGrid`, exportação por mecanismo, sem dependência nova: `exporters` já aceitava `{ id, label, export(model) }` para XLSX, PDF ou o que o produto quiser, e agora há como ler o mesmo modelo fora do menu e em matrizes. `apiRef` entrega `getExportModel(scope)`, com as colunas visíveis na ordem da tela e as linhas do escopo (`'filtered'`, `'selected'` ou `'page'`) já filtradas e ordenadas, cada célula com o texto exibido e o valor cru. `dataGridExportMatrix(model, 'text' | 'raw')` devolve `{ header, rows, summary }`, o formato que as bibliotecas de planilha recebem. O Showcase traz o exemplo com uma biblioteca de XLSX do lado do produto. Tipos `DataGridApi`, `DataGridExportMatrix` e `DataGridExportValues`.
- Ícones, um módulo por ícone: `@plenustech/design-system/icons/<Nome>` (por exemplo `icons/IconStar`), em ESM e CommonJS e com tipos, traz só o desenho importado, sem depender do tree-shaking do empacotador. Num app mínimo com esbuild, `import { IconStar } from '@plenustech/design-system/icons/IconStar'` gera 0,9 KB em ESM e 1,4 KB em CommonJS; pelo subcaminho `icons`, sem tree-shaking, o mesmo ícone arrasta 1,0 MB em ESM e 1,2 MB em CommonJS. A raiz e o subcaminho `icons` continuam como estavam.
- CSS por componente: `@plenustech/design-system/styles/base.css` (tokens, temas e base de página) e `@plenustech/design-system/styles/<Componente>.css` (por exemplo `styles/Button.css`) carregam só o CSS dos componentes usados. Cada folha importa as de que depende, e `styles.css` segue sendo a folha inteira, sem mudança para quem a importa. Numa tela com `Button`, `InputText`, `Select`, `Dialog` e `Table`, são cerca de 8 KB comprimidos, contra 25 KB da folha inteira.

### Alterado

- Nomes comuns nos gráficos: os nomes antigos continuam aceitos, marcados como obsoletos, até a versão menor seguinte (a 0.7.0). Se o consumidor passa o antigo e o novo, vale o valor do novo (`hidden`, `defaultHidden`), e os dois avisos são chamados, cada um com a forma dele. Troque assim:
  - `hiddenSeries`, `hiddenSlices`, `hiddenTracks` e `hiddenGroups` → `hidden`; `defaultHiddenSeries`, `defaultHiddenSlices`, `defaultHiddenTracks` e `defaultHiddenGroups` → `defaultHidden`; `onHiddenSeriesChange`, `onHiddenSlicesChange`, `onHiddenTracksChange` e `onHiddenGroupsChange` → `onHiddenChange`. No `ChartMap`, só os de série (`hiddenSeries` e os dois outros); `hiddenClasses` não muda.
  - `onHoverCategory(index)` (`ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`) → `onHover({ category, index })`. Quem usava o índice lê `.index`.
  - `onHoverStep(index)` → `onHover({ index, step })` e `onStepClick(step, index)` → `onMarkClick({ index, step })` (`ChartWaterfall`).
  - `onHoverSlice(slice, details?)` → `onHover` (`ChartPie` e `ChartDonut`); `onHoverNode(path, details?)` → `onHover` (`ChartTreemap` e `ChartSunburst`); `onHoverCell(cell)` → `onHover` (`ChartHeatmap`). Os argumentos são os mesmos.
  - `onHoverRegion(id)` → `onHover(mark)` (`ChartMap`); quem só quer o id lê `mark.id`.
  - `onBarClick` (`ChartBar`), `onPointClick` (`ChartLine`, `ChartArea` e `ChartScatter`), `onSliceClick` (`ChartPie` e `ChartDonut`), `onTrackClick` (`ChartRadial`), `onNodeClick` (`ChartTreemap` e `ChartSunburst`) e `onCellClick` (`ChartHeatmap`) → `onMarkClick`, com o mesmo argumento. O `onMarkClick` do `ChartCombo` já tinha o nome final.
  - `onFlowClick(flow)` e `onNodeClick({ label, value })` (`ChartSankey`) → `onMarkClick(mark)`, que serve às duas marcas: ramifique por `mark.kind` (`'flow'` ou `'node'`). Com `onMarkClick`, ligações e nós viram botões; os antigos continuam tornando botões só a espécie que cada um nomeia.
  - `onRegionClick(region)` e `onMarkerClick(marker)` (`ChartMap`) → `onMarkClick(mark)`, com `mark.kind` `'region'` ou `'marker'`; `mark` traz os campos de `region` ou de `marker` além de `kind`.
  - `onSegmentClick(segment, row)` (`ChartTimeline`) → `onMarkClick({ segment, row })`.
- `Table`: a dica do `help` do título da coluna abre embaixo do título, e não mais em cima. Em cima, ela cobria o que estivesse sobre a tabela, como a barra de filtros; embaixo, cobre só o respiro da primeira linha. Sem espaço embaixo, a dica inverte sozinha. O lado não é configurável.
- `ChartSankey` calcula o leiaute por conta própria e a biblioteca deixa de depender do `d3-sankey`, que arrastava cópias antigas de `d3-array` e `d3-shape`. O desenho é o mesmo, com as mesmas coordenadas.

### Corrigido

- `DatePicker`, `DateTimePicker` e `TimePicker`: o Tab no último controle do painel saía para o fim do documento, e o Shift+Tab no primeiro ia ao último elemento da página, porque o painel vive no fim do `body`. Agora o foco segue para o elemento seguinte ou anterior ao gatilho, como no `Popover` e no `Select`. Também como no `Popover`, o clique fora numa área sem foco devolve o foco ao controle de onde o painel abriu, em vez de deixá-lo no `body`. Conferido em Chrome real.
- `DataGrid` em árvore: a seta à esquerda na primeira coluna de uma linha filha volta à linha-mãe, como pede o padrão de árvore do WAI-ARIA. Antes, ficava parada.
- `DataGrid` com `rowClickAction`: o duplo clique roda a ação da linha uma vez, e não duas, uma por clique.
- `Tooltip`: aberta, a dica acompanha a âncora que se move numa transição ou animação, como o botão da barra que o submenu empurra ao recolher. Antes ficava no ponto em que abriu.
- Gráficos: a marca que não é botão — a barra, o ponto, a fatia, o anel, o retângulo, o arco, a ligação, o nó, a célula, a região e o intervalo — leva `role="graphics-symbol"`, porque o `aria-label` num elemento SVG sem papel é proibido pelo ARIA, e o axe o acusava como grave em todos os gráficos. O nome de cada marca é o mesmo. No `ChartRadial`, o nome do anel sai do traçado de fundo e fica no grupo do anel, que já o levava quando o anel é botão.

## [0.5.7] — 2026-11-03

### Adicionado

- `ChartMap`: `subdivisions`, uma segunda geometria só de contorno, traçada por dentro das regiões, como as divisas dos estados numa visão por macrorregião. O traço é mais fino e esmaecido que a borda da região, sem preenchimento, rótulo nem interação, fora da tabela e da legenda; valor, balão, clique e rótulo continuam sendo das regiões. Sem a propriedade, o desenho não muda.
- `ChartScatter`: `xAxisTitle`, `yAxisTitle` e `yAxisRightTitle`, que seguem o lado da tela como nos demais cartesianos, e `minXTickStep` e `minYTickStep`, o passo mínimo entre as marcas de cada eixo. Ficam separados de `xLabel` e `yLabel`, que seguem nomeando as medidas no balão.
- `ComboBox`, `DatePicker`, `DateTimePicker` e `TimePicker`: abertura controlável por `open`, `defaultOpen` e `onOpenChange`, como no `Select`. Todo caminho que abre ou fecha avisa por `onOpenChange` uma vez; controlado, o painel só muda quando o produto atualiza `open`. Sem as propriedades, o comportamento é o mesmo.

### Corrigido

- Balão dos gráficos: o Esc fecha o balão aberto pelo teclado ou pela legenda, sem tirar o foco, quando o foco está dentro do gráfico. Dentro de um `Dialog`, o primeiro Esc fecha só o balão. Com o foco fora do gráfico, o Esc segue para quem estiver aberto, como um `Select`.
- Balão dos gráficos: rótulos e títulos longos quebram em até duas linhas, com reticências na última, em vez de cortar numa só; palavra sem espaço quebra em vez de vazar; o valor segue numa linha. Perto da borda direita, com barra de rolagem clássica, o balão vira de lado em vez de encolher.

## [0.5.6] — 2026-11-03

### Adicionado

- Títulos de eixo opcionais nos cartesianos: `xAxisTitle` e `yAxisTitle` em `ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo` e `ChartWaterfall`, e `yAxisRightTitle` onde há eixo à direita. Seguem o lado da tela, como `xAxis` e `yAxis`: no `ChartBar` horizontal, o de baixo é o do valor. O espaço sai da área de desenho, e o texto fica fora da árvore de acessibilidade; o nome do gráfico continua sendo o `title`.
- `minTickStep`, passo mínimo entre as marcas do eixo de valor, em `ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo` (com `minRightTickStep` para o eixo direito) e `ChartWaterfall`. Com 1, uma contagem de 1 e 2 mostra 0, 1 e 2, sem marcas fracionárias.
- `ChartCombo`: `showDataLabels` e `curve` por série, que vencem os do gráfico. Barra e linha de valores próximos deixam de sobrepor os rótulos quando só uma delas os mostra.
- `ChartMap`: `focusMarkers` enquadra o mapa pelos marcadores de ids indicados, com margem do raio do maior marcador e teto de aproximação próprio. As regiões em volta seguem desenhadas e interativas; com `focus` junto, o enquadramento abraça as regiões e os pontos.
- `Badge`: `size`, `'sm'` ou `'md'` (padrão, sem mudança). O `sm` tem 16px de altura e texto de 10px, para etiquetas ao lado de um título. Novo tipo `BadgeSize`.
- Papel tipográfico `micro` (`--pl-type-micro-size`, `--pl-type-micro-line-height` e `--pl-type-micro-weight`: 10px, 12px e 600), o único abaixo de 12px, restrito a micro-rótulos.
- `ChartAnchorPoint` ganha `width` e `height` opcionais. Com a caixa, o `ChartTooltip` encosta nela a 8px, alinhado ao topo; sem espaço à direita, vai para a esquerda sem cobri-la; sem espaço dos lados, desce ou sobe, sempre dentro da janela. A entrada da legenda entrega a caixa em `details.anchor`, com `x` e `y` iguais aos de antes.

### Alterado

- `ChartSunburst` e `ChartTreemap`: o valor de um nó com filhos passa a ser o maior entre o próprio e a soma dos filhos. Antes, o valor do pai era somado ao dos filhos, e o mesmo valor contava duas vezes (pai 100 com filhos 30 e 30 virava 160). Com o valor próprio maior, a parte que os filhos não detalham fica vazia. Dado coerente, só com valor nas folhas ou com o pai igual à soma, sai idêntico. O balão e a costura entregam o valor corrigido.
- `ChartRadial`: o centro acompanha o anel em foco, pelo ponteiro, pelo teclado ou pela legenda, e volta ao primeiro visível ao sair, como o da `ChartDonut`.

### Corrigido

- `ChartBar` horizontal: o rótulo de dado da barra mais longa saía da área de desenho ("215K" virava "215"). A margem direita reserva a largura do maior rótulo, com `showDataLabels` em `visible` e em `onHover`.
- `ChartBar` horizontal: nomes de categoria longos ocupavam até 64% da largura. A coluna tem teto de 24% da largura, com piso de 128px, e o nome que passar sai com reticências; o nome inteiro segue no balão e no rótulo acessível da barra.
- `ChartWaterfall`: o balão do passo de total dizia sempre "Total"; passa a usar o rótulo do passo.
- `ChartTooltip` sem título reservava 8px a mais no topo.
- O balão aberto pela legenda dos gráficos radiais abria em diagonal, longe da entrada, e perto da borda cobria as entradas de baixo.

## [0.5.5] — 2026-11-02

### Adicionado

- `ChartPie`, `ChartDonut` e `ChartSunburst`: ponteiro e foco numa entrada da legenda fazem o mesmo que o ponteiro na fatia ou no grupo. Realçam a marca, trocam o valor do centro da rosca, disparam `onHoverSlice` ou `onHoverNode` e abrem o balão integrado ao lado da entrada. Uma série desligada não realça.
- Por esse caminho da legenda, que não tem ponteiro para o balão seguir, `onHoverSlice` e `onHoverNode` recebem um segundo argumento, `ChartHoverDetails`, com `anchor` (o ponto da janela onde ancorar o `ChartTooltip` montado pelo produto) e `color` (a cor com que a marca foi desenhada). Pelo ponteiro, pelo teclado e pelo clique, o aviso continua com um argumento só e com a fatia ou o caminho de antes. Novos tipos `ChartHoverDetails` e `ChartAnchorPoint`.
- `ChartRadial` com mais de um anel: a entrada da legenda realça o anel e abre o balão.

### Alterado

- O esmaecimento das demais fatias e anéis passa a acompanhar também o foco do teclado e a legenda, e não só o ponteiro. Pelo ponteiro, o visual é o mesmo.

## [0.5.4] — 2026-11-02

### Adicionado

- `Select`: abertura controlável, com `open`, `defaultOpen` e `onOpenChange`. Toda via de abrir ou fechar (clique, teclado, Esc, Tab, clique fora, rolagem e escolha) avisa por `onOpenChange`; controlado, o painel só muda quando o produto atualiza `open`. Ao fechar, o foco volta ao gatilho também quando quem fecha é o produto.
- `ChartTimeline`: `height`, número ou `fill`. As linhas rolam na vertical dentro da altura, com o eixo de tempo fixo, e em `fill` ocupam a altura imposta pelo contêiner. Sem `height`, a altura continua vindo das linhas.
- `Button` e `ButtonIcon`: variante `dangerSoft`, o `soft` no tom de perigo, para a ação destrutiva que não deve competir com a primária.
- `IconStar` e `IconStarFill` entre os ícones do ponto de entrada principal, para favorito e padrão.
- Tokens de camada, em `src/tokens/semantic/layer.css`: `--pl-z-modal` (fundo do `Dialog` e do `Drawer`), `--pl-z-toast`, `--pl-z-tooltip` (balão dos gráficos), `--pl-z-skip-link` e `--pl-z-fullscreen` (`DataGrid` em tela cheia), com os valores de antes. O produto os redefine para encaixar a lib na própria escala de camadas; os painéis ancorados a um gatilho continuam acima de tudo, pelo posicionamento.
- Token `--pl-shell-gap`, de 6px, em `src/tokens/semantic/shell.css`: o respiro entre as folhas do `AppShell`, previsto no catálogo e ainda não implementado.

### Corrigido

- Gráficos radiais com legenda ao lado (`ChartPie`, `ChartDonut`, `ChartRadial` e `ChartSunburst`): a área de desenho ocupava toda a largura que a legenda deixava, e a legenda ficava longe da forma, na ponta do gráfico. A área passa a ter a medida da forma, a legenda encosta nela, e o conjunto fica centralizado. A medida da forma não muda.
- `ChartDonut` e `ChartRadial`: o valor do centro saía no maior degrau que coubesse na largura, e um valor curto, como "1M", dominava o anel. O degrau passa a respeitar também a altura do furo: num anel de 200px o valor sai em 16px, e num de 340px ainda chega a 36px.
- `Card.Body` passa a ocupar a sobra do cartão. Num cartão esticado por uma grade, o `Card.Footer` ficava no meio, e o conteúdo com `height="fill"` (gráficos, `DataGrid`) não recebia altura; agora o rodapé vai ao fundo, e o conteúdo com `fill` ocupa o corpo, com e sem `flush`. Num cartão sem altura imposta, nada muda. Num cartão de altura fixa com conteúdo mais alto que ele, o rodapé passa a aparecer no fundo, sobre o conteúdo que transborda, em vez de ser cortado.
- `Select`: o Esc avisava o fechamento duas vezes.

## [0.5.3] — 2026-11-02

### Alterado

- O painel de `Select`, `ComboBox`, `DatePicker`, `DateTimePicker`, `TimePicker`, `Menu` e `Popover`, e a dica do `Tooltip`, passam a fechar também quando a página rola. Antes acompanhavam a página abertos. Ao fechar pela rolagem, o foco volta ao gatilho sem rolar até ele, como no Esc. No `Menu`, rolar o menu pai fecha só o submenu.
- O `Popover` rola por dentro quando o conteúdo é mais alto que o espaço na tela, em vez de passar dela.

### Corrigido

- O painel de `Select`, `ComboBox`, `DatePicker`, `DateTimePicker`, `TimePicker`, `Menu` e `Popover`, e a dica do `Tooltip`, ficavam parados onde abriram, soltos do campo, quando rolava um contêiner que o envolve: a área rolável do `DataGrid`, o corpo de um `Dialog` ou `Drawer`, ou o leiaute da aplicação. Agora fecham.
- O painel do `Select` e do `ComboBox` passa a ter largura mínima de 180px, como o do `Menu` e o do `Popover`. Antes ele tinha a largura do campo, e num campo estreito as opções quebravam ou eram cortadas.

## [0.5.2] — 2026-11-02

### Adicionado

- `DataGrid`: `height="fill"` ocupa a altura imposta pelo contêiner, como a célula de uma grade CSS com `grid-row: span`. Sem altura imposta, a área rolável mantém os 480px. `height` continua aceitando número, e o padrão não muda.

### Corrigido

- Gráficos com `height="fill"` (`ChartBar`, `ChartLine`, `ChartArea`, `ChartCombo`, `ChartScatter`, `ChartWaterfall`, `ChartHeatmap`, `ChartPie`, `ChartDonut`, `ChartRadial`, `ChartSankey`, `ChartSunburst`, `ChartTreemap`, `ChartGauge` e `ChartMap`) paravam em 160px, qualquer que fosse a altura disponível. Passam a ocupar a altura que o contêiner impõe, inclusive abaixo de 160px, e, com a legenda ao lado, a altura dela, quando é maior. O piso de 160px vale só quando nada dá altura ao gráfico. A legenda nunca é cortada: numa altura menor que ela, é ela que manda. Dentro de um `Card`, o corpo do cartão ainda não repassa altura, e o gráfico continua com o piso.

## [0.5.1] — 2026-11-01

### Adicionado

- `ButtonIcon`: `tooltipPlacement`, o lado da dica, com `top` por padrão. Numa coluna de ações de tabela, `left` ou `right` não cobre a linha de cima.
- `nearestPaletteColor(cor)`: a cor que `createPalette` aceita mais próxima da pedida, na mesma matiz, ou a própria cor quando já é aceita. Serve a cor que vem de fora do código, como a escolhida pelo usuário: `createPalette(nearestPaletteColor(cor))`. A recusa de `createPalette` continua.

## [0.5.0] — 2026-10-28

### Incompatível

- `Select` sem `label` nomeia a lista aberta pelo `aria-label` do gatilho; antes ela se chamava "Selecione", o texto de espera. Quem buscava a lista por esse nome, como `getByRole('listbox', { name: 'Selecione' })`, passa a buscá-la pelo `aria-label` do gatilho.

### Adicionado

- `DataGrid`: grade com colunas como dados, tipos de coluna, ordenação simples e empilhada, busca global, paginação no cliente e modo servidor por `onQueryChange`, seleção única e múltipla, janela virtual, teclado em dois modos e retrato do estado por `initialState` e `onStateChange`. Partes `DataGrid.Toolbar`, `DataGrid.Search` e `DataGrid.TableMenu`.
- `DataGrid`, master-detail: `renderDetail` e `rowHasDetail`, expansão pelo trio `expandedIds`, `defaultExpandedIds` e `onExpandedIdsChange`, `expandMode` e `rowClickAction` com `onRowActivate`. O detalhe é uma linha de largura total; uma `DataGrid` dentro dele fica aninhada, sem rolagem própria, em quantos níveis houver. O estado do detalhe, por `state` e `setState`, e o das grades aninhadas sobrevivem à rolagem e a recolher. Parte `DataGrid.DetailLayout`, com conteúdo lateral ao lado ou em diálogo.
- `DataGrid`, colunas: menu de cada título para ordenar, filtrar, fixar à esquerda ou à direita, ajustar a largura ao conteúdo, mover e ocultar; borda do título que redimensiona, clique duplo que ajusta; arrastar o título move a coluna; `Ctrl+Enter` abre o menu e `Ctrl+Shift` com as setas move. Colunas fixas dos dois lados, com a divisa só quando há conteúdo rolado por baixo. Fatia `columnState`, com `defaultColumnState` e `onColumnStateChange`, que entra no retrato; `pinned` na coluna.
- `DataGrid`, grupos de cabeçalho: um item de `columns` com `children` é um grupo, em quantos níveis houver, desenhado em caixas acima dos títulos. Com `collapsible`, a seta do grupo esconde as colunas marcadas com `hideWhenCollapsed`, e o grupo recolhido entra em `columnState`. A coluna só se move dentro do próprio grupo. Tipos `DataGridColumnGroup` e `DataGridColumnDefinition`.
- `DataGrid`, menu da tabela: ícone de ajustes na ponta direita da barra, com os submenus Colunas e Densidade, expandir 10 linhas e recolher todas, Exportar, limpar filtros, tela cheia e restaurar o padrão. Densidade pelo trio `density`, `defaultDensity` e `onDensityChange`, no retrato. A célula com texto cortado mostra o texto inteiro ao passar o ponteiro.
- `DataGrid`, filtros: funil no título das colunas que filtram, que abre o filtro do tipo num painel: texto, número, data, booleano e conjunto de valores com busca, até duas condições por coluna, combinadas por E ou OU. `Alt+↓` no título abre o filtro, e o menu da coluna também. Fatia `filter`, com `defaultFilter` e `onFilterChange`: condições em grupos E/OU, serializáveis, no retrato e na consulta do servidor. `filterApplyMode="button"` só filtra no Aplicar. Na coluna, `filter` escolhe o tipo ou tira o funil, `filterOperators` troca os operadores e `filterOptions` dá os valores do conjunto no servidor. Operadores de fábrica em `dataGridFilterOperators`. A grade vazia por filtro oferece limpar. Tipos `DataGridFilter`, `DataGridFilterCondition`, `DataGridFilterKind`, `DataGridFilterLogic`, `DataGridFilterOperand`, `DataGridFilterOperator` e `DataGridFilterApplyMode`.
- `DataGrid`, sumarização: `summary` na coluna, `'sum'`, `'avg'`, `'count'`, `'min'`, `'max'` ou um agregador próprio, desenha a linha de totais presa ao rodapé, sobre as linhas filtradas de todas as páginas, alcançada pelo teclado. No servidor, a consulta traz `summaries` e `summaryValues` recebe a resposta. Agregadores de fábrica em `dataGridAggregators`. Tipos `DataGridAggregator` e `DataGridAggregatorId`.
- `DataGrid`, árvore: `getChildren` põe os filhos de cada linha na mesma grade, recuados, com `aria-level`, `aria-posinset` e `aria-setsize`, abertos e recolhidos pelo mesmo `expandedIds` do detalhe. A busca e o filtro mantêm o caminho até quem atende; a ordem vale entre irmãos; a paginação e o total são pelas raízes. Filhos `undefined` ainda não carregaram: com `rowHasChildren`, a linha aberta fica em carga até o produto trazê-los. Não se combina com `renderDetail`.
- `DataGrid`, exportação: o menu da tabela exporta as colunas na ordem da tela e as linhas filtradas na ordem atual, com os totais, ou só as selecionadas, ou só a página. O CSV vem no núcleo, `dataGridCsvExporter`, em UTF-8 com BOM e separador `;`; na árvore, com os ramos abertos e o nível na primeira coluna. Outros formatos entram por `exporters`, cada um um `{ id, label, export(model) }` que recebe o modelo com o texto exibido e o valor cru de cada célula. Tipos `DataGridExporter`, `DataGridExportModel`, `DataGridExportScope`, `DataGridExportColumn`, `DataGridExportRow` e `DataGridExportCell`.
- `Menu`: submenu, pelo `items` no próprio item. Abre ao lado, pela seta para a direita, pelo Enter ou ao passar o ponteiro, e a seta para a esquerda ou o Esc voltam ao item pai.
- `Pagination`: seletor de itens por página, com `pageSizeOptions` e o trio `pageSize`, `defaultPageSize` e `onPageSizeChange`. Ao trocar o tamanho, a página passa à que contém o primeiro item da atual. Com o seletor, o componente fica na tela mesmo com uma página só.
- `Pagination`: `showFirstLast`, os passos para a primeira e a última página.
- Ícones curados `IconSliders`, `IconChevronBarLeft` e `IconChevronBarRight`.
- `ChartArea` e `ChartLine`: `showGrid`, como no `ChartTimeline`; `false` tira as linhas de referência e a do zero. O `CardMetric.Chart` desenha sem elas.
- `ChartTooltip`: `total: false` na coluna calculada deixa a linha de total sem ela, como o percentual de uma soma com negativos.
- `CardMetric`, o cartão de um indicador. O produto o monta com o `Card.Header` e as partes `CardMetric.Body`, `CardMetric.Value`, `CardMetric.Trend`, `CardMetric.Bar` e `CardMetric.Chart`, e põe no cabeçalho as ações que quiser.
  - `onActivate` cobre o cartão com um botão nomeado "Abrir detalhes de" e o título, abaixo dos controles de dentro: o clique num controle não abre o detalhe.
  - `loading`, `updating` e `error` chegam às partes: esqueleto em cada uma, a linha de atualização no topo, ou a mensagem no lugar do valor.
  - `Value` desce na escala tipográfica oficial até o valor caber inteiro, sem breakpoint próprio. Com `formatTooltipValue`, o valor que aparece pode sair compacto, e o exato vai para o balão e para a impressão.
  - `Trend` mostra a primeira comparação no selo e todas no balão, com a cor pelo sinal e pela `polarity`. `change` é fração, a unidade do `formatPercent`.
  - `Bar` mostra a composição de um total, horizontal ou vertical, com `palette`, `paletteOrder` e o agrupamento dos positivos pequenos no balão. O negativo ocupa a magnitude, tracejado.
  - `Chart` desenha área ou linha sem eixos no espaço que sobra no cartão, com `showTooltip` e `onPointClick` do gráfico.
  - `Body` com `orientation="horizontal"` põe as partes lado a lado.
- `Card`: `size="sm"`, com menos respiro, o título até a terceira linha e a descrição até a segunda, em largura inteira e abaixo do `trailing`.
- `Card.Header`: `trailingWhenNarrow`, para o `trailing` que não cabe ao lado do título numa linha. `keep`, o padrão, mantém a disposição de sempre; `wrap` o desce para baixo do título; `hide` o esconde também do leitor de tela e do Tab, e por isso serve só a informação repetida em outro lugar, nunca à única via de uma ação.
- As partes do `Card` aceitam as propriedades nativas, o `ref` e a `className`, como pede a convenção de API.

### Alterado

- `Pagination`: `pageCount` deixa de ser obrigatório; sem ele, o total de páginas sai de `totalItems` e do tamanho da página.
- Os formatadores de número, moeda, percentual, data e hora reaproveitam o `Intl` de cada localidade e opção, em vez de montar um a cada chamada.

## [0.4.0] — 2026-10-28

### Adicionado

- Paletas de marca: `data-palette="blue"` e `data-palette="purple"` trocam a identidade em qualquer elemento, inclusive numa subárvore. O laranja continua o padrão.
- `createPalette(cor, { onSolid })`: paleta própria de um produto, gerada e medida a partir de uma cor, para espalhar num elemento. Recusa a cor que mede menos de 1,5:1 contra a superfície clara, com o tom aceito mais próximo na mensagem.
- Token `--pl-color-primary-strong`, o traço da cor primária: texto, borda de seleção, anel de foco e aba ativa, a 4,5:1 sobre a superfície.
- Gráficos: `palette`, uma lista de cores em rotação ou `{ base }`, que gera os tons da cor base. Tipo `ChartPalette`.
- Clique na marca em todos os gráficos de dados, menos o `ChartGauge`, que mostra um valor só: `onBarClick` no `ChartBar`; `onPointClick` no `ChartLine`, no `ChartArea` e no `ChartScatter`; `onSliceClick` no `ChartPie` e no `ChartDonut`; `onMarkClick` no `ChartCombo`, para barras e pontos; `onTrackClick` no `ChartRadial`; `onNodeClick` no `ChartTreemap` e no `ChartSunburst`, com o caminho até o nó; `onFlowClick` no `ChartSankey`; e `onStepClick` no `ChartWaterfall`. Com ele, as marcas viram botões com uma parada de tabulação só, setas entre categorias e séries, `Home` e `End` nas pontas e `Enter` ou `Espaço` para ativar, e o balão abre no foco do teclado. Na linha e na área, o clique na faixa vale pelo ponto mais próximo. Tipos `ChartMarkClick` e `ChartScatterPointClick`.
- `ChartSankey`: `onNodeClick`, o clique no nó, com o rótulo e o total que passa por ele. Os nós ficam numa linha abaixo das ligações, alcançada pelas setas verticais. Tipo `ChartSankeyNodeClick`.
- `ChartPie` e `ChartDonut`: a fatia que reúne as pequenas traz em `grouped` as fatias reunidas, para o clique em "Outros" saber o que ela contém.

### Alterado

- Convenção de API (`CONTRIBUTING.md` §10). Os nomes antigos continuam aceitos, marcados como obsoletos, até a versão menor seguinte:
  - `Accordion`: `onExpandedKeysChange` completa o trio com `expandedKeys` e `defaultExpandedKeys`; `onExpandedChange` fica obsoleto.
  - `List`: `onValueChange` completa o trio com `value` e `defaultValue`; `onSelectionChange` fica obsoleto.
  - `SortableList` e `Tabs`: `onSelectedKeyChange` completa o trio com `selectedKey` e `defaultSelectedKey`; `onSelectionChange` fica obsoleto.
  - `Table`: `onSelectedIdsChange` completa o trio com `selectedIds` e `defaultSelectedIds`; `onSelectionChange` fica obsoleto.
  - `Tag` e `ButtonTile`: `defaultSelected` para o modo não controlado; viram botão de alternar com `selected`, `defaultSelected` ou `onSelectedChange`. O `ButtonTile` ganha também `onSelectedChange`.
  - `Steps`: `current` deixa de ser obrigatório; entram `defaultCurrent` e `onCurrentChange`, e `onStepChange` fica obsoleto. Sem etapa informada, começa na primeira.
  - `Pagination`: `defaultPage` para o modo não controlado; `page` e `onPageChange` deixam de ser obrigatórios.
  - `Dialog`, `Drawer` e `Popover`: `open` deixa de ser obrigatório; entram `defaultOpen` e `onOpenChange(open)`. `onClose` fica obsoleto e continua chamado ao fechar.
  - `Tooltip`: `defaultOpen`, quando o gatilho é filho.
  - `ChartMap`: `defaultHiddenClasses`, e `defaultSelectedRegion` com `onSelectedRegionChange` para a região escolhida; o clique escolhe a região e, na já escolhida, desfaz a escolha, quando o mapa usa seleção.
  - `InputText` e `Textarea` ganham `onValueChange(value)`; `Checkbox` e `Switch`, `onCheckedChange(checked)`, ao lado do `onChange` nativo.
  - `Badge`: tons `neutral`, `info`, `success`, `warning` e `danger`; `ok` e `warn` ficam obsoletos. O `primary` vira `variant="brand"`, a cor da marca, que ignora o tom; `tone="primary"` fica obsoleto. Tipo `BadgeVariant`.
  - Tamanho `lg`, de 56px, em `InputPassword`, `Textarea`, `Select`, `ComboBox`, `DatePicker`, `DateTimePicker`, `TimePicker` e `ColorPicker`; no `SegmentedControl`, o `lg` tem os 40px do `Button` lg. Tipo `InputPasswordSize`.
  - `ref` no tipo de `Avatar`, `Badge`, `Tag`, `Alert`, `Skeleton`, `Spinner` e `Label`. O `ToastRegion` passa a receber as propriedades nativas, o `ref` e a `className`; tipo `ToastRegionProps`.
- Formatadores em inglês: `formatCurrency`, `formatNumber`, `formatPercent`, `formatDate`, `formatTime`, `formatDuration` e `formatFileSize`, com as opções `currency`, `decimals`, `compact`, `locale`, `format` (`'short' | 'long' | 'numeric'`) e `seconds`. A sigla compacta passa de `'sigla'` a `'symbol'`. Tipos `CompactNotation`, `FormatCurrencyOptions`, `FormatDateOptions`, `FormatFileSizeOptions`, `FormatNumberOptions`, `FormatPercentOptions` e `FormatTimeOptions`. Os nomes em português — `formatarMoeda` e os demais, com os tipos `Compacto` e `OpcoesDe*` — ficam obsoletos: continuam funcionando, com as opções em português, até a versão menor seguinte.
- No tema claro, o traço do laranja passa do `orange.50` (3,03:1) ao `orange.70` (5,38:1) em links, abas, foco e bordas de seleção. O preenchimento continua o `orange.50`.
- No tema escuro, a cor primária desce ao passo 40 da paleta, e o texto sobre ela passa a preto. O container e a linha primários passam a ser misturas da paleta com a superfície.
- A borda no hover e o halo de foco dos campos derivam do traço primário.

### Corrigido

- `ChartHeatmap` com `squareCells`: o ângulo dos rótulos de coluna sai da coluna desenhada. Quando a altura manda, a coluna é mais estreita que a largura útil, e os rótulos se sobrepunham.
- Escala de cor com um valor só, e esse valor zero: a célula fica no passo mais claro, e não no meio da rampa.

## [0.3.0] — 2026-10-28

### Incompatível

- `ChartHeatmap`: a célula com `value: null` passa a ser hachurada, como no `ChartMap`; o cinza liso continua com `noDataStyle="neutral"`.
- `ChartHeatmap`: o cruzamento que não está em `cells` fica em branco, sem célula, sem foco e fora da contagem de sem dado. Antes ele era desenhado como sem dado.
- `ChartHeatmap`: a escala sequencial de valores não negativos, sem `domain`, parte do zero, e não mais do menor valor.
- `Button` e `ButtonIcon` passam à escala compacta, em degraus de 4px: `sm` de 28 para 32px, `md` de 42 para 36px e `lg` de 48 para 40px, todos com fonte de 14px. O `sm` usava 12px e o `lg`, 16px.
- `--pl-control-height-md` passa de 42 para 36px, e os campos médios acompanham: `InputText` e os demais montados no `Field`, `Select`, `ComboBox`, `InputPassword`, `DatePicker`, `TimePicker` e `DateTimePicker`.
- `SegmentedControl` passa de 34 para 32px no `sm` e de 42 para 36px no `md`.
- `FileUpload`: a zona de envio traz o ícone solto, sem caixa, o texto e as restrições em cima e o botão embaixo, agora "Escolher do computador". Antes, o botão ficava na frase, depois de "ou".

### Adicionado

- `ChartHeatmap`: `xAxisPosition` (`'bottom' | 'top'`), `squareCells`, `highlight` (`'cell' | 'rowColumn'`) e `noDataStyle`.
- `ChartHeatmap`: o botão "Ver como tabela", que troca o desenho por uma tabela de linhas por colunas.
- `ChartHeatmap`: `Ctrl+Home` e `Ctrl+End` vão aos cantos da grade, e as setas saltam os cruzamentos em branco.
- `ChartHeatmap`: em desenvolvimento, aviso no console para célula repetida ou fora de `xCategories` e `yCategories`.
- `ChartTooltip`: `anchor`, ponto fixo do balão, usado para abri-lo no foco do teclado.
- Tipos `AxisPosition`, `ChartHeatmapHighlight` e `NoDataStyle`.
- `Button` e `ButtonIcon`: variante `dangerGhost`, a destrutiva discreta, com o texto e o ícone em vermelho e o fundo vermelho suave sob o ponteiro, para excluir dentro de linhas, listas e barras.

### Corrigido

- `ChartHeatmap`: o valor escrito na escala contínua e nas faixas de cor própria ficava abaixo de 4,5:1 em parte dos tons; agora leva a cor do texto do tema com halo da superfície. Nas faixas da rampa padrão, segue o preto e o branco medidos por passo.
- `ChartHeatmap`: o balão abre na célula sem dado e no foco do teclado.
- `ChartHeatmap`: `onHoverCell` não recebe mais `null` entre uma seta e outra, e o balão não pisca ao cruzar o vão entre as células.
- `ChartHeatmap`: o vão entre células cai para 1 px quando a célula tem menos de 14 px.
- Os campos pequenos mediam 36px apesar do token de 32px: o respiro vertical era escrito à parte e vencia o `min-height`. O respiro dos campos e do `Button` `sm` e `md` passa a sair do token.
- O botão do calendário e o do horário empurravam a caixa do `DatePicker`, do `TimePicker` e do `DateTimePicker` pequenos; agora ocupam a altura da caixa.
- O pacote publicado é o mesmo que passou pelas conferências da publicação: o fluxo empacota o build conferido e publica esse arquivo, em vez de reconstruir o pacote no momento de publicar.

## [0.2.7] — 2026-10-27

### Adicionado

- `ChartHeatmap`, matriz de calor de duas categorias, com escala sequencial, divergente ou por faixas, valor na célula quando cabe e células clicáveis percorridas pelas setas.
- `ChartColorScale` e `ChartColorCategory`, a escala de cor antes exclusiva do `ChartMap`, agora compartilhada.

### Alterado

- `ChartMapColorScale` e `ChartMapCategory` passam a apelidos obsoletos de `ChartColorScale` e `ChartColorCategory`, e saem na 0.4.0.

## [0.2.6] — 2026-10-27

### Adicionado

- Os quinze gráficos aceitam as propriedades nativas da figura (`className`, `style`, `id`, `aria-*`) e o `ref`, e ganham `hideTitle`, que deixa o título só para o leitor de tela. O tipo `ChartRootProps` é exportado.
- Os módulos que usam hook, contexto ou portal saem com `'use client'`, para importar a biblioteca num Server Component do Next.

### Alterado

- Hover e foco dos controles deixam de parecer iguais: o hover usa uma borda mais suave, `--pl-control-border-hover`, e o halo do foco, `--pl-control-focus-halo`, fica mais visível. Com o ponteiro sobre um campo focado, o foco prevalece.
- O pacote passa de `UNLICENSED` para licença proprietária, descrita em `LICENSE`: o uso fica restrito aos produtos da Plenustech.
- O pacote publicado leva o `CHANGELOG.md`.

### Corrigido

- `@types/d3-geo` e `@types/d3-hierarchy` passam a dependências: as declarações públicas os importam, e o consumidor com TypeScript estrito não os achava.
- A coluna de seleção única da `Table` tem nome no cabeçalho, para o leitor de tela.
- O aviso da licença MIT do Bootstrap Icons volta a acompanhar o pacote, no `LICENSE`. O build retirava o comentário que o carregava.

## [0.2.5] — 2026-10-18

> Publicada como correção, embora traga mudança incompatível. Anterior à política de versão.

### Incompatível

- `TooltipProps` passou de interface a união de tipos, com filho ou com âncora. Quem declarava `interface X extends TooltipProps` passa a usar `type X = TooltipProps & {...}`.

### Adicionado

- Suíte completa de ícones, com os 2.050 desenhos do Bootstrap Icons 1.11.3, no subcaminho `@plenustech/design-system/icons`.
- Realce de Delphi no `CodeBlock`.
- `Tooltip` controlado, com `open` e `onOpenChange`, e `anchorRef` para ancorar fora do filho.
- Opção do `Select` com `description` e `icon`.
- `Pagination` com `totalItems` e `pageSize`, que mostram o intervalo e o total; `formatRange` troca o texto.
- `InputText` e `Field` no tamanho `lg`, pelo token `--pl-control-height-lg`.
- `Timeline` com `size="sm"`.

### Corrigido

- `Menu` converte o atalho escrito no nome das teclas que `aria-keyshortcuts` pede.
- `Toolbar` ancorada acompanha a rolagem de qualquer ancestral e a mudança de tamanho da âncora.
- `ButtonTile` `sm` não quebra mais a palavra no meio.

## [0.2.4] — 2026-10-18

> Publicada como correção, embora traga mudança incompatível. Anterior à política de versão.

### Incompatível

- `DialogProps` passou de interface a união de tipos, para exigir `aria-label` sem `title`. Quem declarava `interface X extends DialogProps` passa a usar `type X = DialogProps & {...}`.

### Adicionado

- `ChartTimeline`, `ChartMap` e `ChartGauge`, com os tokens das escalas de valor e a dependência `d3-geo`.
- Formatador `formatarDuracao`.
- `TabsNav`, para abas que são endereços.
- `Dialog` sem `title`, sem cabeçalho.
- Opção do `ComboBox` com `description`, `icon` e `group`.

## [0.2.3] — 2026-10-18

> Publicada como correção, embora traga mudanças incompatíveis. Anterior à política de versão.

### Incompatível

- `showDots` e `showDataLabels` deixam de ser booleanos e passam a `'visible' | 'hidden' | 'onHover'`, com padrão `'onHover'` nos pontos, `'hidden'` nos rótulos e `'visible'` na cascata.
- O `ChartTooltip` vem integrado nos gráficos com costura, ligado por `showTooltip`. Quem monta o próprio balão em volta do gráfico passa `showTooltip={false}`.
- O eixo `onHover` deixa de reservar a calha: o gráfico ocupa o espaço todo e encolhe quando o eixo entra.

### Adicionado

- `Tag`, `SegmentedControl`, `Drawer`, `Toast`, `Skeleton`, `Steps`, `SkipLink`, `ButtonTile`, `Toolbar`, `CheckboxGroup`, `ColorPicker`, `FileUpload`, `Timeline` e `SortableList`.
- Ícones de interface geral e do editor.
- Balão nos doze gráficos e `formatTooltipValue`.
- `compacto: 'sigla'` em `formatarNumero` e `formatarMoeda`.
- `InputText` com `icon`; `Field` entrega a `className` com o visual dos campos.
- `Accordion` com `headingLevel`; `Menu` com `icon`, `shortcut`, `tone="danger"`, `checked` e seções; `Tabs` com `fitted` e `fillHeight`.
- Tokens `--pl-control-height-sm` e `--pl-control-height-md`.

### Corrigido

- A última série desligada pela legenda sai encolhendo, sem esticar para fora do gráfico.
- Pontos e rótulos legíveis sobre a área empilhada, e rótulos de séries vizinhas que não se atropelam.

## [0.2.2] — 2026-10-18

> Publicada como correção, embora traga mudanças incompatíveis. Anterior à política de versão.

### Incompatível

- `Table.Body` troca `empty` por `emptyTitle` e `emptyDescription`, e o vazio aparece mesmo sem eles.
- O `Badge` passa de 14px a 12px.
- O texto da `Table` sai da fonte mono para a Montserrat.

### Adicionado

- `ButtonIcon`, `CodeBlock` e `EmptyState`.

### Alterado

- O pacote sai com um módulo por arquivo. Quem importa pelo nome do pacote não percebe a troca; o caminho direto para `dist/plenus-design-system.es.js` deixa de existir.
- `Dialog` redesenhado, com cabeçalho e rodapé fixos e ícone opcional.
- `Accordion` troca o mais e o menos pelo chevron.

## [0.2.1] — 2026-10-18

> Publicada como correção, embora traga mudanças incompatíveis. Anterior à política de versão.

### Incompatível

- A `Table` `md` passou de 72px para 60px por linha, e a `sm` de 64px para 48px.
- O item de `Table.Body` precisa ter `id`.
- `ComboBoxProps` passou de interface a união de `ComboBoxSingleProps` e `ComboBoxMultipleProps`.
- O `role` do `Dialog` só aceita `dialog` e `alertdialog`.
- Os nomes acessíveis da `Pagination` e do `Breadcrumb` ganharam acento; teste que os procura sem acento deixa de achar.

### Adicionado

- `ComboBox` com `selectionMode="multiple"`.
- `Pagination` com `disabled`.
- `Dialog` com `role="alertdialog"`.
- `label` do `Checkbox` opcional e aceitando conteúdo.

### Corrigido

- `Menu` aberto na primeira renderização não quebra mais no servidor.
- Painéis de `Select`, `ComboBox` e seletores de data e hora legíveis e operáveis dentro do `Dialog`.
- Erro de campo anunciado quando aparece.
- Linha da `Table` chaveada pelo `id`, sem devolver o foco à linha errada depois de reordenar.

## [0.2.0] — 2026-09-28

### Incompatível

- `DatePicker`, `TimePicker` e `DateTimePicker` recebem e emitem texto ISO, e não os tipos do `@internationalized/date`; sem valor, emitem `null`, e não `undefined`.
- `Popover` não prende mais o foco, e o clique no gatilho é do consumidor.
- As propriedades nativas do `Progress` vão ao elemento de fora, o `progressbar`.
- O `Button` médio passou de 39px para 42px; os seletores passaram à altura e ao raio do `InputText`.
- Na `Table`, a linha não tem `aria-selected`, os breakpoints de `hideBelow` passaram a 900, 1180 e 1280, e os controles de seleção ganharam o visual do sistema.
- Passos da `Pagination` e dias indisponíveis do calendário usam `aria-disabled`, e não `disabled`.
- `Select`, `ComboBox` e seletores obrigatórios barram o envio vazio.
- Gráficos: rótulo preto sobre cores claras, eixo direito do `ChartCombo` alinhado no zero, `<title>` de volta em sete gráficos, total na barra empilhada e centro reservado no `ChartRadial`.

### Removido

- `logScale` e `timeScale`.

## [0.1.2] — 2026-09-25

### Adicionado

- Publicação automática no npm ao empurrar uma tag de versão.

## [0.1.1] — 2026-09-25

Primeira versão publicada no npm: componentes de ações, formulários, exibição de dados, feedback, navegação e sobreposições; a família de gráficos; tokens, temas claro e escuro, formatadores e ícones.

## [0.1.0] — 2026-09-19

Base conceitual e documentação normativa. Não publicada.
