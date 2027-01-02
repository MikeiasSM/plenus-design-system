import type { Pagina } from './estrutura/tipos';

export interface ComponenteDoCatalogo {
  /** O que vai entre as chaves do `import`, quando nao e so o nome. */
  importa?: string;
  nome: string;
  pagina?: Pagina;
  papel: string;
  previsto?: boolean;
}

export interface Familia {
  componentes: readonly ComponenteDoCatalogo[];
  nome: string;
}

// A pagina de cada componente vive em `paginas/<Nome>.tsx` e entra aqui pelo nome do arquivo.
const paginas = import.meta.glob<Pagina>('./paginas/*.tsx', { eager: true, import: 'pagina' });

function componente(nome: string, papel: string, extra: Omit<ComponenteDoCatalogo, 'nome' | 'papel'> = {}) {
  return { nome, papel, pagina: paginas[`./paginas/${nome}.tsx`], ...extra };
}

/** O trecho de endereco de uma familia: sem acento nem espaco, como `listagem-e-escolha`. */
export function idDaFamilia(nome: string) {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}

/** As familias de componentes e os papeis de `COMPONENTS-CATALOG.md`, na mesma ordem. */
export const familias: readonly Familia[] = [
  {
    nome: 'Ações',
    componentes: [
      componente('Button', 'Aciona uma operação.'),
      componente('ButtonIcon', 'Aciona uma operação representada só por ícone.'),
      componente('SplitButton', 'Ação principal à vista, com as variações dela num menu colado ao lado.'),
      componente('ButtonTile', 'Ação em ladrilho, com ícone acima do nome, para paletas de inserção.'),
      componente('Toolbar', 'Agrupa controles de uma mesma superfície, com navegação por setas.'),
    ],
  },
  {
    nome: 'Formulários',
    componentes: [
      componente('Field', 'Cromo de campo: rótulo, ajuda, erro, contador e a fiação entre eles.'),
      componente('Label', 'Rótulo associado a um controle.'),
      componente('InputText', 'Entrada de texto de linha única.'),
      componente('InputNumber', 'Entrada numérica, inteira ou decimal.'),
      componente('InputPassword', 'Entrada de senha, com revelação explícita.'),
      componente('PinInput', 'Código de verificação em caixas, digitado ou colado de uma vez.'),
      componente('InputCurrency', 'Entrada monetária.'),
      componente('Textarea', 'Entrada de texto de múltiplas linhas.'),
      componente('Checkbox', 'Escolha binária independente.'),
      componente('CheckboxGroup', 'Escolha múltipla entre opções sempre visíveis.', {
        importa: 'CheckboxGroup, Checkbox',
      }),
      componente('RadioGroup', 'Escolha única entre opções sempre visíveis.', { importa: 'RadioGroup, Radio' }),
      componente(
        'Rating',
        'Avaliação em estrelas: a exibição de uma nota, com meia estrela e contagem, e a entrada num formulário.',
      ),
      componente('Switch', 'Alternância de um estado ativo.'),
      componente('SegmentedControl', 'Escolha única entre poucos segmentos lado a lado.'),
      componente('Slider', 'Ajuste de um valor num intervalo, por arrasto ou teclado.'),
      componente('RangeSlider', 'Ajuste de uma faixa com dois polegares, que não se cruzam.'),
      componente('DatePicker', 'Entrada de data, digitada ou escolhida em calendário.'),
      componente(
        'DatePickerRange',
        'Escolha de um intervalo de datas em calendário, com atalhos definidos pelo produto.',
      ),
      componente(
        'Calendar',
        'Calendário solto na página, para ver a disponibilidade e escolher uma data ou um intervalo.',
      ),
      componente('TimePicker', 'Entrada de hora.'),
      componente('DateTimePicker', 'Entrada de data e hora combinadas.'),
      componente(
        'ColorField',
        'Cor livre: código hexadecimal, amostras sugeridas pelo produto e conta-gotas onde o navegador tiver.',
      ),
      componente('ColorPicker', 'Escolha de cor entre amostras definidas pelo produto.'),
      componente('FileUpload', 'Seleção de arquivos, por clique ou arrasto, com a lista dos envios.'),
      componente('FieldRow', 'Linha de ajuste: rótulo e explicação de um lado, o controle do outro.'),
      componente('SaveBar', 'Barra de alterações não salvas, com descartar e salvar.'),
      componente('SaveStatus', 'Texto curto da situação do salvamento, com o indicador do estado.'),
    ],
  },
  {
    nome: 'Listagem e escolha',
    componentes: [
      componente('Select', 'Campo de escolha única a partir de uma lista curta.'),
      componente('ComboBox', 'Campo de listagem completo, com busca e seleção simples ou múltipla.'),
      componente('List', 'Listagem visível na própria interface, com busca e seleção opcionais.'),
    ],
  },
  {
    nome: 'Dados',
    componentes: [
      componente('Avatar', 'Representação visual de uma pessoa ou entidade.'),
      componente('AvatarItem', 'Avatar ao lado de um título e uma descrição, numa linha que não estoura a largura.'),
      componente('AvatarGroup', 'Avatares sobrepostos de quem participa, com o "+N" dos que não couberam.'),
      componente('Card', 'Superfície que agrupa conteúdo, com cabeçalho, rodapé e imagem próprios.'),
      componente(
        'CardMetric',
        'Indicador num cartão: valor, tendência, composição ou evolução, com ativação para o detalhe.',
      ),
      componente('Badge', 'Rótulo curto de estado ou categoria.'),
      componente('IconTile', 'Ladrilho tonal de ícone, decorativo, em seis tons e três tamanhos.'),
      componente(
        'FilePreview',
        'Quadro de prévia de arquivo: imagem ou pôster, ícone de reserva, play no vídeo, estado em borda e ícone, progresso e selo.',
      ),
      componente('Tag', 'Etiqueta operada: removível, como o filtro ativo, ou de alternar.'),
      componente('Kbd', 'Tecla ou combinação de teclas, no texto, na dica, no botão ou no menu.', {
        importa: 'Kbd, formatShortcut',
      }),
      componente('Accordion', 'Seções expansíveis de conteúdo.'),
      componente('CodeBlock', 'Trecho de código para leitura, com cópia, numeração e destaque de linhas.'),
      componente(
        'CopyField',
        'Valor copiável: rótulo, valor em fonte mono, "Copiar" e, se pedido, o valor oculto com "Mostrar".',
      ),
      componente('Timeline', 'Histórico de estados de um registro, com datas e o estado atual destacado.'),
      componente('ActivityFeed', 'Registro do que aconteceu, do mais recente ao mais antigo, com comentários.'),
      componente('NumberedList', 'Sequência numerada de passos que explica como algo funciona, sem etapa atual.'),
      componente(
        'SortableList',
        'Lista reordenável por arrasto ou teclado, plana ou em árvore, com seleção de um item.',
      ),
      componente('DescriptionList', 'Pares de termo e descrição, empilhados ou em linha, com destaque para o total.'),
      componente('Table', 'Tabela básica, em HTML semântico.'),
      componente('DataGrid', 'Grade completa, com ordenação, paginação, seleção e virtualização.'),
    ],
  },
  {
    nome: 'Gráficos',
    componentes: [
      componente('ChartBar', 'Comparação por categoria, em barras verticais ou horizontais.'),
      componente('ChartLine', 'Evolução de uma medida ao longo do tempo.'),
      componente('ChartArea', 'Evolução com ênfase no volume acumulado.'),
      componente('ChartCombo', 'Duas leituras da mesma categoria, em barras e linhas.'),
      componente('ChartPie', 'Composição de um total em partes.'),
      componente('ChartDonut', 'Composição de um total, com o valor central em destaque.'),
      componente('ChartWaterfall', 'Formação de um resultado, passo a passo.'),
      componente('ChartRadial', 'Progresso de uma ou mais medidas contra a sua meta.'),
      componente('ChartScatter', 'Relação entre duas medidas numéricas.'),
      componente('ChartTreemap', 'Composição hierárquica por área.'),
      componente('ChartSunburst', 'Composição hierárquica por anéis concêntricos.'),
      componente('ChartSankey', 'Fluxo entre origens e destinos.'),
      componente(
        'ChartTimeline',
        'Intervalos de tempo dispostos em linhas, como a jornada de cada dia ou as tarefas de um projeto.',
      ),
      componente('ChartHeatmap', 'Uma medida no cruzamento de duas categorias, pintada pela cor.'),
      componente(
        'ChartMap',
        'Regiões pintadas pelo valor e marcadores por coordenada, sobre a geometria que o produto fornece.',
      ),
      componente('ChartGauge', 'Um valor numa escala com faixas de significado, como o atingimento de uma meta.'),
      componente('ChartBullet', 'Um valor numa escala em linha reta, com faixas de significado e a meta.'),
      componente('Sparkline', 'Tendência compacta ao lado de um número, sem eixo, numa linha de texto.'),
      componente('ChartTooltip', 'Leitura das medidas sob o ponteiro, em lista.'),
    ],
  },
  {
    nome: 'Feedback',
    componentes: [
      componente('Alert', 'Mensagem de estado dirigida ao usuário.'),
      componente('Progress', 'Progresso de uma operação, determinado ou não.'),
      componente('Meter', 'Medida dentro de uma faixa conhecida, com o tom pela faixa em que o valor cai.'),
      componente('Spinner', 'Indicação de atividade em curso.'),
      componente(
        'EmptyState',
        'Ocupa o lugar do conteúdo que não há: sem registros, sem resultado ou falha ao carregar.',
      ),
      componente('Skeleton', 'Lugar de um conteúdo que ainda carrega, na forma do que vai chegar.'),
      componente('Toast', 'Aviso flutuante sobre uma operação que acabou de acontecer.', {
        importa: 'ToastProvider, ToastRegion, showToast, useToast',
      }),
    ],
  },
  {
    nome: 'Navegação',
    componentes: [
      componente('Breadcrumb', 'Caminho percorrido até a posição atual.'),
      componente('PageHeader', 'Cabeçalho de página: título, descrição, selos de situação e ações.', {
        importa: 'PageHeader',
      }),
      componente('Pagination', 'Navegação entre páginas de um conjunto.'),
      componente('Tabs', 'Alternância entre painéis de conteúdo.'),
      componente(
        'TabsNav',
        'Faixa de abas em que cada aba é um endereço, ou uma seção da página que a barra acompanha.',
      ),
      componente('Steps', 'Etapas de um processo, com a atual destacada e as anteriores concluídas.'),
      componente('AppShell', 'Moldura de tela em camadas: a navegação da Sidebar e a página.'),
      componente(
        'Sidebar',
        'Navegação da aplicação: trilho de módulos, submenu do módulo com grupos e níveis, conta e gaveta no celular.',
      ),
      componente('LinkList', 'Lista de links em que cada item leva a uma página, em linhas ou em grade.'),
    ],
  },
  {
    nome: 'Sobreposições',
    componentes: [
      componente('Dialog', 'Interação modal que interrompe o fluxo.'),
      componente('Drawer', 'Painel modal preso à lateral da tela.'),
      componente('SidePanel', 'Painel não modal ao lado do conteúdo, de qualquer lado, que empurra a página.'),
      componente('Popover', 'Conteúdo ancorado a um gatilho, sem bloquear a página.'),
      componente('Tooltip', 'Descrição curta de um elemento, exibida no ponteiro ou no foco.'),
      componente('Menu', 'Lista de ações disparada por um gatilho.'),
      componente('CommandPalette', 'Busca de comandos e páginas num diálogo, com teclado e atalho de abertura.'),
      componente('ContextMenu', 'As ações de um alvo no botão direito, na tecla de menu ou no toque longo.'),
      componente('Tour', 'Tour guiado de uma tela, em passos curtos que apontam seus elementos.', {
        importa: 'Tour, TourProvider, useTour',
      }),
    ],
  },
  {
    nome: 'Acessibilidade',
    componentes: [
      componente(
        'VisuallyHidden',
        'Acessibilidade: texto que só o leitor de tela lê, para dar nome ao que a tela mostra só por ícone, cor ou posição, como uma coluna de ações sem título.',
      ),
      componente('SkipLink', 'Atalho para o conteúdo principal, para quem navega por teclado.'),
    ],
  },
  {
    nome: 'Leiaute',
    componentes: [
      componente('Stack', 'Pilha flex que espaça os filhos num eixo.'),
      componente('Grid', 'Grade de colunas iguais que se ajusta à própria largura.'),
      componente('Container', 'Coluna de conteúdo centrada, com largura máxima.'),
      componente('Splitter', 'Painéis separados por divisórias arrastáveis, que a pessoa reparte.'),
    ],
  },
  {
    nome: 'Predefinições',
    componentes: [
      componente('AnnotatedSection', 'Seção com título e explicação num trilho à esquerda e o conteúdo à direita.'),
      componente('Columns', 'Conteúdo principal com uma coluna lateral ou com o índice da página.'),
    ],
  },
];

/** Paletas, ícones e tipografia: componentes que o Showcase mostra em Fundamentos, e não entre as famílias. */
export const fundamentos: Familia = {
  nome: 'Fundamentos',
  componentes: [
    componente(
      'Paletas',
      'Paletas de marca prontas e próprias, por data-palette e createPalette, e o esquema de cor, por useColorScheme.',
      { importa: 'createPalette' },
    ),
    componente('Icon', 'Biblioteca oficial de ícones do Design System.', { importa: 'IconSearch' }),
    componente('Text', 'Texto com papel tipográfico e tom, em uma linha ou truncado.'),
  ],
};

/** Toda página de componente, de qualquer família ou de Fundamentos. */
export const todasAsFamilias: readonly Familia[] = [...familias, fundamentos];
