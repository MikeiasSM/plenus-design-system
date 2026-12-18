import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Button,
  ButtonIcon,
  ChartBar,
  createCsvExporter,
  DataGrid,
  dataGridExportMatrix,
  formatCurrency,
  formatDate,
  IconChartBar,
  SegmentedControl,
  Stack,
  type DataGridApi,
  type DataGridAsidePlacement,
  type DataGridCellEdit,
  type DataGridColumn,
  type DataGridColumnDefinition,
  type DataGridDetailContext,
  type DataGridExporter,
  type DataGridFilter,
  type DataGridQuery,
  type DataGridRowClickAction,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { exportadorXlsx } from './exportadorXlsx';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';

interface Pedido {
  id: string;
  cliente: string;
  cidade: string;
  emissao: string;
  hora: string;
  valor: number;
  itens: number;
  urgente: boolean;
  [metrica: `m${number}`]: number;
}

const CLIENTES = [
  'Atacado Sul',
  'Óleos Brasil',
  'Casa Norte',
  'Mercado Leste',
  'Distribuidora Oeste',
  'Empório Central',
];
const CIDADES = ['São Paulo', 'Curitiba', 'Recife', 'Goiânia', 'Belém', 'Porto Alegre', 'Ribeirão Preto'];

/** Gerador determinístico: a mesma quantidade dá sempre os mesmos pedidos, e a ordenação é conferível. */
function gerarPedidos(quantidade: number, metricas = 0): Pedido[] {
  return Array.from({ length: quantidade }, (_, i) => {
    const semente = (i * 7919) % 10007;
    const pedido: Pedido = {
      id: `P-${String(i + 1).padStart(5, '0')}`,
      cliente: CLIENTES[semente % CLIENTES.length],
      cidade: CIDADES[(semente >> 2) % CIDADES.length],
      emissao: `2026-${String((semente % 12) + 1).padStart(2, '0')}-${String((semente % 28) + 1).padStart(2, '0')}`,
      hora: `${String(semente % 24).padStart(2, '0')}:${String((semente * 7) % 60).padStart(2, '0')}`,
      valor: (semente * 37) % 25000,
      itens: (semente % 40) + 1,
      urgente: semente % 9 === 0,
    };

    for (let m = 1; m <= metricas; m += 1) {
      pedido[`m${m}`] = (semente * (m + 3)) % 1000;
    }

    return pedido;
  });
}

const COLUNAS: DataGridColumn<Pedido>[] = [
  { id: 'id', header: 'Pedido', width: 110, pinned: 'start' },
  { id: 'cliente', header: 'Cliente', flex: 2, minWidth: 180, filter: 'set' },
  { id: 'cidade', header: 'Cidade', minWidth: 140, filter: 'set' },
  { id: 'emissao', header: 'Emissão', type: 'date', width: 120 },
  { id: 'hora', header: 'Hora', type: 'time', width: 100 },
  { id: 'itens', header: 'Itens', type: 'number', width: 90, summary: 'sum' },
  { id: 'valor', header: 'Valor', type: 'currency', width: 150, summary: 'sum' },
  { id: 'urgente', header: 'Urgente', type: 'boolean', width: 100, searchable: false },
];

/* O servidor simulado só busca e ordena: as colunas dele não oferecem o funil. */
const COLUNAS_DO_SERVIDOR = COLUNAS.map((coluna) => ({ ...coluna, filter: false as const }));

function colunasCom(metricas: number): DataGridColumn<Pedido>[] {
  const extras = Array.from({ length: metricas }, (_, i): DataGridColumn<Pedido> => ({
    id: `m${i + 1}`,
    header: `Métrica ${i + 1}`,
    type: 'number',
    width: 110,
  }));

  return [...COLUNAS, ...extras];
}

const idDoPedido = (pedido: Pedido) => pedido.id;

interface Item {
  id: string;
  produto: string;
  quantidade: number;
  unitario: number;
  total: number;
}

interface Entrega {
  id: string;
  data: string;
  quantidade: number;
  nota: string;
}

const PRODUTOS = [
  'Cabo flexível 2,5 mm',
  'Disjuntor 20 A',
  'Luva PVC 25 mm',
  'Tinta acrílica 18 L',
  'Lâmpada LED 9 W',
  'Tomada 10 A',
];

function sementeDe(id: string) {
  return [...id].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) % 10007, 7);
}

function itensDe(pedido: Pedido): Item[] {
  const semente = sementeDe(pedido.id);

  return Array.from({ length: (semente % 5) + 2 }, (_, i) => {
    const quantidade = ((semente + i * 13) % 40) + 2;
    const unitario = ((semente * (i + 3)) % 18000) / 100 + 5;
    return {
      id: `${pedido.id}-${i + 1}`,
      produto: PRODUTOS[(semente + i) % PRODUTOS.length],
      quantidade,
      unitario,
      total: Math.round(quantidade * unitario * 100) / 100,
    };
  });
}

function entregasDe(item: Item): Entrega[] {
  const semente = sementeDe(item.id);
  const partes = (semente % 4) + 1;

  return Array.from({ length: partes }, (_, i) => ({
    id: `${item.id}-${i + 1}`,
    data: `2026-10-${String(((semente + i * 6) % 27) + 1).padStart(2, '0')}`,
    quantidade: Math.max(Math.round(item.quantidade / partes), 1),
    nota: `NF ${40000 + ((semente + i) % 9999)}`,
  }));
}

const COLUNAS_DE_ITEM: DataGridColumn<Item>[] = [
  { id: 'produto', header: 'Produto', flex: 2, minWidth: 200 },
  { id: 'quantidade', header: 'Quantidade', type: 'number', width: 120 },
  { id: 'unitario', header: 'Unitário', type: 'currency', width: 130 },
  { id: 'total', header: 'Total', type: 'currency', width: 140 },
];

const COLUNAS_DE_ENTREGA: DataGridColumn<Entrega>[] = [
  { id: 'data', header: 'Data', type: 'date', width: 130 },
  { id: 'quantidade', header: 'Quantidade', type: 'number', width: 120 },
  { id: 'nota', header: 'Nota fiscal', minWidth: 140 },
];

const FORMAS = [
  { label: 'Tabela', value: 'tabela' },
  { label: 'Gráfico', value: 'grafico' },
];

/** No lateral e no diálogo o contêiner já mostra o título; o gráfico o guarda só para o leitor de tela. */
function GraficoDeEntregas({ hideTitle = false, item }: { hideTitle?: boolean; item: Item }) {
  const entregas = entregasDe(item);

  return (
    <ChartBar
      categories={entregas.map((entrega) => formatDate(entrega.data).slice(0, 5))}
      height={180}
      hideTitle={hideTitle}
      series={[{ label: 'Quantidade', values: entregas.map((entrega) => entrega.quantidade) }]}
      title={`Entregas de ${item.produto}`}
    />
  );
}

/** Terceiro nível: a escolha entre tabela e gráfico fica no estado do detalhe e volta depois de rolar ou recolher. */
function renderEntregas({ row, state, setState }: DataGridDetailContext<Item>) {
  const forma = state.forma === 'grafico' ? 'grafico' : 'tabela';

  return (
    <>
      <SegmentedControl
        items={FORMAS}
        label={`Forma das entregas de ${row.produto}`}
        size="sm"
        value={forma}
        onValueChange={(valor) => setState({ forma: valor })}
      />
      {forma === 'grafico' ? (
        <GraficoDeEntregas item={row} />
      ) : (
        <DataGrid
          columns={COLUNAS_DE_ENTREGA}
          getRowId={(entrega) => entrega.id}
          label={`Entregas de ${row.produto}`}
          rows={entregasDe(row)}
        />
      )}
    </>
  );
}

