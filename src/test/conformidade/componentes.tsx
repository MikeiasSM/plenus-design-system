import { useRef, type ReactElement, type RefCallback } from 'react';
import * as api from '../../index';

const {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconArrowDown,
  IconArrowUp,
  IconBold,
  IconCalendar,
  IconChartBar,
  IconCheck,
  IconCheckCircle,
  IconChevronBarLeft,
  IconChevronBarRight,
  IconChevronDown,
  IconChevronExpand,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconClock,
  IconClose,
  IconDesktop,
  IconDragHandle,
  IconExclamationCircle,
  IconExclamationTriangle,
  IconExternalLink,
  IconEye,
  IconFile,
  IconFilter,
  IconInfoCircle,
  IconItalic,
  IconLightning,
  IconLink,
  IconMinusCircle,
  IconMobile,
  IconMore,
  IconPencil,
  IconPlus,
  IconPlusCircle,
  IconQuestionCircle,
  IconRedo,
  IconSearch,
  IconSidebar,
  IconSliders,
  IconStar,
  IconStarFill,
  IconStructure,
  IconTablet,
  IconTrash,
  IconTrendDown,
  IconTrendUp,
  IconUndo,
  IconUpload,
  Accordion,
  ActivityFeed,
  Alert,
  AnnotatedSection,
  AppShell,
  Avatar,
  AvatarGroup,
  AvatarItem,
  Badge,
  Breadcrumb,
  Button,
  ButtonIcon,
  ButtonTile,
  Calendar,
  Card,
  CardMetric,
  ChartArea,
  ChartBar,
  ChartBullet,
  ChartCombo,
  ChartDonut,
  ChartGauge,
  ChartHeatmap,
  ChartLine,
  ChartMap,
  ChartPie,
  ChartRadial,
  ChartSankey,
  ChartScatter,
  ChartSunburst,
  ChartTimeline,
  ChartTooltip,
  ChartTreemap,
  ChartWaterfall,
  Checkbox,
  CommandPalette,
  CheckboxGroup,
  CodeBlock,
  ColorField,
  ColorPicker,
  ComboBox,
  Columns,
  Container,
  ContextMenu,
  CopyField,
  DataGrid,
  DatePicker,
  DatePickerRange,
  DateTimePicker,
  DescriptionList,
  Dialog,
  Drawer,
  EmptyState,
  Field,
  FieldRow,
  FilePreview,
  FileUpload,
  Grid,
  IconTile,
  InputCurrency,
  InputNumber,
  InputPassword,
  InputText,
  Kbd,
  Label,
  LinkList,
  List,
  Menu,
  Meter,
  NumberedList,
  PageHeader,
  Pagination,
  PinInput,
  Popover,
  Progress,
  RadioGroup,
  Radio,
  RangeSlider,
  Rating,
  SaveBar,
  SaveStatus,
  SegmentedControl,
  Select,
  Sidebar,
  SidebarProvider,
  SidePanel,
  SkipLink,
  Skeleton,
  Slider,
  SortableList,
  Sparkline,
  Spinner,
  SplitButton,
  Splitter,
  Stack,
  Steps,
  Switch,
  Table,
  Tabs,
  TabsNav,
  Tag,
  Text,
  Textarea,
  TimePicker,
  Timeline,
  ToastRegion,
  Toolbar,
  Tooltip,
  Tour,
  VisuallyHidden,
} = api;

export interface Extras {
  className?: string;
  ref?: RefCallback<Element>;
}

export interface Excecao {
  regra: string;
  tarefa: string;
  motivo: string;
}

export type Capacidade = 'ref' | 'className' | 'interativo';

export interface Entrada {
  render: (extras: Extras) => ReactElement;
  /** A ref chega ao elemento raiz do DOM. */
  ref?: boolean;
  /** `className` soma-se as classes proprias do elemento raiz. */
  className?: boolean;
  /** Entra na tabulacao: o primeiro Tab leva o foco para dentro do componente. */
  interativo?: boolean;
  /** Por que a capacidade e `false`, uma por capacidade. */
  semCapacidade?: Partial<Record<Capacidade, string>>;
  excecoes?: Excecao[];
}

