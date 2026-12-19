import { useEffect, type CSSProperties, type ReactNode } from 'react';
import {
  Badge,
  Breadcrumb,
  Button,
  ButtonIcon,
  Card,
  ChartBar,
  IconCalendar,
  IconFilter,
  IconLightning,
  IconLink,
  IconPencil,
  IconPlus,
  IconSearch,
  IconStar,
  IconTrash,
  InputText,
  Kbd,
  SegmentedControl,
  Tag,
  Table,
  Text,
  VisuallyHidden,
  ToastProvider,
  ToastRegion,
  useToast,
  formatCurrency,
} from '@plenustech/design-system';
import { familias, idDaFamilia } from '../catalogo';
import { telas } from '../composicoes/telas';
import { patterns } from '../patterns/catalogo';
import { useAoEntrar, useContagem } from './useContagem';

const ACENTO = 'var(--pl-color-primary)';

const MESES = ['J', 'A', 'S', 'O', 'N', 'D'];
const AMOSTRAS = [10, 30, 40, 50, 80];
const PEDIDOS = [
  { cliente: 'Aurora Ltda', id: '1042', situacao: 'Pago', tom: 'success', valor: 4820 },
  { cliente: 'Casa Verde', id: '1043', situacao: 'Aberto', tom: 'warning', valor: 1290.5 },
  { cliente: 'Ótica Sol', id: '1044', situacao: 'Atrasado', tom: 'danger', valor: 760 },
] as const;
const ICONES = [IconSearch, IconStar, IconCalendar, IconFilter, IconPencil, IconTrash, IconLink, IconLightning];

function Barras({ quantidade }: { quantidade: number }) {
  return (
    <>
      {Array.from({ length: quantidade }, (_, indice) => (
        <i key={indice} />
      ))}
    </>
  );
}

/** O contêiner prende o `position: fixed` do canto de avisos, e o `ToastProvider` local o isola do resto da página. */
function MiniaturaDoToast() {
  const { dismissToast, showToast } = useToast();

  useEffect(() => {
    const id = showToast({ duration: null, title: 'Pedido salvo', tone: 'success' });
    return () => dismissToast(id);
  }, [dismissToast, showToast]);

  return (
    <div className="inicio-mini-toast">
      <ToastRegion className="inicio-mini-toast-canto" />
    </div>
  );
}