function MasterDetail() {
  const pedidos = useMemo(() => gerarPedidos(1000), []);
  const [lateral, setLateral] = useState<DataGridAsidePlacement>('end');

  /* Segundo nível: o botão da linha abre o gráfico do item ao lado; o mesmo botão fecha, o de outro item troca. */
  const renderItens = useCallback(
    ({ row, state, setState }: DataGridDetailContext<Pedido>) => {
      const itens = itensDe(row);
      const aberto = itens.find((item) => item.id === state.grafico);
      const colunas: DataGridColumn<Item>[] = [
        ...COLUNAS_DE_ITEM,
        {
          id: 'grafico',
          header: 'Gráfico',
          width: 90,
          sortable: false,
          searchable: false,
          renderCell: ({ row: item }) => (
            <ButtonIcon
              aria-pressed={item.id === state.grafico}
              icon={<IconChartBar size={14} />}
              label={`Gráfico de ${item.produto}`}
              size="sm"
              tabIndex={-1}
              variant="ghost"
              onClick={() => setState({ grafico: item.id === state.grafico ? null : item.id })}
            />
          ),
        },
      ];

      return (
        <DataGrid.DetailLayout
          aside={aberto && <GraficoDeEntregas hideTitle item={aberto} />}
          asidePlacement={lateral}
          asideTitle={aberto ? `Entregas de ${aberto.produto}` : ''}
          onAsideClose={() => setState({ grafico: null })}
        >
          <DataGrid
            columns={colunas}
            getRowId={(item) => item.id}
            label={`Itens de ${row.id}`}
            renderDetail={renderEntregas}
            rows={itens}
          />
        </DataGrid.DetailLayout>
      );
    },
    [lateral],
  );

  return (
    <div className="stack">
      <SegmentedControl
        items={[
          { label: 'Lateral à direita', value: 'end' },
          { label: 'À esquerda', value: 'start' },
          { label: 'Em diálogo', value: 'dialog' },
        ]}
        label="Lugar do gráfico do item"
        size="sm"
        value={lateral}
        onValueChange={(valor) => setLateral(valor as DataGridAsidePlacement)}
      />
      <DataGrid
        columns={COLUNAS}
        getRowId={idDoPedido}
        height={560}
        label="Pedidos com itens"
        renderDetail={renderItens}
        rowClickAction="expand"
        rows={pedidos}
      >
        <DataGrid.Toolbar>
          <DataGrid.Search />
          <DataGrid.TableMenu />
        </DataGrid.Toolbar>
      </DataGrid>
    </div>
  );
}

const COLUNAS_EM_GRUPOS: DataGridColumnDefinition<Pedido>[] = [
  { id: 'id', header: 'Pedido', width: 110, pinned: 'start' },
  {
    id: 'origem',
    header: 'Origem',
    children: [
      { id: 'cliente', header: 'Cliente', flex: 2, minWidth: 180 },
      { id: 'cidade', header: 'Cidade', minWidth: 140 },
    ],
  },
  {
    id: 'financeiro',
    header: 'Financeiro',
    collapsible: true,
    children: [
      { id: 'emissao', header: 'Emissão', type: 'date', width: 120, hideWhenCollapsed: true },
      {
        id: 'volume',
        header: 'Volume',
        children: [
          { id: 'itens', header: 'Itens', type: 'number', width: 90, hideWhenCollapsed: true },
          { id: 'valor', header: 'Valor', type: 'currency', width: 140 },
        ],
      },
    ],
  },
  { id: 'urgente', header: 'Urgente', type: 'boolean', width: 100, searchable: false },
];

function GruposDeCabecalho() {
  const pedidos = useMemo(() => gerarPedidos(300), []);

  return (
    <DataGrid columns={COLUNAS_EM_GRUPOS} getRowId={idDoPedido} height={360} label="Pedidos em grupos" rows={pedidos} />
  );
}

interface Conta {
  id: string;
  nome: string;
  natureza: 'Receita' | 'Despesa';
  saldo: number;
  /** Indefinido: as filhas vêm do servidor quando a conta abre. */
  filhas?: Conta[];
}

const GRUPOS_DE_RECEITA = ['Vendas', 'Serviços', 'Locações', 'Juros recebidos', 'Outras receitas'];
const GRUPOS_DE_DESPESA = ['Pessoal', 'Ocupação', 'Logística', 'Tecnologia', 'Tributos', 'Investimentos'];
const SUBCONTAS = ['Matriz', 'Filial Sul', 'Filial Norte', 'Filial Leste', 'Filial Oeste', 'Centro de distribuição'];
/** Conta cujas filhas chegam sob demanda, para mostrar a carga ao abrir. */
const SOB_DEMANDA = '2.6';

function contasDe(prefixo: string, natureza: Conta['natureza'], semente: number): Conta[] {
  return SUBCONTAS.map((nome, i) => ({
    id: `${prefixo}.${i + 1}`,
    nome,
    natureza,
    saldo: ((semente * (i + 7) * 7919) % 90000) + 1000,
  }));
}

function grupoDe(prefixo: string, nomes: string[], natureza: Conta['natureza']): Conta[] {
  return nomes.map((nome, i) => {
    const id = `${prefixo}.${i + 1}`;
    const contas = contasDe(id, natureza, i + 3);
    const saldo = contas.reduce((soma, conta) => soma + conta.saldo, 0);
    return { id, nome, natureza, saldo, filhas: id === SOB_DEMANDA ? undefined : contas };
  });
}

function raizDe(id: string, nome: string, natureza: Conta['natureza'], grupos: string[]): Conta {
  const filhas = grupoDe(id, grupos, natureza);
  return { id, nome, natureza, saldo: filhas.reduce((soma, conta) => soma + conta.saldo, 0), filhas };
}

const PLANO_DE_CONTAS: Conta[] = [
  raizDe('1', 'Receitas', 'Receita', GRUPOS_DE_RECEITA),
  raizDe('2', 'Despesas', 'Despesa', GRUPOS_DE_DESPESA),
];

const COLUNAS_DA_ARVORE: DataGridColumn<Conta>[] = [
  { id: 'nome', header: 'Conta', flex: 2, minWidth: 260 },
  { id: 'id', header: 'Código', width: 110 },
  { id: 'natureza', header: 'Natureza', width: 130, filter: 'set' },
  { id: 'saldo', header: 'Saldo', type: 'currency', width: 160, summary: 'sum' },
];

