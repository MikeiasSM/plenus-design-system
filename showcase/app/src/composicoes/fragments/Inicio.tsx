import type { Fragmento } from '../telas';
import {
  AtividadeRecente,
  CartaoDePedidosPorDia,
  CartaoDePendencias,
  IndicadoresDoNegocio,
} from '../telas/InicioPecas';

export const fragmentsDeInicio: readonly Fragmento[] = [
  {
    id: 'pendencias',
    nome: 'Lista de pendências',
    descricao:
      'O que pede ação, em linhas que levam à tela onde se resolve. A urgência vai no ícone, no tom e no selo com a quantidade.',
    componentes: ['Card', 'LinkList', 'Badge'],
    Previa: CartaoDePendencias,
    largura: true,
    codigo: `<Card>
  <Card.Header
    description="Cada linha leva à tela onde a pendência se resolve."
    headingLevel={2}
    title="O que pede ação hoje"
  />
  <Card.Body flush>
    <LinkList aria-label="Pendências">
      {pendencias.map((pendencia) => (
        <LinkList.Item
          description={pendencia.detalhe}
          href={\`/\${pendencia.rota}\`}
          icon={pendencia.urgente ? <IconExclamationTriangle /> : <IconClock />}
          key={pendencia.id}
          title={pendencia.titulo}
          tone={pendencia.urgente ? 'danger' : 'neutral'}
          trailing={<Badge tone={pendencia.urgente ? 'danger' : 'neutral'}>{pendencia.quantidade}</Badge>}
        />
      ))}
    </LinkList>
  </Card.Body>
</Card>`,
  },
  {
    id: 'indicadores-do-negocio',
    nome: 'Cartão de indicadores',
    descricao:
      'Vários indicadores no mesmo cartão: o primeiro com a comparação com o período anterior, os demais só com o valor.',
    componentes: ['CardMetric', 'Card'],
    Previa: IndicadoresDoNegocio,
    codigo: `<CardMetric>
  <Card.Header description="Novembro, até hoje." headingLevel={2} title="Como o negócio está" />
  <CardMetric.Body>
    <CardMetric.Value formatValue={(valor) => formatCurrency(valor)} label="Vendas do mês" value={412380} />
    <CardMetric.Trend
      comparisons={[
        {
          label: 'vs. outubro',
          change: 0.082,
          value: 31240,
          formatValue: (valor) => formatCurrency(valor, { compact: 'symbol' }),
        },
      ]}
      formatPercent={(razao) => formatPercent(razao, { decimals: 1 })}
    />
  </CardMetric.Body>
  <CardMetric.Body>
    <CardMetric.Value formatValue={(valor) => formatCurrency(valor)} label="Ticket médio" value={187.4} />
  </CardMetric.Body>
  <CardMetric.Body>
    <CardMetric.Value
      formatValue={(valor) => formatCurrency(valor)}
      label="Contas a receber vencidas"
      value={38950}
    />
  </CardMetric.Body>
</CardMetric>`,
  },
  {
    id: 'grafico-de-barras',
    nome: 'Gráfico de barras num cartão',
    descricao:
      'O gráfico com o título na tela de leitura e no cartão, sem legenda quando há uma série só. Acompanha a largura do cartão.',
    componentes: ['Card', 'ChartBar'],
    Previa: CartaoDePedidosPorDia,
    largura: true,
    codigo: `<Card>
  <Card.Header description="Últimos 14 dias. O fim de semana pesa pouco." headingLevel={2} title="Pedidos por dia" />
  <Card.Body>
    <ChartBar
      categories={dias}
      height={200}
      hideTitle
      legend="none"
      series={[{ label: 'Pedidos', values: pedidosPorDia }]}
      title="Pedidos por dia nos últimos 14 dias"
    />
  </Card.Body>
</Card>`,
  },
  {
    id: 'atividade-recente',
    nome: 'Atividade recente',
    descricao: 'O histórico curto do que a equipe fez, com a hora de cada ocorrência e o caminho para ver tudo.',
    componentes: ['Card', 'ActivityFeed', 'Button'],
    Previa: AtividadeRecente,
    codigo: `<Card>
  <Card.Header headingLevel={2} title="Atividade recente" />
  <Card.Body>
    <ActivityFeed aria-label="Atividade recente">
      {atividades.map((atividade) => (
        <ActivityFeed.Item key={atividade.id} time={atividade.quando}>
          {atividade.texto}
        </ActivityFeed.Item>
      ))}
    </ActivityFeed>
  </Card.Body>
  <Card.Footer>
    <Button href="/pedidos" size="sm" variant="ghost">
      Ver tudo
    </Button>
  </Card.Footer>
</Card>`,
  },
];