const opcoes = [
  { label: 'Alfa', value: 'a' },
  { label: 'Beta', value: 'b' },
];
const categorias = ['jan', 'fev'];
const serie = [
  { label: 'Receita', values: [1, 2] },
  { label: 'Custo', values: [2, 1] },
];
const itens = [
  { label: 'Alfa', value: 1 },
  { label: 'Beta', value: 2 },
];
const quadrado = {
  features: [
    {
      geometry: {
        coordinates: [
          [
            [0, 0],
            [0, 10],
            [10, 10],
            [10, 0],
            [0, 0],
          ],
        ],
        type: 'Polygon' as const,
      },
      id: 'AA',
      properties: { name: 'Região' },
      type: 'Feature' as const,
    },
  ],
  type: 'FeatureCollection' as const,
};
const colunas = [
  { id: 'id', header: 'Nº' },
  { id: 'cliente', header: 'Cliente' },
];
const pedidos = [
  { id: 'P-1', cliente: 'Atacado Sul' },
  { id: 'P-2', cliente: 'Casa Norte' },
];
const nada = () => {};

function PopoverAberto(extras: Extras) {
  const gatilho = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button ref={gatilho} type="button">
        Abrir
      </button>
      <Popover open triggerRef={gatilho} {...extras}>
        Conteúdo
      </Popover>
    </>
  );
}

function TooltipAberto(extras: Extras) {
  const ancora = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button aria-describedby="dica" ref={ancora} type="button">
        Ancora
      </button>
      <Tooltip anchorRef={ancora} content="Dica" id="dica" open {...extras} />
    </>
  );
}

const Navegacao = (extras: Extras = {}) => (
  <Sidebar {...extras}>
    <Sidebar.Rail>
      <Sidebar.RailItem current href="/vendas" icon="V" label="Vendas" />
    </Sidebar.Rail>
    <Sidebar.Panel brand="Gestor" label="Vendas">
      <Sidebar.Item current href="/pedidos" label="Pedidos" />
    </Sidebar.Panel>
  </Sidebar>
);

