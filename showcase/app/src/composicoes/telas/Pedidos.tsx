import { useRef, useState } from 'react';
import { Button, Card, EmptyState, IconPlus, PageHeader, type TableSort } from '@plenustech/design-system';
import { IconDownload } from '@plenustech/design-system/icons';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { PEDIDOS } from '../dados';
import { Coluna, Pagina } from '../Pagina';
import {
  AbasDeVisoes,
  BarraDeBusca,
  POR_PAGINA,
  PainelDeFiltros,
  RodapeDaLista,
  SEM_FILTROS,
  TabelaDePedidos,
  ordenar,
  type Filtros,
  type Visao,
} from './PedidosPecas';

interface ListaProps {
  busca: string;
  filtros: Filtros;
  limparBuscaEFiltros: () => void;
  visao: Visao;
}

function ListaDePedidos({ busca, filtros, limparBuscaEFiltros, visao }: ListaProps) {
  const [ordem, setOrdem] = useState<TableSort>({ column: 'data', direction: 'descending' });
  const [selecionados, setSelecionados] = useState<readonly string[]>([]);
  const [pagina, setPagina] = useState(1);
  // Buscar ou filtrar volta à primeira página: a consulta nova recomeça a paginação.
  const consulta = `${busca}|${filtros.situacao}|${filtros.vendedor}`;
  const [consultaDaPagina, setConsultaDaPagina] = useState(consulta);

  if (consulta !== consultaDaPagina) {
    setConsultaDaPagina(consulta);
    setPagina(1);
  }

  const termo = busca.trim().toLowerCase();
  const filtrados = PEDIDOS.filter(
    (pedido) =>
      (visao === 'todos' || pedido.situacao === visao) &&
      (filtros.situacao === 'todas' || pedido.situacao === filtros.situacao) &&
      (filtros.vendedor === 'todos' || pedido.vendedor === filtros.vendedor) &&
      (!termo || `${pedido.cliente} ${pedido.numero}`.toLowerCase().includes(termo)),
  );
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const pedidos = ordenar(filtrados, ordem).slice(
    (Math.min(pagina, paginas) - 1) * POR_PAGINA,
    Math.min(pagina, paginas) * POR_PAGINA,
  );

  if (filtrados.length === 0) {
    return (
      <EmptyState
        actions={
          <Button onClick={limparBuscaEFiltros} variant="secondary">
            Limpar busca e filtros
          </Button>
        }
        description="Nenhum pedido com esses critérios."
        size="sm"
        title="Nada encontrado"
      />
    );
  }

  return (
    <>
      <TabelaDePedidos
        aoOrdenar={setOrdem}
        aoSelecionar={setSelecionados}
        ordem={ordem}
        pedidos={pedidos}
        selecionados={selecionados}
      />
      {(selecionados.length > 0 || paginas > 1) && (
        <RodapeDaLista
          aoMudarPagina={setPagina}
          pagina={Math.min(pagina, paginas)}
          selecionados={selecionados.length}
          total={filtrados.length}
        />
      )}
    </>
  );
}

export function Pedidos() {
  const [visao, setVisao] = useState<Visao>('todos');
  const [busca, setBusca] = useState('');
  const [filtros, setFiltros] = useState(SEM_FILTROS);
  const [painelAberto, setPainelAberto] = useState(false);
  const gatilho = useRef<HTMLButtonElement>(null);
  const ativos = [filtros.situacao !== 'todas', filtros.vendedor !== 'todos'].filter(Boolean).length;

  function limparBuscaEFiltros() {
    setBusca('');
    setFiltros(SEM_FILTROS);
  }

  return (
    <>
      <Pagina caminho={['Vendas', 'Pedidos']}>
        <PageHeader>
          <PageHeader.Title>Pedidos</PageHeader.Title>
          <PageHeader.Description>Acompanhe os pedidos de venda, da aprovação à entrega.</PageHeader.Description>
          <PageHeader.Actions>
            <Button variant="secondary">
              <IconDownload />
              Exportar
            </Button>
            <Button href={`${CAMINHO_DAS_COMPOSICOES}/novo-pedido`}>
              <IconPlus />
              Novo pedido
            </Button>
          </PageHeader.Actions>
        </PageHeader>
        <Coluna largura="total">
          <Card>
            <Card.Body flush>
              <AbasDeVisoes
                aoMudar={setVisao}
                renderizar={(chave) => (
                  <>
                    <BarraDeBusca
                      aberto={painelAberto}
                      aoAlternarPainel={() => setPainelAberto(!painelAberto)}
                      aoBuscar={setBusca}
                      ativos={ativos}
                      busca={busca}
                      gatilho={gatilho}
                    />
                    <ListaDePedidos
                      busca={busca}
                      filtros={filtros}
                      limparBuscaEFiltros={limparBuscaEFiltros}
                      visao={chave}
                    />
                  </>
                )}
                visao={visao}
              />
            </Card.Body>
          </Card>
        </Coluna>
      </Pagina>
      <PainelDeFiltros
        aberto={painelAberto}
        aoAbrirOuFechar={setPainelAberto}
        aoConcluir={() => {
          setPainelAberto(false);
          gatilho.current?.focus();
        }}
        aoMudar={setFiltros}
        filtros={filtros}
      />
    </>
  );
}