const MINIATURAS: Record<string, () => ReactNode> = {
  Ações: () => (
    <div className="inicio-mini-linha">
      <Button size="sm">Salvar</Button>
      <ButtonIcon icon={<IconPlus />} label="Adicionar" size="sm" />
    </div>
  ),
  Formulários: () => <InputText aria-label="Nome" placeholder="Nome" size="sm" />,
  'Listagem e escolha': () => (
    <SegmentedControl
      items={[
        { label: 'Dia', value: 'dia' },
        { label: 'Mês', value: 'mes' },
        { label: 'Ano', value: 'ano' },
      ]}
      label="Período"
      onValueChange={() => undefined}
      value="mes"
    />
  ),
  Dados: () => (
    <div className="inicio-mini-dados">
      <Table label="Pedidos" size="sm">
        <Table.Header>
          <Table.Column id="pedido">Pedido</Table.Column>
          <Table.Column hideBelow={500} id="cliente">
            Cliente
          </Table.Column>
          <Table.Column hideBelow={360} id="valor" numeric>
            Valor
          </Table.Column>
          <Table.Column id="situacao">Situação</Table.Column>
        </Table.Header>
        <Table.Body items={PEDIDOS}>
          {(pedido) => (
            <Table.Row id={pedido.id}>
              <Table.Cell>#{pedido.id}</Table.Cell>
              <Table.Cell>{pedido.cliente}</Table.Cell>
              <Table.Cell>{formatCurrency(pedido.valor)}</Table.Cell>
              <Table.Cell>
                <Badge tone={pedido.tom}>{pedido.situacao}</Badge>
              </Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    </div>
  ),
  Gráficos: () => (
    <div className="inicio-mini-graficos">
      <ChartBar
        accent={ACENTO}
        categories={MESES}
        height={72}
        hideTitle
        legend="none"
        series={[{ label: 'Vendas', values: [4, 6, 5, 8, 7, 10] }]}
        showTableToggle={false}
        title="Vendas"
      />
    </div>
  ),
  Feedback: () => (
    <ToastProvider>
      <MiniaturaDoToast />
    </ToastProvider>
  ),
  Navegação: () => <Breadcrumb items={[{ label: 'Pedidos' }, { label: '1042' }]} label="Trilha" />,
  Sobreposições: () => (
    <div className="inicio-mini-dialogo">
      <span className="inicio-mini-fundo" />
      <Card>
        <Card.Body>
          <div className="inicio-mini-coluna">
            <Text variant="label">Excluir item?</Text>
            <Button size="sm">Excluir</Button>
          </div>
        </Card.Body>
      </Card>
    </div>
  ),
  Fundamentos: () => (
    <div className="inicio-mini-amostras">
      {AMOSTRAS.map((passo) => (
        <i key={passo} style={{ background: `var(--pl-palette-${passo})` }} />
      ))}
    </div>
  ),
  Ícones: () => (
    <div className="inicio-mini-icones">
      {ICONES.map((Icone, indice) => (
        <Icone key={indice} />
      ))}
    </div>
  ),
  Tipografia: () => (
    <div className="inicio-mini-tipos">
      <span>Aa</span>
      <div className="inicio-mini-coluna">
        <Text variant="label">Título</Text>
        <Text tone="secondary" variant="caption">
          Texto de apoio
        </Text>
      </div>
    </div>
  ),
  Acessibilidade: () => (
    <div className="inicio-mini-linha">
      <Kbd keys={['Tab']} />
      <Kbd keys={['Enter']} />
    </div>
  ),
  Leiaute: () => (
    <div className="inicio-mini-blocos">
      <i style={{ gridColumn: 'span 4' }} />
      <i style={{ gridRow: 'span 2' }} />
      <i style={{ gridColumn: 'span 3' }} />
      <i />
      <i />
      <i />
    </div>
  ),
  Predefinições: () => (
    <div className="inicio-mini-colunas">
      <div className="inicio-mini-coluna">
        <Barras quantidade={3} />
      </div>
      <b />
    </div>
  ),
  Patterns: () => (
    <div className="inicio-mini-montado">
      <div className="inicio-mini-topo">
        <i />
        <Tag>Filtro</Tag>
      </div>
      <div className="inicio-mini-tabela">
        <Barras quantidade={3} />
      </div>
      <div className="inicio-mini-rodape">
        <i />
        <i />
      </div>
    </div>
  ),
  Composições: () => (
    <div className="inicio-mini-tela">
      <div className="inicio-mini-trilho">
        <Barras quantidade={4} />
      </div>
      <div className="inicio-mini-painel">
        <b />
        <div>
          <Barras quantidade={3} />
        </div>
      </div>
    </div>
  ),
};

interface Bloco {
  contagem: number;
  destino: string;
  largo?: boolean;
  nome: string;
}

const blocosDasFamilias: Bloco[] = familias
  .map((familia) => ({
    contagem: familia.componentes.filter((componente) => !componente.previsto).length,
    destino: `#/visao-geral/familia-${idDaFamilia(familia.nome)}`,
    largo: familia.nome === 'Formulários' || familia.nome === 'Dados',
    nome: familia.nome,
  }))
  .filter((bloco) => bloco.contagem > 0);

const BLOCOS: Bloco[] = [
  ...blocosDasFamilias,
  { contagem: patterns.length, destino: '#/patterns', largo: true, nome: 'Patterns' },
  { contagem: telas.length, destino: '#/composicoes', largo: true, nome: 'Composições' },
];

const totalDeFamilias = blocosDasFamilias.length;

/** O índice das famílias do catálogo, com o total de componentes contado ao entrar na tela. */
export function Familias({ total }: { total: number }) {
  const [ref, visivel] = useAoEntrar<HTMLElement>();
  const contagem = useContagem(total, visivel);

  return (
    <section
      aria-labelledby="inicio-familias-titulo"
      className="inicio-familias"
      data-visivel={visivel || undefined}
      ref={ref}
    >
      <h2 id="inicio-familias-titulo">
        <span aria-hidden="true" className="inicio-numero">
          {contagem}
        </span>
        <VisuallyHidden>{total}</VisuallyHidden> componentes em um pacote
      </h2>
      <p>{totalDeFamilias} famílias. Escolha por onde começar.</p>
      <ul className="inicio-familias-grade">
        {BLOCOS.map((bloco, indice) => (
          <li
            data-largo={bloco.largo || undefined}
            key={bloco.nome}
            style={{ '--inicio-ordem': indice } as CSSProperties}
          >
            <a className="inicio-familia" href={bloco.destino}>
              <span aria-hidden="true" className="inicio-miniatura" inert>
                {MINIATURAS[bloco.nome]()}
              </span>
              <span className="inicio-familia-rodape">
                <span className="inicio-familia-nome">{bloco.nome}</span>
                <span aria-hidden="true" className="inicio-seta">
                  →
                </span>
                <span className="inicio-familia-contagem">{bloco.contagem}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
