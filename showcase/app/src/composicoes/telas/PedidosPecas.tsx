import type { ReactNode, Ref } from 'react';
import {
  Badge,
  Button,
  Card,
  IconFilter,
  IconSearch,
  InputText,
  Pagination,
  Select,
  SidePanel,
  Stack,
  Table,
  Tabs,
  Text,
  VisuallyHidden,
  formatCurrency,
  formatDate,
  type TableSort,
} from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { PEDIDOS, SITUACOES, VENDEDORES, type Pedido, type SituacaoDoPedido } from '../dados';
import { SeloDaSituacao } from '../Pagina';

export const POR_PAGINA = 8;

export type Visao = 'todos' | SituacaoDoPedido;

export const VISOES: { chave: Visao; rotulo: string }[] = [
  { chave: 'todos', rotulo: 'Todos' },
  { chave: 'aprovacao', rotulo: 'Aguardando aprovação' },
  { chave: 'separacao', rotulo: 'Em separação' },
  { chave: 'atrasado', rotulo: 'Atrasados' },
];

export interface Filtros {
  situacao: string;
  vendedor: string;
}

export const SEM_FILTROS: Filtros = { situacao: 'todas', vendedor: 'todos' };

export const contar = (visao: Visao) =>
  PEDIDOS.filter((pedido) => visao === 'todos' || pedido.situacao === visao).length;

export function ordenar(pedidos: readonly Pedido[], { column, direction }: TableSort) {
  const sentido = direction === 'ascending' ? 1 : -1;
  const valor = (pedido: Pedido) =>
    column === 'data' ? pedido.data.getTime() : (pedido[column as keyof Pedido] as string | number);

  return [...pedidos].sort((a, b) => (valor(a) > valor(b) ? sentido : valor(a) < valor(b) ? -sentido : 0));
}

interface AbasDeVisoesProps {
  aoMudar: (visao: Visao) => void;
  renderizar: (visao: Visao) => ReactNode;
  visao: Visao;
}

export function AbasDeVisoes({ aoMudar, renderizar, visao }: AbasDeVisoesProps) {
  return (
    <Tabs
      items={VISOES.map(({ chave, rotulo }) => ({
        key: chave,
        label: `${rotulo} (${contar(chave)})`,
        content: renderizar(chave),
      }))}
      label="Visões salvas"
      onSelectedKeyChange={(chave) => aoMudar(chave as Visao)}
      selectedKey={visao}
    />
  );
}

interface BarraDeBuscaProps {
  aberto: boolean;
  aoAlternarPainel: () => void;
  aoBuscar: (busca: string) => void;
  ativos: number;
  busca: string;
  gatilho?: Ref<HTMLButtonElement>;
}

export function BarraDeBusca({ aberto, aoAlternarPainel, aoBuscar, ativos, busca, gatilho }: BarraDeBuscaProps) {
  return (
    <Table.Toolbar label="Busca e filtros dos pedidos">
      <InputText
        aria-label="Buscar pedido"
        icon={<IconSearch />}
        onValueChange={aoBuscar}
        placeholder="Buscar por cliente ou número"
        type="search"
        value={busca}
      />
      <Button aria-expanded={aberto} onClick={aoAlternarPainel} ref={gatilho} variant="secondary">
        <IconFilter />
        Filtros
        {ativos > 0 && (
          <>
            <Badge tone="info">{ativos}</Badge>
            <VisuallyHidden>{' aplicados'}</VisuallyHidden>
          </>
        )}
      </Button>
    </Table.Toolbar>
  );
}

interface TabelaDePedidosProps {
  aoOrdenar: (ordem: TableSort) => void;
  aoSelecionar: (ids: readonly string[]) => void;
  ordem: TableSort;
  pedidos: readonly Pedido[];
  selecionados: readonly string[];
}

export function TabelaDePedidos({ aoOrdenar, aoSelecionar, ordem, pedidos, selecionados }: TabelaDePedidosProps) {
  return (
    <Table
      label="Pedidos"
      onSelectedIdsChange={aoSelecionar}
      onSortChange={aoOrdenar}
      rows={pedidos}
      selectedIds={selecionados}
      selectionMode="multiple"
      sort={ordem}
    >
      <Table.Header>
        <Table.Column id="numero" sortable width="96px">
          Pedido
        </Table.Column>
        <Table.Column id="cliente" sortable>
          Cliente
        </Table.Column>
        <Table.Column hideBelow="md" id="data" sortable width="104px">
          Data
        </Table.Column>
        <Table.Column id="situacao" width="176px">
          Situação
        </Table.Column>
        <Table.Column id="total" numeric sortable width="120px">
          Total
        </Table.Column>
      </Table.Header>
      <Table.Body items={pedidos}>
        {(pedido) => (
          <Table.Row id={pedido.id} label={`Selecionar pedido ${pedido.numero}`}>
            <Table.Cell>
              <a href={`${CAMINHO_DAS_COMPOSICOES}/pedido`}>#{pedido.numero}</a>
            </Table.Cell>
            <Table.Cell>{pedido.cliente}</Table.Cell>
            <Table.Cell>{formatDate(pedido.data)}</Table.Cell>
            <Table.Cell>
              <SeloDaSituacao situacao={SITUACOES[pedido.situacao]} />
            </Table.Cell>
            <Table.Cell>{formatCurrency(pedido.total)}</Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table>
  );
}

interface RodapeDaListaProps {
  aoMudarPagina: (pagina: number) => void;
  pagina: number;
  selecionados: number;
  total: number;
}

export function RodapeDaLista({ aoMudarPagina, pagina, selecionados, total }: RodapeDaListaProps) {
  return (
    <Card.Footer
      start={
        selecionados > 0 && (
          <Text tone="tertiary" variant="caption">
            {selecionados === 1 ? '1 selecionado' : `${selecionados} selecionados`}
          </Text>
        )
      }
    >
      <Pagination onPageChange={aoMudarPagina} page={pagina} pageSize={POR_PAGINA} totalItems={total} />
    </Card.Footer>
  );
}

interface PainelDeFiltrosProps {
  aberto: boolean;
  aoAbrirOuFechar: (aberto: boolean) => void;
  aoConcluir: () => void;
  aoMudar: (filtros: Filtros) => void;
  filtros: Filtros;
}

export function PainelDeFiltros({ aberto, aoAbrirOuFechar, aoConcluir, aoMudar, filtros }: PainelDeFiltrosProps) {
  return (
    <SidePanel
      footer={
        <>
          <Button onClick={() => aoMudar(SEM_FILTROS)} variant="secondary">
            Limpar
          </Button>
          <Button onClick={aoConcluir}>Concluir</Button>
        </>
      }
      onOpenChange={aoAbrirOuFechar}
      open={aberto}
      title="Filtros"
    >
      <Stack>
        <Select
          label="Situação"
          onValueChange={(situacao) => aoMudar({ ...filtros, situacao })}
          options={[
            { label: 'Todas', value: 'todas' },
            ...Object.entries(SITUACOES).map(([value, { rotulo }]) => ({ label: rotulo, value })),
          ]}
          value={filtros.situacao}
        />
        <Select
          label="Vendedor"
          onValueChange={(vendedor) => aoMudar({ ...filtros, vendedor })}
          options={[{ label: 'Todos', value: 'todos' }, ...VENDEDORES.map((nome) => ({ label: nome, value: nome }))]}
          value={filtros.vendedor}
        />
      </Stack>
    </SidePanel>
  );
}