function Arvore() {
  const [carregadas, setCarregadas] = useState<Record<string, Conta[]>>({});
  const getChildren = useCallback((conta: Conta) => conta.filhas ?? carregadas[conta.id], [carregadas]);
  const temFilhas = useCallback((conta: Conta) => conta.id === SOB_DEMANDA || (conta.filhas?.length ?? 0) > 0, []);

  function carregar(ids: readonly string[]) {
    if (ids.includes(SOB_DEMANDA) && !carregadas[SOB_DEMANDA]) {
      setTimeout(
        () =>
          setCarregadas((atual) => ({
            ...atual,
            [SOB_DEMANDA]: contasDe(SOB_DEMANDA, 'Despesa', GRUPOS_DE_DESPESA.length + 2),
          })),
        800,
      );
    }
  }

  return (
    <DataGrid
      columns={COLUNAS_DA_ARVORE}
      defaultExpandedIds={['1', '2']}
      getChildren={getChildren}
      getRowId={(conta) => conta.id}
      height={420}
      label="Plano de contas"
      rowHasChildren={temFilhas}
      rows={PLANO_DE_CONTAS}
      onExpandedIdsChange={carregar}
    >
      <DataGrid.Toolbar>
        <DataGrid.Search />
        <DataGrid.TableMenu />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}

function renderItensSimples({ row }: DataGridDetailContext<Pedido>) {
  return (
    <DataGrid columns={COLUNAS_DE_ITEM} getRowId={(item) => item.id} label={`Itens de ${row.id}`} rows={itensDe(row)} />
  );
}

function GradeDoPlayground({
  colunas,
  detalhe,
  linhas,
  loading,
  pagination,
  registrar,
  rowClickAction,
  selectionMode,
}: {
  colunas: number;
  detalhe: boolean;
  linhas: number;
  loading: boolean;
  pagination: boolean;
  registrar: (evento: string) => void;
  rowClickAction: DataGridRowClickAction;
  selectionMode: 'none' | 'single' | 'multiple';
}) {
  const metricas = Math.max(colunas - COLUNAS.length, 0);
  const pedidos = useMemo(() => gerarPedidos(linhas, metricas), [linhas, metricas]);
  const colunasDaGrade = useMemo(() => colunasCom(metricas), [metricas]);

  return (
    <DataGrid
      columns={colunasDaGrade}
      getRowId={idDoPedido}
      label="Pedidos"
      loading={loading}
      pagination={pagination}
      renderDetail={detalhe ? renderItensSimples : undefined}
      rowClickAction={rowClickAction}
      rows={pedidos}
      selectionMode={selectionMode}
      onExpandedIdsChange={(ids) => registrar(`onExpandedIdsChange: [${ids.join(', ')}]`)}
      onRowActivate={(pedido) => registrar(`onRowActivate: ${pedido.id}`)}
      onSelectedIdsChange={(ids) => registrar(`onSelectedIdsChange: ${ids.length} linhas`)}
      onSortChange={(ordem) => registrar(`onSortChange: ${JSON.stringify(ordem)}`)}
      onStateChange={(retrato) => registrar(`onStateChange: ${JSON.stringify(retrato)}`)}
    >
      <DataGrid.Toolbar>
        <DataGrid.Search />
        <DataGrid.TableMenu />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}

const playground = definirPlayground({
  inicial: {
    linhas: 10000,
    colunas: 7,
    selectionMode: 'multiple',
    detalhe: true,
    rowClickAction: 'none',
    pagination: false,
    loading: false,
  },
  controles: [
    { tipo: 'numero', nome: 'linhas', min: 0, max: 50000, passo: 1000 },
    { tipo: 'numero', nome: 'colunas', min: 7, max: 30 },
    { tipo: 'opcoes', nome: 'selectionMode', opcoes: ['none', 'single', 'multiple'] },
    { tipo: 'booleano', nome: 'detalhe' },
    { tipo: 'opcoes', nome: 'rowClickAction', opcoes: ['none', 'expand', 'select', 'activate'] },
    { tipo: 'booleano', nome: 'pagination' },
    { tipo: 'booleano', nome: 'loading' },
  ],
  renderizar: (valores, registrar) => (
    <GradeDoPlayground
      colunas={valores.colunas}
      detalhe={valores.detalhe}
      linhas={valores.linhas}
      loading={valores.loading}
      pagination={valores.pagination}
      registrar={registrar}
      rowClickAction={valores.rowClickAction as DataGridRowClickAction}
      selectionMode={valores.selectionMode as 'none' | 'single' | 'multiple'}
    />
  ),
  codigo: (valores) =>
    gerarJsx(
      'DataGrid',
      [
        ['label', 'Pedidos'],
        ['columns', expr('colunas')],
        ['rows', expr('pedidos')],
        ['getRowId', expr('(pedido) => pedido.id')],
        ['selectionMode', valores.selectionMode, 'none'],
        ['renderDetail', valores.detalhe ? expr('({ row }) => <ItensDoPedido pedido={row} />') : undefined],
        ['rowClickAction', valores.rowClickAction, 'none'],
        ['pagination', valores.pagination, false],
        ['loading', valores.loading, false],
      ],
      '<DataGrid.Toolbar>\n    <DataGrid.Search />\n  </DataGrid.Toolbar>',
    ),
  verificar: (valores) => {
    const verificacoes: Verificacao[] = [
      {
        nivel: 'ok',
        titulo: 'Grade nomeada',
        detalhe: 'role="grid" com aria-label, aria-rowcount com o total real e aria-colcount.',
      },
      { nivel: 'ok', titulo: 'Uma parada de Tab', detalhe: 'O foco anda pelas setas; Tab sai da grade.' },
    ];

    if (valores.linhas > 0) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Janela virtual',
        detalhe: 'Só as linhas visíveis e uma margem estão no DOM; cada uma leva aria-rowindex absoluto.',
      });
    }

    if (valores.detalhe) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Grade em árvore',
        detalhe:
          'role="treegrid", aria-expanded nas linhas com detalhe e o detalhe numa célula nomeada pela linha-mãe.',
      });
    }

    if (valores.selectionMode === 'multiple') {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Seleção múltipla',
        detalhe: 'aria-multiselectable na grade e aria-selected em cada linha.',
      });
    }

    return verificacoes;
  },
});

/** Simula um servidor: responde a cada consulta depois de 400 ms. A primeira consulta chega na montagem da grade. */
function ModoServidor() {
  const base = useMemo(() => gerarPedidos(5000), []);
  const [consulta, setConsulta] = useState<DataGridQuery | null>(null);
  const [resposta, setResposta] = useState<{ linhas: Pedido[]; total: number; somas: Record<string, number> } | null>(
    null,
  );
  const carregando = resposta === null;

  useEffect(() => {
    if (!consulta) {
      return undefined;
    }

    const termo = consulta.search.trim().toLowerCase();
    const timer = setTimeout(() => {
      const filtrados = termo ? base.filter((pedido) => pedido.cliente.toLowerCase().includes(termo)) : base;
      const [criterio] = consulta.sort;
      const ordenados = criterio
        ? [...filtrados].sort((a, b) => {
            const [va, vb] = [a[criterio.columnId as keyof Pedido], b[criterio.columnId as keyof Pedido]];
            return (va < vb ? -1 : va > vb ? 1 : 0) * (criterio.direction === 'ascending' ? 1 : -1);
          })
        : filtrados;
      const inicio = (consulta.page - 1) * consulta.pageSize;
      const somas = Object.fromEntries(
        consulta.summaries.map(({ columnId }) => [
          columnId,
          filtrados.reduce((soma, pedido) => soma + Number(pedido[columnId as keyof Pedido]), 0),
        ]),
      );
      setResposta({ linhas: ordenados.slice(inicio, inicio + consulta.pageSize), total: ordenados.length, somas });
    }, 400);

    return () => clearTimeout(timer);
  }, [base, consulta]);

  return (
    <DataGrid
      columns={COLUNAS_DO_SERVIDOR}
      dataMode="server"
      getRowId={idDoPedido}
      height={360}
      label="Pedidos do servidor"
      loading={carregando}
      pagination
      rows={resposta?.linhas ?? []}
      summaryValues={resposta?.somas}
      totalRows={resposta?.total ?? 0}
      onQueryChange={(nova) => {
        setResposta(null);
        setConsulta(nova);
      }}
    >
      <DataGrid.Toolbar>
        <DataGrid.Search placeholder="Buscar cliente" />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}

const TONS = { true: 'danger', false: 'neutral' } as const;

function CelulaPropria() {
  const pedidos = useMemo(() => gerarPedidos(200), []);
  const colunas = useMemo<DataGridColumn<Pedido>[]>(
    () =>
      COLUNAS.map((coluna) =>
        coluna.id === 'urgente'
          ? {
              ...coluna,
              width: 120,
              renderCell: ({ row, text }) => <Badge tone={TONS[String(row.urgente) as 'true' | 'false']}>{text}</Badge>,
            }
          : coluna,
      ),
    [],
  );

  return <DataGrid columns={colunas} getRowId={idDoPedido} height={320} label="Pedidos com selo" rows={pedidos} />;
}

function AlturaAutomatica() {
  const [quantidade, setQuantidade] = useState(3);
  const pedidos = useMemo(() => gerarPedidos(quantidade), [quantidade]);

  return (
    <Stack>
      <div>
        <Button
          size="sm"
          type="button"
          variant="secondary"
          onClick={() => setQuantidade((atual) => (atual === 3 ? 40 : 3))}
        >
          {quantidade === 3 ? 'Mostrar 40 pedidos' : 'Mostrar 3 pedidos'}
        </Button>
      </div>
      <DataGrid
        columns={COLUNAS}
        getRowId={idDoPedido}
        height="auto"
        label="Pedidos em altura automática"
        maxHeight={360}
        rows={pedidos}
      />
    </Stack>
  );
}

function EstadoSalvo() {
  const [retrato, setRetrato] = useState<unknown>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('showcase-datagrid') ?? 'null');
    } catch {
      return null;
    }
  });
  const pedidos = useMemo(() => gerarPedidos(500), []);

  return (
    <div>
      <DataGrid
        columns={COLUNAS}
        getRowId={idDoPedido}
        height={320}
        initialState={retrato}
        label="Pedidos com estado salvo"
        pagination
        rows={pedidos}
        onStateChange={(novo) => {
          setRetrato(novo);
          try {
            sessionStorage.setItem('showcase-datagrid', JSON.stringify(novo));
          } catch {
            // Sem armazenamento, o exemplo só não lembra depois de recarregar.
          }
        }}
      >
        <DataGrid.Toolbar>
          <DataGrid.Search />
          <DataGrid.TableMenu />
        </DataGrid.Toolbar>
      </DataGrid>
      <pre className="note">{JSON.stringify(retrato, null, 2)}</pre>
    </div>
  );
}

