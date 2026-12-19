import { useState } from 'react';
import { Card, Text, type TableSort } from '@plenustech/design-system';
import { PEDIDOS, type Pedido } from '../dados';
import {
  AbasDeVisoes,
  BarraDeBusca,
  PainelDeFiltros,
  RodapeDaLista,
  SEM_FILTROS,
  TabelaDePedidos,
  contar,
  ordenar,
  type Visao,
} from '../telas/PedidosPecas';
import type { Fragmento } from '../telas';

function PreviaDasVisoes() {
  const [visao, setVisao] = useState<Visao>('todos');

  return (
    <Card>
      <Card.Body flush>
        <AbasDeVisoes
          aoMudar={setVisao}
          renderizar={(chave) => (
            <div style={{ padding: 'var(--pl-space-4)' }}>
              <Text tone="secondary">{contar(chave)} pedidos nesta visão.</Text>
            </div>
          )}
          visao={visao}
        />
      </Card.Body>
    </Card>
  );
}

function PreviaDaBusca() {
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);

  return (
    <Card>
      <Card.Body flush>
        <BarraDeBusca
          aberto={aberto}
          aoAlternarPainel={() => setAberto(!aberto)}
          aoBuscar={setBusca}
          ativos={2}
          busca={busca}
        />
      </Card.Body>
    </Card>
  );
}

function PreviaDaTabela() {
  const [ordem, setOrdem] = useState<TableSort>({ column: 'data', direction: 'descending' });
  const [selecionados, setSelecionados] = useState<readonly string[]>([]);
  const pedidos: readonly Pedido[] = ordenar(PEDIDOS, ordem).slice(0, 5);

  return (
    <Card>
      <Card.Body flush>
        <TabelaDePedidos
          aoOrdenar={setOrdem}
          aoSelecionar={setSelecionados}
          ordem={ordem}
          pedidos={pedidos}
          selecionados={selecionados}
        />
      </Card.Body>
    </Card>
  );
}

function PreviaDoRodape() {
  const [pagina, setPagina] = useState(1);

  return (
    <Card>
      <Card.Body flush>
        <RodapeDaLista aoMudarPagina={setPagina} pagina={pagina} selecionados={3} total={PEDIDOS.length} />
      </Card.Body>
    </Card>
  );
}

/** Abaixo de 900px o `SidePanel` vira gaveta modal: aberta na montagem, tomaria o foco da página. */
function janelaEstreita() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 899.98px)').matches;
}

function PreviaDoPainel() {
  const [aberto, setAberto] = useState(() => !janelaEstreita());
  const [filtros, setFiltros] = useState(SEM_FILTROS);
  const ativos = [filtros.situacao !== 'todas', filtros.vendedor !== 'todos'].filter(Boolean).length;

  return (
    <div className="fragmento-painel">
      <div className="fragmento-painel-pagina">
        <Card>
          <Card.Body flush>
            <BarraDeBusca
              aberto={aberto}
              aoAlternarPainel={() => setAberto(!aberto)}
              aoBuscar={() => undefined}
              ativos={ativos}
              busca=""
            />
          </Card.Body>
        </Card>
      </div>
      <PainelDeFiltros
        aberto={aberto}
        aoAbrirOuFechar={setAberto}
        aoConcluir={() => setAberto(false)}
        aoMudar={setFiltros}
        filtros={filtros}
      />
    </div>
  );
}