const entradas = {
  Button: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Button {...e}>Salvar</Button>,
  },
  ButtonIcon: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ButtonIcon icon="+" label="Adicionar" {...e} />,
  },
  ButtonTile: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ButtonTile icon="+" label="Novo" {...e} />,
  },
  Toolbar: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Toolbar label="Formatação" {...e}>
        <Button>Negrito</Button>
        <Button>Itálico</Button>
      </Toolbar>
    ),
  },
  SplitButton: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <SplitButton items={[{ key: 'a', label: 'Outra ação' }]} label="Salvar" {...e} />,
  },
  Field: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Field label="Nome" {...e}>
        {(w) => <input aria-describedby={w.describedBy} className={w.className} id={w.id} />}
      </Field>
    ),
  },
  Label: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Label {...e}>Nome</Label>,
  },
  InputText: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <InputText label="Nome" {...e} />,
  },
  InputNumber: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <InputNumber label="Quantidade" {...e} />,
  },
  InputPassword: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <InputPassword label="Senha" {...e} />,
  },
  PinInput: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <PinInput label="Código" {...e} />,
  },
  InputCurrency: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <InputCurrency label="Valor" {...e} />,
  },
  Textarea: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Textarea label="Observação" {...e} />,
  },
  Checkbox: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Checkbox label="Aceito" {...e} />,
  },
  CheckboxGroup: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <CheckboxGroup label="Opções" {...e}>
        <Checkbox label="A" />
        <Checkbox label="B" />
      </CheckboxGroup>
    ),
  },
  ColorField: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ColorField label="Cor" {...e} />,
  },
  ColorPicker: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <ColorPicker
        label="Cor"
        options={[
          { color: '#ff0000', label: 'Vermelho', value: 'r' },
          { color: '#0000ff', label: 'Azul', value: 'b' },
        ]}
        {...e}
      />
    ),
  },
  FileUpload: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <FileUpload label="Anexos" onFilesSelected={nada} {...e} />,
  },
  RadioGroup: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <RadioGroup label="Escolha" {...e}>
        <Radio label="A" value="a" />
        <Radio label="B" value="b" />
      </RadioGroup>
    ),
  },
  Radio: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <RadioGroup label="Escolha">
        <Radio label="A" value="a" {...e} />
      </RadioGroup>
    ),
  },
  Rating: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Rating label="Nota" {...e} />,
  },
  SegmentedControl: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <SegmentedControl items={opcoes} label="Modo" {...e} />,
  },
  RangeSlider: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <RangeSlider label="Faixa" {...e} />,
  },
  Slider: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Slider label="Volume" {...e} />,
  },
  Switch: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Switch label="Ativo" {...e} />,
  },
  FieldRow: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <FieldRow label="Nome" {...e}>
        <InputText label="Nome" />
      </FieldRow>
    ),
  },
  SaveBar: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <SaveBar onDiscard={nada} onSave={nada} open {...e} />,
  },
  SaveStatus: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <SaveStatus status="saved" {...e} />,
  },
  Alert: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Alert {...e}>Aviso</Alert>,
  },
  'Alert (acao)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Alert action={<Button>Desfazer</Button>} {...e}>
        Aviso
      </Alert>
    ),
  },
  Progress: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Progress label="Envio" value={40} {...e} />,
  },
  Meter: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Meter label="Uso" value={40} {...e} />,
  },
  Spinner: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Spinner {...e} />,
  },
  'Alert (fechar)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Alert onDismiss={nada} {...e}>
        Aviso
      </Alert>
    ),
  },
  EmptyState: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <EmptyState title="Nada aqui" {...e} />,
  },
  'EmptyState (acoes)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <EmptyState actions={<Button>Criar</Button>} title="Nada aqui" {...e} />,
  },
  Skeleton: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Skeleton {...e} />,
  },
  ToastRegion: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <ToastRegion {...e} />,
  },
  Popover: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <PopoverAberto {...e} />,
  },
  Tour: {
    ref: false,
    className: false,
    interativo: true,
    semCapacidade: {
      ref: 'a API nao tem ref nem className: o passo e desenhado por portal',
      className: 'a API nao tem ref nem className: o passo e desenhado por portal',
    },
    render: () => <Tour id="tour" open steps={[{ content: 'Passo', id: 'a', title: 'Início' }]} />,
  },
  Tabs: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Tabs
        items={[
          { content: 'A', key: 'a', label: 'Aba A' },
          { content: 'B', key: 'b', label: 'Aba B' },
        ]}
        label="Abas"
        {...e}
      />
    ),
  },
  TabsNav: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <TabsNav
        items={[
          { href: '/a', key: 'a', label: 'A' },
          { href: '/b', key: 'b', label: 'B' },
        ]}
        label="Seções"
        {...e}
      />
    ),
  },
  Breadcrumb: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Breadcrumb items={[{ href: '/', label: 'Início' }, { label: 'Atual' }]} {...e} />,
  },
  PageHeader: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <PageHeader {...e}>
        <PageHeader.Title>Pedidos</PageHeader.Title>
      </PageHeader>
    ),
  },
  LinkList: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <LinkList {...e}>
        <LinkList.Item href="/a" title="A" />
      </LinkList>
    ),
  },
  'LinkList (grupo recolhivel)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <LinkList {...e}>
        <LinkList.Group collapsible title="Grupo">
          <LinkList.Item href="/a" title="A" />
        </LinkList.Group>
      </LinkList>
    ),
  },
  Pagination: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Pagination page={1} pageCount={5} {...e} />,
  },
  AppShell: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <AppShell {...e}>
        <Navegacao />
        <AppShell.Page>
          <AppShell.PageBar>Pedidos</AppShell.PageBar>
          <AppShell.PageBody>Conteúdo</AppShell.PageBody>
        </AppShell.Page>
      </AppShell>
    ),
  },
  Sidebar: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <SidebarProvider>
        <Navegacao {...e} />
      </SidebarProvider>
    ),
  },
  SkipLink: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <SkipLink href="#conteudo" {...e} />,
  },
  Steps: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <Steps
        items={[
          { key: 'a', label: 'Um' },
          { key: 'b', label: 'Dois' },
        ]}
        label="Etapas"
        {...e}
      />
    ),
  },
  'Steps (navegavel)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Steps
        items={[
          { key: 'a', label: 'Um' },
          { key: 'b', label: 'Dois' },
        ]}
        label="Etapas"
        onCurrentChange={nada}
        {...e}
      />
    ),
  },
  Accordion: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Accordion items={[{ content: 'Texto', key: 'a', label: 'Item' }]} {...e} />,
  },
  Select: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Select label="Escolha" options={opcoes} {...e} />,
  },
  ComboBox: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ComboBox label="Escolha" options={opcoes} {...e} />,
  },
  Menu: {
    ref: false,
    className: false,
    interativo: true,
    semCapacidade: {
      ref: 'a ref e a className do filho ficam com o gatilho; o menu nao tem props de elemento',
      className: 'a ref e a className do filho ficam com o gatilho; o menu nao tem props de elemento',
    },
    render: (e) => (
      <Menu items={[{ key: 'a', label: 'Editar' }]} label="Ações" open {...e}>
        <button type="button">Ações</button>
      </Menu>
    ),
  },
  ContextMenu: {
    ref: false,
    className: false,
    interativo: true,
    semCapacidade: {
      ref: 'a ref e a className do filho ficam com o alvo; o menu de contexto nao tem props de elemento',
      className: 'a ref e a className do filho ficam com o alvo; o menu de contexto nao tem props de elemento',
    },
    render: (e) => (
      <ContextMenu items={[{ key: 'a', label: 'Editar' }]} label="Ações" {...e}>
        <button type="button">Alvo</button>
      </ContextMenu>
    ),
  },
  Tooltip: {
    ref: false,
    className: false,
    interativo: true,
    semCapacidade: {
      ref: 'a ref e a className do filho ficam com o gatilho; o balao nao tem props de elemento',
      className: 'a ref e a className do filho ficam com o gatilho; o balao nao tem props de elemento',
    },
    render: (e) => <TooltipAberto {...e} />,
  },
  CommandPalette: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <CommandPalette items={[{ key: 'a', label: 'Editar' }]} open {...e} />,
  },
  Dialog: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Dialog open title="Título" {...e}>
        Conteúdo
      </Dialog>
    ),
  },
  Drawer: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Drawer open title="Título" {...e}>
        Conteúdo
      </Drawer>
    ),
  },
  SidePanel: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <SidePanel open title="Detalhes" {...e}>
        Conteúdo
      </SidePanel>
    ),
  },
  CopyField: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <CopyField label="Chave" value="abc" {...e} />,
  },
  FilePreview: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <FilePreview kind="file" {...e} />,
  },
  Badge: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Badge {...e}>Novo</Badge>,
  },
  Tag: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Tag {...e}>Tag</Tag>,
  },
  'Tag (removivel)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Tag onRemove={nada} {...e}>
        Tag
      </Tag>
    ),
  },
  Kbd: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Kbd {...e}>K</Kbd>,
  },
  Avatar: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Avatar name="Maria Souza" {...e} />,
  },
  AvatarItem: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <AvatarItem avatar={<Avatar name="Maria Souza" />} title="Maria" {...e} />,
  },
  AvatarGroup: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <AvatarGroup label="Equipe" people={[{ name: 'Maria Souza' }, { name: 'João Lima' }]} {...e} />,
  },
  DescriptionList: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <DescriptionList {...e}>
        <DescriptionList.Item term="Nome">Maria</DescriptionList.Item>
      </DescriptionList>
    ),
  },
  List: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <List items={opcoes} {...e}>
        <List.Options />
      </List>
    ),
  },
  Card: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Card {...e}>Conteúdo</Card>,
  },
  'Card (link)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Card {...e}>
        <Card.Header href="/pedidos" title="Pedidos" />
      </Card>
    ),
  },
  CardMetric: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <CardMetric {...e}>Métrica</CardMetric>,
  },
  'CardMetric (ativavel)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <CardMetric onActivate={nada} {...e}>
        <Card.Header title="Receita" />
      </CardMetric>
    ),
  },
  CodeBlock: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <CodeBlock code="const a = 1;" {...e} />,
  },
  SortableList: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <SortableList
        items={[
          { key: 'a', title: 'Um' },
          { key: 'b', title: 'Dois' },
        ]}
        label="Ordem"
        onReorder={nada}
        {...e}
      />
    ),
  },
  'SortableList (arvore)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <SortableList
        items={[
          { key: 'a', title: 'Um', children: [{ key: 'c', title: 'Tres' }] },
          { key: 'b', title: 'Dois' },
        ]}
        label="Estrutura"
        onMove={nada}
        {...e}
      />
    ),
  },
  IconTile: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: ladrilho decorativo' },
    render: (e) => <IconTile icon={<IconCheck />} {...e} />,
  },
  Timeline: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Timeline current="a" items={[{ key: 'a', label: 'Um' }]} label="Etapas" {...e} />,
  },
  ActivityFeed: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <ActivityFeed {...e}>
        <ActivityFeed.Item time="Hoje">Pedido criado</ActivityFeed.Item>
      </ActivityFeed>
    ),
  },
  NumberedList: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <NumberedList {...e}>
        <NumberedList.Item title="Um" />
      </NumberedList>
    ),
  },
  Table: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <Table label="Membros" {...e}>
        <Table.Header>
          <Table.Column id="nome">Nome</Table.Column>
        </Table.Header>
        <Table.Body items={[{ id: '1', nome: 'Maria' }]}>
          {(m) => (
            <Table.Row id={m.id}>
              <Table.Cell>{m.nome}</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    ),
  },
  'Table (ordenavel)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Table label="Membros" {...e}>
        <Table.Header>
          <Table.Column id="nome" sortable>
            Nome
          </Table.Column>
        </Table.Header>
        <Table.Body items={[{ id: '1', nome: 'Maria' }]}>
          {(m) => (
            <Table.Row id={m.id}>
              <Table.Cell>{m.nome}</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    ),
  },
  'Table (selecao)': {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Table label="Membros" rows={[{ id: '1' }]} selectionMode="multiple" {...e}>
        <Table.Header>
          <Table.Column id="nome">Nome</Table.Column>
        </Table.Header>
        <Table.Body items={[{ id: '1', nome: 'Maria' }]}>
          {(m) => (
            <Table.Row id={m.id} label={m.nome}>
              <Table.Cell>{m.nome}</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    ),
  },
  DataGrid: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <DataGrid columns={colunas} getRowId={(p) => p.id} label="Pedidos" rows={pedidos} {...e} />,
  },
  DatePicker: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <DatePicker label="Data" {...e} />,
  },
  DatePickerRange: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <DatePickerRange label="Período" {...e} />,
  },
  Calendar: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <Calendar aria-label="Calendário" {...e} />,
  },
  TimePicker: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <TimePicker label="Hora" {...e} />,
  },
  DateTimePicker: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <DateTimePicker label="Data e hora" {...e} />,
  },
  ChartBar: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartBar categories={categorias} series={serie} title="Gráfico" {...e} />,
  },
  ChartLine: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartLine categories={categorias} series={serie} title="Gráfico" {...e} />,
  },
  ChartBullet: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'so recebe foco com onMarkClick, e as marcas focaveis sao SVG, nao HTMLElement' },
    render: (e) => <ChartBullet onMarkClick={() => {}} title="Gráfico" value={40} {...e} />,
  },
  ChartGauge: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <ChartGauge title="Gráfico" value={40} {...e} />,
  },
  ChartHeatmap: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartHeatmap cells={[{ value: 1, x: 'a', y: 'b' }]} title="Gráfico" {...e} />,
  },
  ChartMap: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <ChartMap
        colorScale={{ categories: [{ id: 'norte', label: 'Regional Norte' }], type: 'categorical' }}
        data={[{ category: 'norte', id: 'AA' }]}
        geometry={quadrado}
        title="Gráfico"
        {...e}
      />
    ),
  },
  ChartTimeline: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <ChartTimeline
        rows={[{ key: 'a', label: 'Linha' }]}
        segments={[{ end: 2, row: 'a', series: 'Receita', start: 1 }]}
        series={[{ label: 'Receita' }]}
        title="Gráfico"
        {...e}
      />
    ),
  },
  Sparkline: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Sparkline data={[1, 3, 2]} {...e} />,
  },
  ChartTooltip: {
    ref: false,
    className: false,
    interativo: false,
    semCapacidade: {
      ref: 'o balao e posicionado pelo grafico e a API nao tem ref nem className',
      className: 'o balao e posicionado pelo grafico e a API nao tem ref nem className',
      interativo: 'nao tem elemento focavel: so exibe conteudo',
    },
    render: (e) => <ChartTooltip {...e}>Dica</ChartTooltip>,
  },
  ChartCombo: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <ChartCombo
        categories={categorias}
        series={serie.map((s) => ({ ...s, kind: 'bar' as const }))}
        title="Gráfico"
        {...e}
      />
    ),
  },
  ChartArea: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartArea categories={categorias} series={serie} title="Gráfico" {...e} />,
  },
  ChartScatter: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartScatter series={[{ label: 'Receita', points: [{ x: 1, y: 2 }] }]} title="Gráfico" {...e} />,
  },
  ChartPie: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartPie slices={itens} title="Gráfico" {...e} />,
  },
  ChartDonut: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartDonut slices={itens} title="Gráfico" {...e} />,
  },
  ChartRadial: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartRadial title="Gráfico" tracks={itens} {...e} />,
  },
  ChartWaterfall: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartWaterfall steps={itens} title="Gráfico" {...e} />,
  },
  ChartTreemap: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartTreemap nodes={itens} title="Gráfico" {...e} />,
  },
  ChartSunburst: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartSunburst nodes={itens} title="Gráfico" {...e} />,
  },
  ChartSankey: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => <ChartSankey flows={[{ source: 'A', target: 'B', value: 1 }]} title="Gráfico" {...e} />,
  },
  AnnotatedSection: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <AnnotatedSection title="Seção" {...e}>
        Conteúdo
      </AnnotatedSection>
    ),
  },
  Columns: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => (
      <Columns {...e}>
        <Columns.Main>Principal</Columns.Main>
        <Columns.Aside>Lateral</Columns.Aside>
      </Columns>
    ),
  },
  Text: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Text {...e}>Texto</Text>,
  },
  VisuallyHidden: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <VisuallyHidden {...e}>Oculto</VisuallyHidden>,
  },
  Container: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Container {...e}>Conteúdo</Container>,
  },
  Grid: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Grid {...e}>Conteúdo</Grid>,
  },
  Stack: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'nao tem elemento focavel: so exibe conteudo' },
    render: (e) => <Stack {...e}>Conteúdo</Stack>,
  },
  Splitter: {
    ref: true,
    className: true,
    interativo: true,
    render: (e) => (
      <Splitter {...e}>
        <Splitter.Panel label="lista">Lista</Splitter.Panel>
        <Splitter.Panel label="detalhe">Detalhe</Splitter.Panel>
      </Splitter>
    ),
  },
  IconAlignCenter: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconAlignCenter {...e} />,
  },
  IconAlignLeft: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconAlignLeft {...e} />,
  },
  IconAlignRight: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconAlignRight {...e} />,
  },
  IconArrowDown: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconArrowDown {...e} />,
  },
  IconArrowUp: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconArrowUp {...e} />,
  },
  IconBold: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconBold {...e} />,
  },
  IconCalendar: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconCalendar {...e} />,
  },
  IconChartBar: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChartBar {...e} />,
  },
  IconCheck: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconCheck {...e} />,
  },
  IconCheckCircle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconCheckCircle {...e} />,
  },
  IconChevronBarLeft: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChevronBarLeft {...e} />,
  },
  IconChevronBarRight: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChevronBarRight {...e} />,
  },
  IconChevronDown: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChevronDown {...e} />,
  },
  IconChevronExpand: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChevronExpand {...e} />,
  },
  IconChevronLeft: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChevronLeft {...e} />,
  },
  IconChevronRight: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChevronRight {...e} />,
  },
  IconChevronUp: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconChevronUp {...e} />,
  },
  IconClock: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconClock {...e} />,
  },
  IconClose: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconClose {...e} />,
  },
  IconDesktop: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconDesktop {...e} />,
  },
  IconDragHandle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconDragHandle {...e} />,
  },
  IconExclamationCircle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconExclamationCircle {...e} />,
  },
  IconExclamationTriangle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconExclamationTriangle {...e} />,
  },
  IconExternalLink: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconExternalLink {...e} />,
  },
  IconEye: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconEye {...e} />,
  },
  IconFile: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconFile {...e} />,
  },
  IconFilter: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconFilter {...e} />,
  },
  IconInfoCircle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconInfoCircle {...e} />,
  },
  IconItalic: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconItalic {...e} />,
  },
  IconLightning: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconLightning {...e} />,
  },
  IconLink: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconLink {...e} />,
  },
  IconMinusCircle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconMinusCircle {...e} />,
  },
  IconMobile: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconMobile {...e} />,
  },
  IconMore: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconMore {...e} />,
  },
  IconPencil: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconPencil {...e} />,
  },
  IconPlus: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconPlus {...e} />,
  },
  IconPlusCircle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconPlusCircle {...e} />,
  },
  IconQuestionCircle: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconQuestionCircle {...e} />,
  },
  IconRedo: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconRedo {...e} />,
  },
  IconSearch: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconSearch {...e} />,
  },
  IconSidebar: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconSidebar {...e} />,
  },
  IconSliders: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconSliders {...e} />,
  },
  IconStar: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconStar {...e} />,
  },
  IconStarFill: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconStarFill {...e} />,
  },
  IconStructure: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconStructure {...e} />,
  },
  IconTablet: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconTablet {...e} />,
  },
  IconTrash: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconTrash {...e} />,
  },
  IconTrendDown: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconTrendDown {...e} />,
  },
  IconTrendUp: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconTrendUp {...e} />,
  },
  IconUndo: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconUndo {...e} />,
  },
  IconUpload: {
    ref: true,
    className: true,
    interativo: false,
    semCapacidade: { interativo: 'icone decorativo, sem elemento focavel' },
    render: (e) => <IconUpload {...e} />,
  },
} satisfies Record<string, Entrada>;

export const componentes: Record<string, Entrada> = entradas;