function Edicao() {
  const [pedidos, setPedidos] = useState(() => gerarPedidos(40));
  const [ultima, setUltima] = useState<DataGridCellEdit<Pedido> | null>(null);
  const colunas = useMemo<DataGridColumn<Pedido>[]>(
    () => [
      { id: 'id', header: 'Pedido', width: 110 },
      {
        id: 'cliente',
        header: 'Cliente',
        flex: 2,
        minWidth: 180,
        editable: true,
        validate: (valor) => (String(valor).trim() === '' ? 'O cliente é obrigatório.' : null),
      },
      {
        id: 'cidade',
        header: 'Cidade',
        minWidth: 160,
        editable: true,
        renderEditor: ({ commit, error, errorId, onChange, value }) => (
          // pl-verificar-ignorar html-cru editor de célula personalizado, o exemplo mostra renderEditor
          <select
            aria-describedby={error ? errorId : undefined}
            aria-label="Cidade"
            value={String(value)}
            onChange={(evento) => onChange(evento.target.value)}
            onKeyDown={(evento) => evento.key === 'Enter' && commit()}
          >
            {CIDADES.map((cidade) => (
              <option key={cidade}>{cidade}</option>
            ))}
          </select>
        ),
      },
      {
        id: 'valor',
        header: 'Valor',
        type: 'currency',
        width: 150,
        editable: (pedido) => !pedido.urgente,
        validate: (valor) => (typeof valor === 'number' && valor < 0 ? 'O valor não pode ser negativo.' : null),
      },
    ],
    [],
  );

  return (
    <div>
      <DataGrid
        columns={colunas}
        getRowId={idDoPedido}
        height={320}
        label="Pedidos editáveis"
        rows={pedidos}
        onCellEdit={(edicao) => {
          setUltima(edicao);
          setPedidos((atuais) =>
            atuais.map((pedido) =>
              pedido.id === edicao.rowId ? { ...pedido, [edicao.columnId]: edicao.value } : pedido,
            ),
          );
        }}
      />
      <pre className="note">
        {ultima
          ? `${ultima.rowId} · ${ultima.columnId}: ${JSON.stringify(ultima.previousValue)} → ${JSON.stringify(ultima.value)}`
          : 'Enter, F2 ou duplo clique abrem a célula. O valor das linhas urgentes não edita.'}
      </pre>
    </div>
  );
}

function CopiarELinhasFixas() {
  const pedidos = useMemo(() => gerarPedidos(60), []);
  const resumo = useMemo<Pedido[]>(
    () => [
      {
        id: 'Total',
        cliente: `${pedidos.length} pedidos`,
        cidade: '',
        emissao: '',
        hora: '',
        valor: pedidos.reduce((soma, pedido) => soma + pedido.valor, 0),
        itens: pedidos.reduce((soma, pedido) => soma + pedido.itens, 0),
        urgente: false,
      },
    ],
    [pedidos],
  );

  return (
    <div>
      <DataGrid
        columns={COLUNAS.map((coluna) => ({ ...coluna, summary: undefined }))}
        copyable
        copyHeaders
        getRowId={idDoPedido}
        height={320}
        label="Pedidos para copiar"
        pinnedRows={resumo}
        rows={pedidos}
        selectionMode="multiple"
      />
      <pre className="note">
        Selecione linhas e tecle Ctrl+C: elas vão em TSV, com os títulos. Sem seleção, copia a célula com foco.
      </pre>
    </div>
  );
}

function Agrupamento() {
  const [agrupar, setAgrupar] = useState<readonly string[]>(['cidade']);
  const pedidos = useMemo(() => gerarPedidos(400), []);
  /* O valor do grupo aparece na primeira coluna: as que agrupam vêm primeiro. */
  const colunas = useMemo<DataGridColumn<Pedido>[]>(
    () => [
      { id: 'cidade', header: 'Cidade', width: 240, groupable: true },
      { id: 'cliente', header: 'Cliente', width: 240, groupable: true },
      { id: 'id', header: 'Pedido', width: 110 },
      { id: 'itens', header: 'Itens', type: 'number', width: 130, summary: 'avg' },
      { id: 'valor', header: 'Valor', type: 'currency', width: 170, summary: 'sum' },
    ],
    [],
  );

  return (
    <div>
      <SegmentedControl
        items={[
          { label: 'Cidade', value: 'cidade' },
          { label: 'Cidade e cliente', value: 'cidade,cliente' },
          { label: 'Nenhum', value: '' },
        ]}
        label="Agrupar por"
        value={agrupar.join(',')}
        onValueChange={(valor) => setAgrupar(valor ? valor.split(',') : [])}
      />
      <DataGrid
        columns={colunas}
        getRowId={idDoPedido}
        groupBy={agrupar}
        height={360}
        label="Pedidos agrupados"
        rows={pedidos}
        onGroupByChange={setAgrupar}
      >
        <DataGrid.Toolbar>
          <DataGrid.Search />
          <DataGrid.TableMenu />
        </DataGrid.Toolbar>
      </DataGrid>
    </div>
  );
}

function ConstrutorDeFiltros() {
  const [filtro, setFiltro] = useState<DataGridFilter>({ logic: 'and', conditions: [] });
  const pedidos = useMemo(() => gerarPedidos(300), []);

  return (
    <div>
      <DataGrid
        columns={COLUNAS}
        filter={filtro}
        getRowId={idDoPedido}
        height={320}
        label="Pedidos filtrados"
        rows={pedidos}
        onFilterChange={setFiltro}
      >
        <DataGrid.Toolbar>
          <DataGrid.Search />
          <DataGrid.FilterBuilder />
          <DataGrid.TableMenu />
        </DataGrid.Toolbar>
      </DataGrid>
      <pre className="note">{JSON.stringify(filtro, null, 2)}</pre>
    </div>
  );
}

function ColunasVirtuais() {
  const pedidos = useMemo(() => gerarPedidos(2000, 200), []);
  const colunas = useMemo(() => colunasCom(200), []);

  return (
    <DataGrid
      columns={colunas}
      getRowId={idDoPedido}
      height={320}
      label="Pedidos com 200 métricas"
      rows={pedidos}
      virtualizeColumns
    />
  );
}