export const fragmentsDePedidos: readonly Fragmento[] = [
  {
    id: 'visoes-salvas',
    nome: 'Visões salvas',
    descricao: 'Abas sobre a mesma lista, uma para cada recorte que a equipe usa sempre, com a contagem no rótulo.',
    componentes: ['Card', 'Tabs'],
    pattern: 'visoes-salvas',
    Previa: PreviaDasVisoes,
    largura: true,
    codigo: `const [visao, setVisao] = useState('todos');

<Card>
  <Card.Body flush>
    <Tabs
      label="Visões salvas"
      items={[
        { key: 'todos', label: \`Todos (\${contar('todos')})\`, content: <Lista visao="todos" /> },
        { key: 'aprovacao', label: \`Aguardando aprovação (\${contar('aprovacao')})\`, content: <Lista visao="aprovacao" /> },
        { key: 'separacao', label: \`Em separação (\${contar('separacao')})\`, content: <Lista visao="separacao" /> },
        { key: 'atrasado', label: \`Atrasados (\${contar('atrasado')})\`, content: <Lista visao="atrasado" /> },
      ]}
      selectedKey={visao}
      onSelectedKeyChange={setVisao}
    />
  </Card.Body>
</Card>`,
  },
  {
    id: 'busca-e-filtros',
    nome: 'Busca e botão de filtros',
    descricao: 'A faixa acima da tabela: o campo de busca e o botão Filtros, com a contagem dos filtros aplicados.',
    componentes: ['Table.Toolbar', 'InputText', 'Button', 'Badge', 'VisuallyHidden'],
    pattern: 'barra-da-tabela',
    Previa: PreviaDaBusca,
    largura: true,
    codigo: `const [busca, setBusca] = useState('');
const [painelAberto, setPainelAberto] = useState(false);

<Table.Toolbar label="Busca e filtros dos pedidos">
  <InputText
    aria-label="Buscar pedido"
    icon={<IconSearch />}
    onValueChange={setBusca}
    placeholder="Buscar por cliente ou número"
    type="search"
    value={busca}
  />
  <Button aria-expanded={painelAberto} onClick={() => setPainelAberto(!painelAberto)} variant="secondary">
    <IconFilter />
    Filtros
    {ativos > 0 && (
      <>
        <Badge tone="info">{ativos}</Badge>
        <VisuallyHidden>{' aplicados'}</VisuallyHidden>
      </>
    )}
  </Button>
</Table.Toolbar>`,
  },
  {
    id: 'tabela-com-selecao',
    nome: 'Tabela com seleção e situação',
    descricao:
      'A grade de pedidos: seleção múltipla, colunas ordenáveis, a situação num selo e o total alinhado à direita.',
    componentes: ['Table', 'Badge'],
    Previa: PreviaDaTabela,
    largura: true,
    codigo: `const [ordem, setOrdem] = useState<TableSort>({ column: 'data', direction: 'descending' });
const [selecionados, setSelecionados] = useState<readonly string[]>([]);

<Table
  label="Pedidos"
  onSelectedIdsChange={setSelecionados}
  onSortChange={setOrdem}
  rows={pedidos}
  selectedIds={selecionados}
  selectionMode="multiple"
  sort={ordem}
>
  <Table.Header>
    <Table.Column id="numero" sortable width="96px">Pedido</Table.Column>
    <Table.Column id="cliente" sortable>Cliente</Table.Column>
    <Table.Column hideBelow="md" id="data" sortable width="104px">Data</Table.Column>
    <Table.Column id="situacao" width="176px">Situação</Table.Column>
    <Table.Column id="total" numeric sortable width="120px">Total</Table.Column>
  </Table.Header>
  <Table.Body items={pedidos}>
    {(pedido) => (
      <Table.Row id={pedido.id} label={\`Selecionar pedido \${pedido.numero}\`}>
        <Table.Cell><a href={\`/pedidos/\${pedido.numero}\`}>#{pedido.numero}</a></Table.Cell>
        <Table.Cell>{pedido.cliente}</Table.Cell>
        <Table.Cell>{formatDate(pedido.data)}</Table.Cell>
        <Table.Cell><Badge tone={SITUACOES[pedido.situacao].tom}>{SITUACOES[pedido.situacao].rotulo}</Badge></Table.Cell>
        <Table.Cell>{formatCurrency(pedido.total)}</Table.Cell>
      </Table.Row>
    )}
  </Table.Body>
</Table>`,
  },
  {
    id: 'rodape-da-lista',
    nome: 'Rodapé com resumo e paginação',
    descricao: 'O pé do cartão: quantos itens estão selecionados à esquerda e a paginação à direita.',
    componentes: ['Card', 'Pagination', 'Text'],
    Previa: PreviaDoRodape,
    largura: true,
    codigo: `const [pagina, setPagina] = useState(1);

<Card.Footer
  start={
    selecionados > 0 && (
      <Text tone="tertiary" variant="caption">
        {selecionados === 1 ? '1 selecionado' : \`\${selecionados} selecionados\`}
      </Text>
    )
  }
>
  <Pagination onPageChange={setPagina} page={pagina} pageSize={8} totalItems={total} />
</Card.Footer>`,
  },
  {
    id: 'painel-de-filtros',
    nome: 'Painel lateral de filtros',
    descricao:
      'O painel que abre ao lado da página com um campo por critério. Limpar volta ao padrão; Concluir fecha e devolve o foco ao botão.',
    componentes: ['SidePanel', 'Select', 'Stack', 'Button'],
    pattern: 'painel-de-filtros',
    Previa: PreviaDoPainel,
    largura: true,
    codigo: `const [filtros, setFiltros] = useState({ situacao: 'todas', vendedor: 'todos' });
const [painelAberto, setPainelAberto] = useState(false);
const gatilho = useRef<HTMLButtonElement>(null);

<SidePanel
  footer={
    <>
      <Button onClick={() => setFiltros({ situacao: 'todas', vendedor: 'todos' })} variant="secondary">
        Limpar
      </Button>
      <Button
        onClick={() => {
          setPainelAberto(false);
          gatilho.current?.focus();
        }}
      >
        Concluir
      </Button>
    </>
  }
  onOpenChange={setPainelAberto}
  open={painelAberto}
  title="Filtros"
>
  <Stack>
    <Select
      label="Situação"
      onValueChange={(situacao) => setFiltros({ ...filtros, situacao })}
      options={[
        { label: 'Todas', value: 'todas' },
        { label: 'Aguardando aprovação', value: 'aprovacao' },
        { label: 'Em separação', value: 'separacao' },
      ]}
      value={filtros.situacao}
    />
    <Select
      label="Vendedor"
      onValueChange={(vendedor) => setFiltros({ ...filtros, vendedor })}
      options={[{ label: 'Todos', value: 'todos' }, { label: 'Ana Ribeiro', value: 'Ana Ribeiro' }]}
      value={filtros.vendedor}
    />
  </Stack>
</SidePanel>`,
  },
];