/* A coluna de ações não vai ao arquivo, e o código sai com o prefixo que a tela não mostra. */
const COLUNAS_EXPORTAVEIS: DataGridColumn<Pedido>[] = [
  { ...COLUNAS[0], exportValue: (valor) => `PED-${String(valor)}` },
  ...COLUNAS.slice(1),
  {
    id: 'acoes',
    header: 'Ações',
    exportable: false,
    width: 90,
    searchable: false,
    filter: false,
    renderCell: ({ row }) => (
      <ButtonIcon icon={<IconChartBar size={14} />} label={`Abrir ${row.id}`} size="sm" tabIndex={-1} variant="ghost" />
    ),
  },
];

/** O CSV com o nome do arquivo do produto, um XLSX escrito pelo produto sem dependência e a matriz que um exportador recebe. */
function ExportacaoPorMecanismo() {
  const pedidos = useMemo(() => gerarPedidos(120), []);
  const api = useRef<DataGridApi>(null);
  const [matriz, setMatriz] = useState('');
  const exportadores = useMemo<DataGridExporter[]>(
    () => [
      createCsvExporter({ fileName: (modelo) => `${modelo.title} ${new Date().toISOString().slice(0, 10)}.csv` }),
      exportadorXlsx,
      {
        id: 'matriz',
        label: 'Matriz (demonstração)',
        export: (modelo) => setMatriz(JSON.stringify(dataGridExportMatrix(modelo, 'raw').rows.slice(0, 3))),
      },
    ],
    [],
  );

  return (
    <div>
      <DataGrid
        apiRef={api}
        columns={COLUNAS_EXPORTAVEIS}
        exporters={exportadores}
        getRowId={idDoPedido}
        height={280}
        label="Pedidos exportáveis"
        rows={pedidos}
      >
        <DataGrid.Toolbar>
          <DataGrid.Search />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const modelo = api.current?.getExportModel();
              setMatriz(
                modelo
                  ? `${modelo.rows.length} linhas, ${formatCurrency(Number(modelo.summary?.[5].value ?? 0))} em valor`
                  : '',
              );
            }}
          >
            Ler o modelo pela API
          </Button>
          <DataGrid.TableMenu />
        </DataGrid.Toolbar>
      </DataGrid>
      <pre className="note">
        {matriz || 'Busque, ordene e escolha Exportar > Matriz (demonstração) no menu da tabela.'}
      </pre>
    </div>
  );
}

function Modos() {
  return (
    <dl className="modes">
      <dt>Cliente</dt>
      <dd>
        Com <code>rows</code> inteiro, a grade busca, ordena e pagina sozinha. A busca compara o texto exibido, e não o
        valor cru: "1.250,00" acha a moeda que a pessoa vê. A ordenação é estável e deixa os vazios no fim.
      </dd>
      <dt>Servidor</dt>
      <dd>
        Com <code>dataMode="server"</code>, <code>rows</code> é a página atual e <code>totalRows</code> o total. Cada
        mudança de busca, ordem, página ou tamanho chega por <code>onQueryChange</code>, com a página de volta à
        primeira quando a busca ou a ordem mudam.
      </dd>
      <dt>Sem paginação</dt>
      <dd>Todas as linhas rolam na mesma área, desenhadas por janela: só as visíveis e uma margem estão no DOM.</dd>
      <dt>Estado salvo</dt>
      <dd>
        <code>onStateChange</code> entrega um retrato versionado da busca, da ordem e da página;{' '}
        <code>initialState</code> o restaura de uma vez, ignorando o que já não existe, como uma coluna removida. A
        seleção não entra no retrato.
      </dd>
      <dt>Master-detail</dt>
      <dd>
        <code>renderDetail</code> desenha o detalhe numa linha de largura total, logo abaixo da linha-mãe;{' '}
        <code>rowHasDetail</code> tira a seta de quem não tem. O conteúdo é livre: uma <code>DataGrid</code> dentro dele
        fica aninhada, sem rolagem própria, e rola com a de fora, em quantos níveis houver. O detalhe que sai da tela é
        desmontado; o estado dele, entregue por <code>state</code> e <code>setState</code>, e o das grades de dentro
        ficam guardados e voltam.
      </dd>
      <dt>Lateral do detalhe</dt>
      <dd>
        <code>DataGrid.DetailLayout</code> põe um conteúdo ao lado, como um gráfico, à direita, à esquerda ou num
        diálogo, com a proporção em <code>asideSize</code>, 40% por padrão. A grade não sabe o que há no lateral.
      </dd>
      <dt>Colunas</dt>
      <dd>
        O menu de cada título ordena, fixa à esquerda ou à direita, ajusta a largura ao conteúdo, move e oculta a
        coluna. A borda do título redimensiona, e o clique duplo nela ajusta ao conteúdo; arrastar o título move a
        coluna dentro da mesma área. A coluna redimensionada deixa de ser flexível. Tudo isso vive em{' '}
        <code>columnState</code> e entra no retrato do <code>onStateChange</code>.
      </dd>
      <dt>Grupos de cabeçalho</dt>
      <dd>
        Um item com <code>children</code> é um grupo, desenhado em caixa acima das colunas dele. O grupo sem subgrupo
        desce até os títulos; acima das colunas sem grupo fica um bloco só. Com <code>collapsible</code>, a seta do
        grupo recolhe e esconde as colunas marcadas com <code>hideWhenCollapsed</code>; o grupo recolhido fica em{' '}
        <code>columnState</code>.
      </dd>
      <dt>Menu da tabela</dt>
      <dd>
        <code>DataGrid.TableMenu</code>, na barra, mostra e oculta colunas, troca a densidade das linhas, abre os
        detalhes da tela, até dez, e recolhe todos, põe a grade em tela cheia, de onde Esc sai, e restaura o padrão. A
        densidade entra no retrato.
      </dd>
      <dt>Filtros</dt>
      <dd>
        O funil de cada título abre o filtro do tipo da coluna: texto, número, data, booleano ou conjunto de valores,
        com busca. Até duas condições por coluna, combinadas por E ou OU. O filtro é um dado, <code>filter</code>, com
        grupos E/OU em quantos níveis o produto montar; vai ao servidor na consulta e entra no retrato. Os operadores de
        cada tipo estão em <code>dataGridFilterOperators</code>, e <code>filterOperators</code> na coluna troca a lista.
        Com <code>filterApplyMode="button"</code>, só filtra no Aplicar.
      </dd>
      <dt>Sumarização</dt>
      <dd>
        <code>summary</code> na coluna, como <code>'sum'</code>, <code>'avg'</code>, <code>'count'</code>,{' '}
        <code>'min'</code> ou <code>'max'</code>, ou um agregador próprio, desenha a linha de totais presa ao rodapé,
        sobre as linhas filtradas de todas as páginas. No servidor, a consulta pede os agregados e{' '}
        <code>summaryValues</code> traz a resposta.
      </dd>
      <dt>Árvore</dt>
      <dd>
        <code>getChildren</code> devolve os filhos de cada linha, que entram na mesma grade, recuados, com{' '}
        <code>aria-level</code>, posição entre irmãos e a mesma expansão do detalhe. A busca e o filtro mantêm os
        ancestrais de quem atende e o ramo inteiro de quem atende; a ordem vale entre irmãos; a paginação é pelas
        raízes, e o total soma as raízes. Filhos <code>undefined</code> ainda não carregaram: com{' '}
        <code>rowHasChildren</code>, a seta aparece, a linha aberta fica em carga e <code>onExpandedIdsChange</code>{' '}
        avisa o produto. Não se combina com <code>renderDetail</code>.
      </dd>
      <dt>Exportação</dt>
      <dd>
        O menu da tabela exporta as colunas na ordem da tela e as linhas filtradas na ordem atual, com os totais; também
        só as selecionadas ou só a página. O CSV vem no núcleo, em UTF-8 com BOM e separador <code>;</code>, com número
        sem milhar e vírgula decimal, como a planilha em português lê. Na árvore, os ramos saem abertos, com o nível na
        primeira coluna. XLSX e PDF entram por <code>exporters</code>: cada exportador recebe o modelo, com o texto
        exibido e o valor cru de cada célula, e escreve o arquivo com a biblioteca que o produto escolher.
      </dd>
      <dt>Vazio, carregando e falha</dt>
      <dd>
        Sem linhas, a grade diz que não há registro, ou que nada atende à busca ou aos filtros, com o botão de limpar.{' '}
        <code>loading</code> cobre as linhas e marca a grade com <code>aria-busy</code>; <code>error</code> aparece no
        lugar delas, anunciado como alerta.
      </dd>
    </dl>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Master-detail em três níveis',
      descricao:
        'Pedidos, itens e entregas numa rolagem só. O botão de gráfico do item abre o lateral; nas entregas, a escolha entre tabela e gráfico volta depois de rolar ou recolher.',
      Previa: MasterDetail,
      largo: true,
      codigo:
        '<DataGrid\n  renderDetail={({ row, state, setState }) => (\n    <DataGrid.DetailLayout aside={…} asideTitle="Entregas">\n      <DataGrid label={`Itens de ${row.id}`} renderDetail={renderEntregas} … />\n    </DataGrid.DetailLayout>\n  )}\n  rowClickAction="expand"\n  …\n/>',
    },
    {
      titulo: 'Grupos de cabeçalho',
      descricao:
        'children agrupa colunas em quantos níveis houver. O grupo Financeiro recolhe: saem as colunas com hideWhenCollapsed. Cada coluna só se move dentro do próprio grupo.',
      Previa: GruposDeCabecalho,
      largo: true,
      codigo:
        "{\n  id: 'financeiro',\n  header: 'Financeiro',\n  collapsible: true,\n  children: [\n    { id: 'emissao', header: 'Emissão', hideWhenCollapsed: true },\n    { id: 'volume', header: 'Volume', children: [ … ] },\n  ],\n}",
    },
    {
      titulo: 'Árvore',
      descricao:
        'Plano de contas com os filhos como linhas da mesma grade. A busca mantém o caminho até a conta encontrada; a ordem vale entre irmãs; a conta Investimentos carrega as filhas ao abrir.',
      Previa: Arvore,
      largo: true,
      codigo:
        '<DataGrid\n  getChildren={(conta) => conta.filhas ?? carregadas[conta.id]}\n  rowHasChildren={temFilhas}\n  onExpandedIdsChange={carregar}\n  …\n/>',
    },
    {
      titulo: 'Modo servidor',
      descricao:
        'Busca, ordem e página vão ao servidor por onQueryChange, com os agregados pedidos; a grade mostra o que volta, inclusive os totais.',
      Previa: ModoServidor,
      largo: true,
      codigo:
        '<DataGrid\n  dataMode="server"\n  rows={resposta.linhas}\n  totalRows={resposta.total}\n  summaryValues={resposta.somas}\n  loading={carregando}\n  pagination\n  onQueryChange={buscar}\n  …\n/>',
    },
    {
      titulo: 'Célula própria',
      descricao: 'renderCell recebe a linha, o valor e o texto formatado.',
      Previa: CelulaPropria,
      largo: true,
      codigo:
        "{\n  id: 'urgente',\n  header: 'Urgente',\n  type: 'boolean',\n  renderCell: ({ row, text }) => <Badge tone={…}>{text}</Badge>,\n}",
    },
    {
      titulo: 'Edição de célula',
      descricao:
        'Enter, F2 ou duplo clique abrem a célula; Enter ou Tab confirmam; Esc cancela. O produto valida e troca a linha em rows. A cidade usa um editor próprio; o valor edita só nas linhas não urgentes.',
      Previa: Edicao,
      largo: true,
      codigo:
        "{\n  id: 'valor',\n  type: 'currency',\n  editable: (pedido) => !pedido.urgente,\n  validate: (valor) => (valor < 0 ? 'O valor não pode ser negativo.' : null),\n}\n\n<DataGrid onCellEdit={({ rowId, columnId, value }) => salvar(rowId, columnId, value)} … />",
    },
    {
      titulo: 'Copiar e linhas fixas',
      descricao:
        'copyable leva a seleção, ou a célula com foco, à área de transferência em TSV, e copyHeaders junta os títulos. pinnedRows fixa linhas do produto sob o título, fora da ordem, do filtro e da paginação.',
      Previa: CopiarELinhasFixas,
      largo: true,
      codigo: '<DataGrid\n  copyable\n  copyHeaders\n  pinnedRows={[totais]}\n  selectionMode="multiple"\n  …\n/>',
    },
    {
      titulo: 'Agrupar por coluna',
      descricao:
        'groupBy agrupa em níveis, no cliente. O grupo mostra o valor, a quantidade e o summary de cada coluna: aqui a soma do valor e a média dos itens. A coluna com groupable oferece o agrupamento no próprio menu.',
      Previa: Agrupamento,
      largo: true,
      codigo:
        "<DataGrid\n  groupBy={['cidade', 'cliente']}\n  onGroupByChange={setAgrupar}\n  columns={[{ id: 'valor', summary: 'sum' }, { id: 'cidade', groupable: true }, …]}\n  …\n/>",
    },
    {
      titulo: 'Construtor de filtros',
      descricao:
        'DataGrid.FilterBuilder monta condições de qualquer coluna, combinadas por E ou OU, em grupos. Escreve na mesma fatia filter do funil, então o estado é o do trio filter, defaultFilter e onFilterChange.',
      Previa: ConstrutorDeFiltros,
      largo: true,
      codigo:
        '<DataGrid filter={filtro} onFilterChange={setFiltro} …>\n  <DataGrid.Toolbar>\n    <DataGrid.FilterBuilder />\n  </DataGrid.Toolbar>\n</DataGrid>',
    },
    {
      titulo: 'Colunas virtuais',
      descricao:
        '200 colunas e 2.000 linhas. Com virtualizeColumns só as colunas que cruzam a tela, as fixas e a com foco estão no DOM.',
      Previa: ColunasVirtuais,
      largo: true,
      codigo: '<DataGrid columns={duzentasColunas} rows={pedidos} virtualizeColumns />',
    },
    {
      titulo: 'Exportação por mecanismo',
      descricao:
        'CSV vem no núcleo, e createCsvExporter dá o nome do arquivo. XLSX e PDF entram por exporters, sem dependência na biblioteca: o exportador do produto recebe o modelo, com o type, o align e a width de cada coluna e o texto e o valor cru de cada célula. O Excel deste exemplo é escrito pelo próprio exemplo, sem dependência nova: número e moeda saem como número, data como data. A coluna de ações tem exportable: false, e o código do pedido sai pelo exportValue. apiRef lê o mesmo modelo fora do menu.',
      Previa: ExportacaoPorMecanismo,
      largo: true,
      codigo:
        "import { createCsvExporter, type DataGridExporter } from '@plenustech/design-system';\n\n// O CSV do núcleo, com o nome do arquivo do produto.\nconst exportadorCsv = createCsvExporter({ fileName: (modelo) => `${modelo.title} ${hoje}.csv` });\n\n// XLSX escrito pelo produto, sem dependência: um ZIP sem compressão com as partes mínimas da planilha.\n// Cada coluna do modelo traz type, align e width; cada célula, o texto da tela e o valor cru.\nconst exportadorXlsx: DataGridExporter = {\n  id: 'xlsx',\n  label: 'Excel',\n  export: (modelo) => {\n    const linhas = modelo.rows.map((row) =>\n      row.cells.map((cell, i) => {\n        const { type } = modelo.columns[i];\n        if ((type === 'number' || type === 'currency') && typeof cell.value === 'number') return numero(cell.value, type);\n        if (type === 'date' || type === 'datetime') return data(cell.value, type);\n        if (type === 'boolean') return booleano(cell.value);\n        return texto(cell.text);\n      }),\n    );\n    baixar(zip(planilha(modelo.columns, linhas)), `${modelo.title}.xlsx`);\n  },\n};\n\nconst colunas = [\n  { id: 'id', header: 'Pedido', exportValue: (valor) => `PED-${valor}` },\n  // …\n  { id: 'acoes', header: 'Ações', exportable: false, renderCell: … },\n];\n\n<DataGrid columns={colunas} exporters={[exportadorCsv, exportadorXlsx]} apiRef={api} … />\n// Fora do menu: api.current.getExportModel('filtered' | 'selected' | 'page')",
    },
    {
      titulo: 'Altura automática',
      descricao:
        'Com height="auto", a grade cresce com as linhas até o maxHeight, e só então rola. Com três pedidos, não sobra espaço vazio embaixo.',
      Previa: AlturaAutomatica,
      largo: true,
      codigo: '<DataGrid height="auto" maxHeight={360} … />',
    },
    {
      titulo: 'Estado salvo',
      descricao: 'Ordene, busque ou mude de página e recarregue: o retrato volta pelo initialState.',
      Previa: EstadoSalvo,
      largo: true,
      codigo: '<DataGrid\n  initialState={salvo}\n  onStateChange={salvar}\n  …\n/>',
    },
  ],
  Modos,
  teclado: [
    { teclas: ['Tab'], acao: 'Entra na grade pela última célula com foco e sai dela; uma parada só.' },
    { teclas: ['↑', '↓', '←', '→'], acao: 'Anda entre as células, do cabeçalho até a última linha.' },
    {
      teclas: ['←'],
      acao: 'Na primeira coluna de uma linha filha ou de um grupo, volta à linha-mãe ou à linha do grupo.',
    },
    { teclas: ['Home', 'End'], acao: 'Primeira e última célula da linha.' },
    { teclas: ['Ctrl+Home', 'Ctrl+End'], acao: 'Primeira célula do cabeçalho e última da grade.' },
    { teclas: ['PageUp', 'PageDown'], acao: 'Uma tela de linhas para cima ou para baixo.' },
    {
      teclas: ['Enter'],
      acao: 'No cabeçalho, ordena; com Shift, soma a coluna à ordem. Na linha, faz a ação do clique ou entra no controle. No detalhe, entra no conteúdo.',
    },
    {
      teclas: ['Ctrl+Enter'],
      acao: 'No cabeçalho, abre o menu da coluna. Na linha, abre ou recolhe o detalhe ou os filhos.',
    },
    { teclas: ['Ctrl+Shift+←', 'Ctrl+Shift+→'], acao: 'No cabeçalho, move a coluna, sem passar da divisa das fixas.' },
    { teclas: ['Alt+↓'], acao: 'No cabeçalho, abre o filtro da coluna. Esc fecha e volta ao título.' },
    { teclas: ['F2'], acao: 'Entra no controle da célula; na célula editável, abre a edição.' },
    {
      teclas: ['Enter', 'Tab'],
      acao: 'Na célula em edição, confirma o valor. Com recusa do produto, a edição fica aberta.',
    },
    { teclas: ['Esc'], acao: 'Na célula em edição, cancela e devolve o foco à célula.' },
    { teclas: ['Ctrl+C'], acao: 'Com copyable, copia em TSV as linhas selecionadas ou a célula com foco.' },
    { teclas: ['Esc'], acao: 'Sai do controle e volta à célula; numa grade aninhada, volta ao detalhe da linha-mãe.' },
    { teclas: ['Espaço'], acao: 'Seleciona a linha; com Shift, a faixa desde a última. No cabeçalho, todas.' },
  ],
  garantias: [
    {
      garantia: 'Grade nomeada',
      como: (
        <>
          role=&quot;grid&quot;, <code>aria-rowcount</code> com o total real e <code>aria-rowindex</code> absoluto.
        </>
      ),
      teste: 'DataGrid.test.tsx',
    },
    {
      garantia: 'Ordem anunciada',
      como: (
        <>
          <code>aria-sort</code> no cabeçalho e região viva: "Ordenado por Total, crescente".
        </>
      ),
      teste: 'DataGrid.test.tsx',
    },
    {
      garantia: 'Uma parada de Tab',
      como: 'Tabindex móvel: só a célula com foco recebe 0, e ela continua montada fora da janela virtual.',
      teste: 'DataGrid.test.tsx',
    },
    {
      garantia: 'Detalhe nomeado',
      como: (
        <>
          role=&quot;treegrid&quot;, <code>aria-expanded</code> e <code>aria-level</code> nas linhas com detalhe; o
          detalhe é uma célula só, com <code>aria-colspan</code> e o nome da linha-mãe.
        </>
      ),
      teste: 'DataGrid.test.tsx',
    },
    {
      garantia: 'Estado que sobrevive',
      como: 'O estado do detalhe e o das grades aninhadas ficam guardados pelo caminho da linha e voltam ao remontar.',
      teste: 'DataGrid.test.tsx',
    },
    {
      garantia: 'Edição anunciada',
      como: 'A abertura, a confirmação, o cancelamento e a recusa vão à região viva; o campo leva aria-invalid e aria-describedby apontando a mensagem.',
      teste: 'DataGridOnDemand.test.tsx',
    },
    {
      garantia: 'Grupos de linhas',
      como: 'role="treegrid", aria-expanded, aria-level, aria-posinset e aria-setsize na linha do grupo; o grupo abre por Enter, Espaço e clique.',
      teste: 'DataGridOnDemand.test.tsx',
    },
    {
      garantia: 'Colunas virtuais posicionadas',
      como: 'aria-colcount com o total e aria-colindex real em cada célula desenhada; a coluna com foco nunca sai do DOM.',
      teste: 'DataGridOnDemand.test.tsx',
    },
    {
      garantia: 'Dois modos de teclado',
      como: 'Enter ou F2 entra no controle da célula; Esc volta; Tab circula dentro dela.',
      teste: 'DataGrid.test.tsx',
    },
  ],
  notaDaApi:
    'Cada fatia de estado vem no trio valor, padrão e aviso: sort, search, filter, page, pageSize, selectedIds, expandedIds, columnState e density. Além destas, as propriedades nativas de <div>.',
  api: [
    { nome: 'label', tipo: 'string', descricao: 'Obrigatória. Nome da grade.' },
    {
      nome: 'columns',
      tipo: 'DataGridColumn<Row>[]',
      descricao:
        "Obrigatória. Colunas como dados: id, header, type ('text', 'number', 'currency', 'date', 'time', 'datetime' ou 'boolean'), largura, filter, filterOperators, filterOptions, summary e slots.",
    },
    {
      nome: 'rows',
      tipo: 'readonly Row[]',
      descricao: 'Obrigatória. Todas as linhas, ou a página atual no modo servidor.',
    },
    { nome: 'getRowId', tipo: '(row: Row) => string', descricao: 'Obrigatória. Chave estável de cada linha.' },
    { nome: 'dataMode', tipo: "'client' | 'server'", padrao: "'client'", descricao: 'Quem busca, ordena e pagina.' },
    { nome: 'totalRows', tipo: 'number', descricao: 'Total de linhas no modo servidor.' },
    {
      nome: 'onQueryChange',
      tipo: '(query: DataGridQuery) => void',
      descricao: 'No modo servidor, a consulta a cada mudança.',
    },
    {
      nome: 'sort',
      tipo: 'DataGridSortItemInput[]',
      descricao: 'Ordem em vários níveis: { columnId, direction }, com direction "ascending" ou "descending".',
    },
    { nome: 'search', tipo: 'string', descricao: 'Busca global sobre o texto exibido.' },
    {
      nome: 'filter',
      tipo: 'DataGridFilter',
      descricao:
        'Condições { columnId, operator, value } em grupos { logic, conditions }, E ou OU. O funil edita a da coluna. Na coluna numérica, value é número, e na faixa as duas pontas também.',
    },
    {
      nome: 'filterApplyMode',
      tipo: "'immediate' | 'button'",
      padrao: "'immediate'",
      descricao: 'Filtra ao escrever, depois de uma pausa, ou só no Aplicar do painel.',
    },
    {
      nome: 'summaryValues',
      tipo: 'Record<string, unknown>',
      descricao: 'No modo servidor, os agregados da linha de totais, pelo id da coluna.',
    },
    {
      nome: 'pagination',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Divide em páginas, com a paginação no rodapé.',
    },
    { nome: 'page', tipo: 'number', descricao: 'Página atual, a partir de 1.' },
    { nome: 'pageSize', tipo: 'number', padrao: 'pageSizeOptions[0]', descricao: 'Linhas por página.' },
    {
      nome: 'pageSizeOptions',
      tipo: 'readonly number[]',
      padrao: '[25, 50, 100]',
      descricao: 'Tamanhos oferecidos no rodapé.',
    },
    {
      nome: 'selectionMode',
      tipo: "'none' | 'single' | 'multiple'",
      padrao: "'none'",
      descricao: 'Caixa de seleção na primeira coluna.',
    },
    { nome: 'selectedIds', tipo: 'readonly string[]', descricao: 'Linhas selecionadas, pelas chaves.' },
    {
      nome: 'renderDetail',
      tipo: '(context: DataGridDetailContext<Row>) => ReactNode',
      descricao: 'Conteúdo do detalhe: row, level, state e setState. Uma DataGrid dentro dele fica aninhada.',
    },
    { nome: 'rowHasDetail', tipo: '(row: Row) => boolean', descricao: 'Quais linhas têm detalhe. Sem ela, todas.' },
    {
      nome: 'getChildren',
      tipo: '(row: Row) => readonly Row[] | undefined',
      descricao: 'Árvore: os filhos de cada linha, na mesma grade; undefined enquanto não carregaram.',
    },
    {
      nome: 'rowHasChildren',
      tipo: '(row: Row) => boolean',
      descricao: 'Na árvore, se a linha tem filhos ainda não carregados.',
    },
    {
      nome: 'expandedIds',
      tipo: 'readonly string[]',
      descricao:
        'Linhas com o detalhe aberto, ou grupos abertos com groupBy, pelas chaves. A chave do grupo sai de dataGridGroupKey.',
    },
    {
      nome: 'expandMode',
      tipo: "'single' | 'multiple'",
      padrao: "'multiple'",
      descricao: 'Na single, abrir um detalhe fecha o outro.',
    },
    {
      nome: 'rowClickAction',
      tipo: "'none' | 'expand' | 'select' | 'activate'",
      padrao: "'none'",
      descricao: 'Ação do clique na linha e do Enter sobre ela.',
    },
    { nome: 'onRowActivate', tipo: '(row: Row) => void', descricao: "Com rowClickAction='activate', abre o registro." },
    {
      nome: 'columnState',
      tipo: 'DataGridColumnState',
      descricao: 'Ordem, ocultas, fixas e larguras dadas pela pessoa. Em defaultColumnState, pode ser parcial.',
    },
    {
      nome: 'density',
      tipo: "'compact' | 'normal' | 'comfortable'",
      padrao: "'normal'",
      descricao: 'Altura das linhas: 32, 40 ou 48 pixels.',
    },
    { nome: 'initialState', tipo: 'unknown', descricao: 'Retrato salvo, aplicado de uma vez na montagem.' },
    {
      nome: 'onStateChange',
      tipo: '(snapshot: DataGridSnapshot) => void',
      descricao: 'Retrato versionado a cada mudança.',
    },
    {
      nome: 'exporters',
      tipo: 'readonly DataGridExporter[]',
      padrao: '[dataGridCsvExporter]',
      descricao: 'Formatos do menu da tabela: { id, label, export(model) }.',
    },
    {
      nome: 'copyable',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Ctrl+C copia em TSV as linhas selecionadas ou, sem seleção, a célula com foco.',
    },
    {
      nome: 'copyHeaders',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Com copyable, a primeira linha copiada leva os títulos.',
    },
    {
      nome: 'pinnedRows',
      tipo: 'readonly Row[]',
      descricao: 'Linhas fixas sob o título, fora da ordem, do filtro, da paginação e da seleção.',
    },
    {
      nome: 'groupBy',
      tipo: 'readonly string[]',
      descricao:
        'Ids das colunas que agrupam as linhas, em níveis. Também defaultGroupBy e onGroupByChange. Só no cliente e fora da árvore.',
    },
    {
      nome: 'onCellEdit',
      tipo: '(edit: DataGridCellEdit<Row>) => void',
      descricao: 'Valor novo de uma célula editable: { row, rowId, columnId, value, previousValue }.',
    },
    {
      nome: 'virtualizeColumns',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Desenha só as colunas que cruzam a tela, as fixas e a com foco.',
    },
    {
      nome: 'apiRef',
      tipo: 'Ref<DataGridApi>',
      descricao: 'getExportModel(scope) devolve as colunas e as linhas do escopo, com o texto e o valor cru.',
    },
    {
      nome: 'dataGridExportMatrix',
      tipo: '(model, values) => DataGridExportMatrix',
      descricao:
        "values é DataGridExportValues. Converte o modelo em { header, rows, summary }, com o texto exibido ('text') ou o valor cru ('raw'), o formato das bibliotecas de planilha.",
    },
    {
      nome: 'dataGridGroupKey',
      tipo: '(values: readonly string[]) => string',
      descricao:
        "Chave do grupo em expandedIds: os valores do grupo, do primeiro nível ao dele, como a célula os mostra: com ['Sul'], abre o grupo Sul. O formato da chave não é contrato.",
    },
    {
      nome: 'FilterBuilder · label / className',
      tipo: 'DataGridFilterBuilderProps',
      padrao: "'Filtros'",
      descricao:
        'Nome do botão e classe. Botão e painel do construtor de filtros, dentro do DataGrid.Toolbar. Escreve no mesmo filter do funil e mostra quantas condições filtram.',
    },
    {
      nome: 'columns[].editable / parse / validate / renderEditor',
      tipo: 'boolean | (row) => boolean; (input, row) => unknown; (value, row) => string | null; (context) => ReactNode',
      descricao:
        'Edição da célula: quais células edita, como converte o texto, a recusa do produto e o editor próprio, que recebe o contexto da edição (o tipo DataGridEditorContext). A célula editável é descrita ao leitor de tela.',
    },
    {
      nome: 'columns[].groupable',
      tipo: 'boolean',
      descricao: 'Põe "Agrupar linhas por esta coluna" no menu da coluna.',
    },
    { nome: 'loading', tipo: 'boolean', padrao: 'false', descricao: 'Cobre as linhas e marca aria-busy.' },
    { nome: 'error', tipo: 'ReactNode', descricao: 'Falha mostrada no lugar das linhas.' },
    { nome: 'emptyMessage', tipo: 'ReactNode', descricao: 'Texto da grade vazia.' },
    {
      nome: 'height',
      tipo: "number | 'fill' | 'auto'",
      padrao: '480',
      descricao:
        'Altura da área rolável, em pixels, com a calha da barra vertical reservada. Com fill, ocupa a altura imposta pelo contêiner e mantém 480 sem altura imposta. Com auto, cresce com as linhas até o maxHeight. Não vale na grade aninhada.',
    },
    {
      nome: 'maxHeight',
      tipo: 'number',
      descricao:
        'Com height="auto", a altura máxima da área rolável, em pixels; dali em diante a grade rola. Sem ele, mostra todas as linhas.',
    },
  ],
};
