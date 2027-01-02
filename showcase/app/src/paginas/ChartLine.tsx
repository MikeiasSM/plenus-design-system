import { useState } from 'react';
import {
  Button,
  ChartLine,
  ChartTooltip,
  formatCurrency,
  formatNumber,
  formatPercent,
  resolveSeriesColors,
  type AxisVisibility,
  type ChartCurve,
  type ChartLegendAlign,
  type ChartLegendPosition,
  type ChartVisibleRange,
  type MarkVisibility,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';
import {
  COMPOSICAO,
  CONVERSAO,
  FATURAMENTO,
  MESES,
  OPCOES_DE_ACCENT,
  PRODUTOS,
  SERVICOS,
  accentDa,
  formatarCompacto,
  VISIBILIDADES,
  FORMATOS,
} from '../dadosDosGraficos';
import { DecomposicaoDoLine } from '../estrutura/decomposicao';

const SEMANAS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const ATENDIMENTOS = [58, 72, 84, 69, 91, 77];

const TICKET_MEDIO = [1240, 1310, 1180, 1520, 1460, 1590];
const TEMPERATURA = [24.1, 25.3, 23.8, 22.6, 23.4, 26.2];

const formatarTemperatura = (valor: number) => `${formatNumber(valor, { decimals: 1 })} °C`;

/** Tira o valor de dois meses, como uma coleta interrompida. */
function comLacuna(valores: readonly number[]) {
  return valores.map((valor, indice) => (indice === 2 || indice === 3 ? null : valor));
}

const playground = definirPlayground({
  inicial: {
    title: 'Evolução do faturamento',
    series: 2,
    curve: 'smooth',
    showDots: 'onHover',
    showDataLabels: 'hidden',
    includeZero: true,
    lacuna: false,
    legend: 'bottom',
    legendAlign: 'center',
    showLegend: 'visible',
    xAxis: 'visible',
    yAxis: 'visible',
    accent: 'nenhuma',
    formatValue: 'compacto',
    formatTooltipValue: 'igual',
    zoomable: false,
    overview: false,
    showZoomControls: true,
    minVisibleCategories: 2,
  },
  controles: [
    { tipo: 'texto', nome: 'title' },
    { tipo: 'numero', nome: 'series', min: 0, max: 3 },
    { tipo: 'opcoes', nome: 'curve', opcoes: ['smooth', 'straight'] },
    { tipo: 'opcoes', nome: 'showDots', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'showDataLabels', opcoes: VISIBILIDADES },
    { tipo: 'booleano', nome: 'includeZero' },
    { tipo: 'booleano', nome: 'lacuna' },
    { tipo: 'opcoes', nome: 'legend', opcoes: ['top', 'right', 'bottom', 'left', 'none'] },
    { tipo: 'opcoes', nome: 'showLegend', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'legendAlign', opcoes: ['left', 'center', 'right'] },
    { tipo: 'opcoes', nome: 'xAxis', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'yAxis', opcoes: VISIBILIDADES },
    { tipo: 'booleano', nome: 'zoomable' },
    { tipo: 'booleano', nome: 'overview' },
    { tipo: 'booleano', nome: 'showZoomControls' },
    { tipo: 'numero', nome: 'minVisibleCategories', min: 1, max: 6 },
    { tipo: 'opcoes', nome: 'accent', opcoes: OPCOES_DE_ACCENT },
    { tipo: 'opcoes', nome: 'formatValue', opcoes: Object.keys(FORMATOS) },
    { tipo: 'opcoes', nome: 'formatTooltipValue', opcoes: ['igual', ...Object.keys(FORMATOS)] },
  ],
  renderizar: (valores, registrar) => (
    <div style={{ width: '100%' }}>
      <ChartLine
        accent={accentDa(valores.accent)}
        categories={MESES}
        curve={valores.curve as ChartCurve}
        formatTooltipValue={FORMATOS[valores.formatTooltipValue]?.formatar}
        formatValue={FORMATOS[valores.formatValue].formatar}
        includeZero={valores.includeZero}
        legend={valores.legend as ChartLegendPosition}
        legendAlign={valores.legendAlign as ChartLegendAlign}
        showLegend={valores.showLegend as MarkVisibility}
        onHiddenChange={(ocultas) => registrar(`onHiddenChange: [${ocultas.join(', ')}]`)}
        onHover={(categoria) =>
          registrar(`onHover: ${categoria ? `${categoria.category} (${categoria.index})` : null}`)
        }
        series={COMPOSICAO.slice(0, valores.series).map((serie) => ({
          label: serie.label,
          values: valores.lacuna ? comLacuna(serie.values) : serie.values,
        }))}
        showDataLabels={valores.showDataLabels as MarkVisibility}
        showDots={valores.showDots as MarkVisibility}
        overview={valores.overview}
        minVisibleCategories={valores.minVisibleCategories}
        onVisibleRangeChange={(faixa) =>
          registrar(`onVisibleRangeChange: ${faixa ? `${faixa.start} a ${faixa.end}` : null}`)
        }
        showZoomControls={valores.showZoomControls}
        zoomable={valores.zoomable}
        title={valores.title}
        xAxis={valores.xAxis as AxisVisibility}
        yAxis={valores.yAxis as AxisVisibility}
      />
    </div>
  ),
  codigo: (valores) =>
    gerarJsx('ChartLine', [
      ['title', valores.title],
      ['categories', expr('meses')],
      ['series', expr('series')],
      ['curve', valores.curve, 'smooth'],
      ['showDots', valores.showDots, 'onHover'],
      ['showDataLabels', valores.showDataLabels, 'hidden'],
      ['includeZero', valores.includeZero, true],
      ['legend', valores.legend, 'bottom'],
      ['legendAlign', valores.legendAlign, 'center'],
      ['showLegend', valores.showLegend, 'visible'],
      ['xAxis', valores.xAxis, 'visible'],
      ['yAxis', valores.yAxis, 'visible'],
      ['zoomable', valores.zoomable, false],
      ['overview', valores.zoomable && valores.overview, false],
      ['showZoomControls', !valores.zoomable || valores.showZoomControls, true],
      ['minVisibleCategories', valores.zoomable ? valores.minVisibleCategories : 2, 2],
      ['accent', accentDa(valores.accent)],
      ['formatValue', expr(FORMATOS[valores.formatValue].codigo)],
      ['formatTooltipValue', FORMATOS[valores.formatTooltipValue] && expr(FORMATOS[valores.formatTooltipValue].codigo)],
      ['onHover', expr('(categoria) => setPonto(categoria?.index ?? null)')],
    ]),
  verificar: (valores) => {
    const verificacoes: Verificacao[] = [
      valores.title.trim()
        ? {
            nivel: 'ok',
            titulo: 'Nome acessível',
            detalhe: `O desenho é role="img" nomeado por "${valores.title.trim()}".`,
          }
        : {
            nivel: 'falha',
            titulo: 'Sem título',
            detalhe: 'O title nomeia o gráfico para o leitor de tela. Sem ele, a imagem fica sem nome.',
          },
    ];

    if (!valores.includeZero) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Eixo sem o zero',
        detalhe:
          'A diferença entre os pontos parece maior. Reserve para medidas que não se comparam ao zero, como ano ou temperatura.',
      });
    }

    if (valores.lacuna) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Valor ausente',
        detalhe: 'A curva se interrompe no buraco, em vez de emendar um trecho que o dado não afirma.',
      });
    }

    if (valores.series === 1) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Legenda dispensada',
        detalhe: 'Uma série só: o título já a nomeia, e a legenda aparece a partir de duas.',
      });
    }

    if (valores.yAxis === 'hidden' && valores.showDataLabels === 'hidden') {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Valor sem leitura',
        detalhe: 'Sem eixo de valor e sem showDataLabels, a altura do ponto não se traduz em número na tela.',
      });
    }

    return verificacoes;
  },
});

function PontoMaisProximo() {
  const [ponto, setPonto] = useState<number | null>(null);
  const cores = resolveSeriesColors([{}, {}]);

  return (
    <div style={{ width: '100%' }}>
      <ChartTooltip
        columns={[{ format: formatCurrency }]}
        computed="none"
        rows={
          ponto === null
            ? []
            : [
                { color: cores[0], label: 'Serviços', values: [SERVICOS[ponto]] },
                { color: cores[1], label: 'Produtos', values: [PRODUTOS[ponto]] },
              ]
        }
        showTotal
        title={ponto === null ? '' : MESES[ponto]}
      >
        <ChartLine
          showTooltip={false}
          categories={MESES}
          formatValue={formatarCompacto}
          onHover={(categoria) => setPonto(categoria?.index ?? null)}
          series={COMPOSICAO.slice(0, 2)}
          title="Evolução do faturamento"
        />
      </ChartTooltip>
    </div>
  );
}

const CODIGO_DAS_VARIANTES = `<ChartLine title="Evolução do faturamento" categories={meses} series={series} curve="smooth" />
<ChartLine title="Evolução do faturamento" categories={meses} series={series} curve="straight" />

<ChartLine title="Evolução do faturamento" categories={meses} series={series} showDots="onHover" />
<ChartLine title="Evolução do faturamento" categories={meses} series={series} showDots="visible" />`;

function Variantes() {
  const combinacoes = [
    { curve: 'smooth', showDots: 'onHover' },
    { curve: 'smooth', showDots: 'visible' },
    { curve: 'straight', showDots: 'onHover' },
    { curve: 'straight', showDots: 'visible' },
  ] as const;

  return (
    <Demonstracao codigo={CODIGO_DAS_VARIANTES}>
      <div className="demo-grid">
        {combinacoes.map(({ curve, showDots }) => (
          <div className="demo-box" key={`${curve}-${showDots}`}>
            <ChartLine
              categories={MESES}
              curve={curve}
              formatValue={formatarCompacto}
              height={200}
              series={COMPOSICAO.slice(0, 2)}
              showDots={showDots}
              title={`${curve}${showDots === 'visible' ? ', showDots visible' : ''}`}
            />
          </div>
        ))}
      </div>
    </Demonstracao>
  );
}

function Modos() {
  return (
    <div className="stack">
      <dl className="modes">
        <dt>
          <code>showDots</code>
        </dt>
        <dd>
          Em <code>onHover</code>, o padrão, os pontos ficam ocultos em repouso e aparecem só os da série mais próxima
          do ponteiro. Na impressão aparecem sempre. O ponto sem vizinho aparece sempre, porque ali a curva não desenha
          nada.
        </dd>
        <dt>
          Valor <code>null</code>
        </dt>
        <dd>A curva se interrompe onde o valor não existe, em vez de emendar sobre o buraco.</dd>
        <dt>
          <code>includeZero</code>
        </dt>
        <dd>
          Ligado por padrão, porque marca que não parte do zero exagera a diferença. Um ano em eixo de valor pede também
          um formato sem separador de milhar em <code>formatValue</code>.
        </dd>
        <dt>
          <code>onHover</code>
        </dt>
        <dd>
          Com ele, a área de desenho se divide em faixas invisíveis, cada uma do ponto até o meio do caminho para o
          vizinho, e uma guia vertical marca o ponto mais próximo. O <code>&lt;title&gt;</code> dos pontos sai, para não
          abrir um segundo balão sobre o ChartTooltip.
        </dd>
      </dl>
      <div className="subsection">
        <h3>Sem dados</h3>
        <Demonstracao codigo={'<ChartLine title="Evolução do faturamento" categories={[]} series={[]} />'}>
          <ChartLine categories={[]} series={[]} title="Evolução do faturamento" />
        </Demonstracao>
        <p className="note">Sem dados, o gráfico anuncia a ausência em vez de desenhar eixos vazios.</p>
      </div>
    </div>
  );
}

/** Dois anos fictícios, mês a mês. */
const MESES_DE_ZOOM = ['25', '26'].flatMap((ano) =>
  ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'].map((mes) => `${mes}/${ano}`),
);
const VALORES_DE_ZOOM = MESES_DE_ZOOM.map((_, i) => 40000 + Math.round(Math.sin(i / 2) * 12000) + i * 900);

/** A faixa é do produto: os dois gráficos recebem a mesma. */
function MesmaFaixa() {
  const [faixa, setFaixa] = useState<ChartVisibleRange | null>({ end: 17, start: 6 });

  return (
    <div className="stack" style={{ width: '100%' }}>
      <ChartLine
        categories={MESES_DE_ZOOM}
        formatValue={formatarCompacto}
        height={200}
        onVisibleRangeChange={setFaixa}
        series={[{ label: 'Receita', values: VALORES_DE_ZOOM }]}
        title="Receita"
        visibleRange={faixa}
        zoomable
      />
      <ChartLine
        categories={MESES_DE_ZOOM}
        height={200}
        onVisibleRangeChange={setFaixa}
        series={[{ label: 'Pedidos', values: VALORES_DE_ZOOM.map((valor) => Math.round(valor / 260)) }]}
        showZoomControls={false}
        title="Pedidos"
        visibleRange={faixa}
        zoomable
      />
    </div>
  );
}

const PERIODOS: { nome: string; faixa: ChartVisibleRange | null }[] = [
  { nome: '6 meses', faixa: { end: 23, start: 18 } },
  { nome: '12 meses', faixa: { end: 23, start: 12 } },
  { nome: 'Tudo', faixa: null },
];

/** Sem os botões da biblioteca, o produto dá o caminho sem arrasto. */
function ControlesDoProduto() {
  const [faixa, setFaixa] = useState<ChartVisibleRange | null>({ end: 23, start: 12 });

  return (
    <div className="stack" style={{ width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--pl-space-2)' }}>
        {PERIODOS.map((periodo) => (
          <Button
            aria-pressed={periodo.faixa?.start === faixa?.start && periodo.faixa?.end === faixa?.end}
            key={periodo.nome}
            onClick={() => setFaixa(periodo.faixa)}
            size="sm"
            variant="secondary"
          >
            {periodo.nome}
          </Button>
        ))}
      </div>
      <ChartLine
        categories={MESES_DE_ZOOM}
        formatValue={formatarCompacto}
        height={240}
        onVisibleRangeChange={setFaixa}
        overview
        series={[{ label: 'Receita', values: VALORES_DE_ZOOM }]}
        showZoomControls={false}
        title="Receita por mês"
        visibleRange={faixa}
        zoomable
      />
    </div>
  );
}

const VISIBILIDADE = "'visible' | 'hidden' | 'onHover'";

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Zoom com visão geral',
      descricao:
        'Arrastar sobre o desenho escolhe a faixa; Shift desloca; Ctrl ou ⌘ com a rolagem e a pinça aproximam; o duplo clique no eixo das categorias volta. Abaixo, os botões, a escolha por dois campos e a visão geral com a série inteira. O eixo de valor se ajusta ao trecho.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={MESES_DE_ZOOM}
            formatValue={formatarCompacto}
            height={240}
            overview
            zoomable
            series={[{ label: 'Receita', values: VALORES_DE_ZOOM }]}
            title="Receita por mês"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Receita por mês"
  categories={meses}
  series={series}
  zoomable
  overview
/>`,
    },
    {
      titulo: 'Zoom sem os botões',
      descricao:
        'Com showZoomControls falso, saem a linha da faixa e os botões; ficam o gesto, o teclado e a visão geral: mais e menos aproximam e afastam, 0 volta, Shift com as setas desloca. O caminho sem arrasto passa a ser do produto: aqui, três períodos prontos sobre visibleRange.',
      Previa: ControlesDoProduto,
      codigo: `const [faixa, setFaixa] = useState<ChartVisibleRange | null>({ start: 12, end: 23 });

<Button onClick={() => setFaixa({ start: 18, end: 23 })}>6 meses</Button>
<Button onClick={() => setFaixa(null)}>Tudo</Button>
<ChartLine
  title="Receita por mês"
  categories={meses}
  series={series}
  zoomable
  overview
  showZoomControls={false}
  visibleRange={faixa}
  onVisibleRangeChange={setFaixa}
/>`,
    },
    {
      titulo: 'Dois gráficos na mesma faixa',
      descricao: 'Com visibleRange e onVisibleRangeChange, o produto guarda a faixa e a entrega aos dois gráficos.',
      Previa: MesmaFaixa,
      codigo: `const [faixa, setFaixa] = useState<ChartVisibleRange | null>(null);

<ChartLine title="Receita" categories={meses} series={receita} zoomable visibleRange={faixa} onVisibleRangeChange={setFaixa} />
<ChartLine title="Pedidos" categories={meses} series={pedidos} zoomable visibleRange={faixa} onVisibleRangeChange={setFaixa} />`,
    },
    {
      titulo: 'Meta e faixa aceitável',
      descricao:
        'A linha tracejada marca a meta, com o rótulo e o valor na ponta; a faixa é um fundo leve atrás das marcas. As duas entram na legenda, no nome do gráfico e na tabela, que diz se cada semana ficou acima, dentro ou abaixo. A escala se estende para alcançá-las.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={SEMANAS}
            height={240}
            references={[
              { type: 'line', value: 80, label: 'Meta' },
              { type: 'band', from: 60, to: 95, label: 'Faixa aceitável', tone: 'success' },
            ]}
            series={[{ label: 'Atendimentos', values: ATENDIMENTOS }]}
            title="Atendimentos por semana"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Atendimentos por semana"
  categories={semanas}
  series={[{ label: 'Atendimentos', values: atendimentos }]}
  references={[
    { type: 'line', value: 80, label: 'Meta' },
    { type: 'band', from: 60, to: 95, label: 'Faixa aceitável', tone: 'success' },
  ]}
/>`,
    },
    {
      titulo: 'Exportar em PNG e SVG',
      descricao:
        'Com exportable, o menu "Opções do gráfico" baixa o arquivo com o título, o subtítulo e a legenda, sempre no tema claro e com fundo branco. O nome do arquivo segue o título, sem acento nem espaço. A função exportChart faz o mesmo a partir da ref, para o botão ficar onde o produto quiser.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={SEMANAS}
            exportable
            height={240}
            series={[{ label: 'Atendimentos', values: ATENDIMENTOS }]}
            subtitle="Últimas 6 semanas"
            title="Atendimentos por semana"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Atendimentos por semana"
  subtitle="Últimas 6 semanas"
  exportable
  categories={semanas}
  series={[{ label: 'Atendimentos', values: atendimentos }]}
/>

// ou, sem o menu:
import { exportChart } from '@plenustech/design-system';
exportChart(ref.current, { format: 'png', fileName: 'atendimentos' });`,
    },
    {
      titulo: 'Decomposição por encaixe',
      descricao:
        'Arraste o canto da caixa. Sem espaço, o gráfico retira a legenda, o título dos eixos, os rótulos do eixo de valor, os eixos e, por fim, a grade, os pontos e os rótulos de dado, em vez de encolher tudo. A leitura continua pelo aria-label de cada marca e pela visão em tabela; o que se perde é o controle da legenda.',
      largo: true,
      Previa: DecomposicaoDoLine,
      codigo: `<div style={{ height: 240, overflow: 'hidden', resize: 'both' }}>
  <ChartLine height="fill" title="..." /* dados */ />
</div>`,
    },
    {
      titulo: 'Títulos de eixo e contagem inteira',
      descricao: 'Passo mínimo 1 para pedidos, e um título em cada eixo.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={['Seg', 'Ter', 'Qua']}
            height={220}
            minTickStep={1}
            series={[{ label: 'Pedidos', values: [1, 2, 2] }]}
            title="Pedidos por dia"
            xAxisTitle="Dia da semana"
            yAxisTitle="Pedidos"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Pedidos por dia"
  categories={['Seg', 'Ter', 'Qua']}
  series={[{ label: 'Pedidos', values: [1, 2, 2] }]}
  minTickStep={1}
  xAxisTitle="Dia da semana"
  yAxisTitle="Pedidos"
  height={220}
/>`,
    },
    {
      titulo: 'Faturamento e conversão em eixos separados',
      descricao:
        'A conversão declara o eixo da direita e ganha escala própria; sem isso, a taxa se achataria contra a base na escala dos reais.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={MESES}
            formatRightValue={(valor) => formatPercent(valor / 100, { decimals: 1 })}
            formatValue={formatarCompacto}
            series={[
              { label: 'Faturamento', values: FATURAMENTO },
              { axis: 'right', label: 'Conversão', values: CONVERSAO },
            ]}
            title="Faturamento e conversão"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Faturamento e conversão"
  categories={meses}
  series={[
    { label: 'Faturamento', values: faturamento },
    { label: 'Conversão', values: conversao, axis: 'right' },
  ]}
  formatValue={formatarCompacto}
  formatRightValue={(valor) => formatPercent(valor / 100, { decimals: 1 })}
/>`,
    },
    {
      titulo: 'Legenda no hover',
      descricao:
        'Com showLegend="onHover", o desenho ocupa o lugar da legenda até o ponteiro ou o foco chegarem ao gráfico. A altura da figura não muda, e em tela de toque a legenda fica à vista.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={MESES}
            formatValue={formatarCompacto}
            legend="right"
            series={COMPOSICAO.slice(0, 2)}
            showLegend="onHover"
            title="Faturamento por origem"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Faturamento por origem"
  categories={meses}
  series={series}
  legend="right"
  showLegend="onHover"
  formatValue={formatarCompacto}
/>`,
    },
    {
      titulo: 'Linha reta, marcadores visíveis',
      descricao: 'Uma série só dispensa a legenda: o título já a nomeia.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={MESES}
            curve="straight"
            formatValue={formatarCompacto}
            height={220}
            series={[{ label: 'Ticket médio', values: TICKET_MEDIO }]}
            showDots="visible"
            title="Ticket médio"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Ticket médio"
  categories={meses}
  series={[{ label: 'Ticket médio', values: [1240, 1310, 1180, 1520, 1460, 1590] }]}
  curve="straight"
  showDots="visible"
  height={220}
  formatValue={formatarCompacto}
/>`,
    },
    {
      titulo: 'Período sem medida',
      descricao: 'Onde o valor é null a curva se interrompe: emendar desenharia um trecho que o dado não afirma.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={MESES}
            formatValue={formatarCompacto}
            height={220}
            series={[{ label: 'Serviços', values: comLacuna(SERVICOS) }]}
            title="Faturamento com coleta interrompida"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Faturamento com coleta interrompida"
  categories={meses}
  series={[{ label: 'Serviços', values: [42000, 58000, null, null, 54000, 63000] }]}
  height={220}
  formatValue={formatarCompacto}
/>`,
    },
    {
      titulo: 'Medida que não parte do zero',
      descricao: 'Temperatura não se compara ao zero: includeZero={false} aproxima o eixo dos dados.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartLine
            categories={MESES}
            formatValue={formatarTemperatura}
            height={220}
            includeZero={false}
            series={[{ label: 'Temperatura média', values: TEMPERATURA }]}
            title="Temperatura média da sala de servidores"
          />
        </div>
      ),
      codigo: `<ChartLine
  title="Temperatura média da sala de servidores"
  categories={meses}
  series={[{ label: 'Temperatura média', values: temperaturas }]}
  includeZero={false}
  formatValue={(valor) => \`\${formatNumber(valor, { decimals: 1 })} °C\`}
/>`,
    },
    {
      titulo: 'Ponto mais próximo',
      descricao: 'Sem barra para apontar, vale o ponto mais próximo do ponteiro, e o ChartTooltip lê as duas séries.',
      Previa: PontoMaisProximo,
      codigo: `const [ponto, setPonto] = useState<number | null>(null);
const cores = resolveSeriesColors([{}, {}]);

<ChartTooltip
  title={ponto === null ? '' : meses[ponto]}
  columns={[{ format: formatCurrency }]}
  computed="none"
  rows={ponto === null ? [] : [
    { color: cores[0], label: 'Serviços', values: [servicos[ponto]] },
    { color: cores[1], label: 'Produtos', values: [produtos[ponto]] },
  ]}
  showTotal
>
  <ChartLine
    showTooltip={false}
    title="Evolução do faturamento"
    categories={meses}
    series={series}
    onHover={(categoria) => setPonto(categoria?.index ?? null)}
  />
</ChartTooltip>`,
    },
  ],
  Variantes,
  Modos,
  teclado: [
    {
      teclas: ['Tab'],
      acao: 'Percorre as entradas da legenda, que são botões a partir de duas séries. O desenho não recebe foco.',
    },
    { teclas: ['Enter', 'Espaço'], acao: 'Liga ou desliga a série da entrada focada; aria-pressed acompanha.' },
    { teclas: ['+', '-'], acao: 'Com zoomable e o foco no desenho, aproxima e afasta.' },
    { teclas: ['0'], acao: 'Com zoomable, volta à vista inteira.' },
    { teclas: ['Shift + ←', 'Shift + →'], acao: 'Com zoomable, desloca a faixa.' },
    { teclas: ['Esc'], acao: 'Com zoomable, cancela a seleção em andamento.' },
    {
      teclas: ['←', '→', 'PageUp', 'PageDown', 'Home', 'End'],
      acao: 'Com overview, movem a janela ou a alça focada da visão geral.',
    },
  ],
  garantias: [
    {
      garantia: 'Visão em tabela',
      como: (
        <>
          O botão <code>Ver como tabela</code> troca o desenho pela leitura completa;{' '}
          <code>showTableToggle={'{false}'}</code> o tira.
        </>
      ),
      teste: 'visao-em-tabela.test.tsx',
    },
    {
      garantia: 'Toque',
      como: 'O primeiro toque fixa o realce e o balão; tocar na marca fixada ativa onMarkClick; tocar fora ou rolar solta. A rolagem da página não é afetada.',
      teste: 'toque.test.tsx',
    },
    {
      garantia: 'Decomposição por encaixe',
      como: 'Sem espaço, as partes saem na ordem da família e a leitura segue pelo aria-label das marcas.',
      teste: 'decomposicao.test.tsx',
    },
    {
      garantia: 'Nome acessível',
      como: (
        <>
          O desenho é <code>role=&quot;img&quot;</code>, nomeado pelo <code>title</code>.
        </>
      ),
      teste: 'ChartLine.test.tsx',
    },
    {
      garantia: 'Descrição do ponto',
      como: (
        <>
          <code>aria-label</code> com série, categoria e valor; sem costura, também no <code>&lt;title&gt;</code>.
        </>
      ),
      teste: 'ChartLine.test.tsx',
    },
    {
      garantia: 'Lacuna honesta',
      como: 'A curva se interrompe no valor ausente ou inválido.',
      teste: 'numeros-invalidos.test.tsx',
    },
    {
      garantia: 'Ponto isolado',
      como: 'O ponto sem vizinho aparece sempre, mesmo com os pontos ocultos.',
      teste: 'ponto-isolado.test.tsx',
    },
    {
      garantia: 'Zero no eixo',
      como: 'Incluído por padrão; dispensado só com includeZero={false}.',
      teste: 'eixo-zero.test.tsx',
    },
    {
      garantia: 'Ausência anunciada',
      como: 'Sem séries ou categorias, um EmptyState no lugar do desenho.',
      teste: 'ChartLine.test.tsx',
    },
    {
      garantia: 'Zoom sem arrasto',
      como: 'Teclado, botões e campos "De" e "Até" fazem o que o gesto faz, e a faixa nova é anunciada.',
      teste: 'useCategoryZoom.test.tsx',
    },
    {
      garantia: 'Visão geral por teclado',
      como: 'A janela e as duas alças são focáveis e se movem pelas setas, PageUp, PageDown, Home e End.',
      teste: 'ChartOverview.test.tsx',
    },
  ],
  api: [
    {
      nome: 'references',
      tipo: "readonly ({ type: 'line'; value; label; tone? } | { type: 'band'; from; to; label; tone? })[]",
      descricao: (
        <>
          Linhas e faixas de referência no eixo dos valores, como uma meta ou uma faixa aceitável. A linha é tracejada,
          com o rótulo e o valor na ponta; a faixa é um fundo leve no tom de status (<code>neutral</code>,{' '}
          <code>info</code>, <code>success</code>, <code>warning</code>, <code>danger</code>). Entram na legenda, no
          nome do gráfico e na tabela, com acima, dentro ou abaixo em cada ponto, e a escala se estende para
          alcançá-las.
        </>
      ),
    },
    {
      nome: 'exportable',
      tipo: 'boolean',
      padrao: 'false',
      descricao: (
        <>
          Menu "Opções do gráfico" no canto do cabeçalho, com "Baixar PNG" e "Baixar SVG". O arquivo leva o título, o
          subtítulo e a legenda, no tema claro e com fundo branco. Para pôr o botão em outro lugar, use{' '}
          <code>exportChart(ref.current, {'{ format, fileName }'})</code>.
        </>
      ),
    },
    {
      nome: 'subtitle',
      tipo: 'string',
      descricao: 'Linha abaixo do título, como o período do dado. Entra também no arquivo exportado.',
    },
    {
      nome: 'showTableToggle',
      tipo: 'boolean',
      padrao: 'true',
      descricao:
        'Botão "Ver como tabela". Sem a prop, vale o do ChartsProvider. Com a tabela aberta, a legenda sai. Desligado, fica só o desenho.',
    },
    { nome: 'title', tipo: 'string', descricao: 'Título visível e nome acessível do gráfico.' },
    { nome: 'categories', tipo: 'readonly string[]', descricao: 'Categorias do eixo de baixo.' },
    {
      nome: 'series',
      tipo: 'readonly ChartLineSeries[]',
      descricao: (
        <>
          <code>{'{ label, values, axis?, color?, intent? }'}</code>; <code>null</code> marca valor ausente.{' '}
          <code>axis</code> padrão <code>'left'</code>; com série em <code>'right'</code>, o eixo da direita ganha
          escala própria e fica visível.
        </>
      ),
    },
    { nome: 'curve', tipo: "'smooth' | 'straight'", padrao: "'smooth'", descricao: 'Curva suave ou segmentos retos.' },
    {
      nome: 'showDots',
      tipo: "'visible' | 'onHover' | 'hidden'",
      padrao: "'onHover'",
      descricao: 'Pontos: sempre, só os da série mais próxima do ponteiro, ou nunca.',
    },
    {
      nome: 'showDataLabels',
      tipo: "'visible' | 'onHover' | 'hidden'",
      padrao: "'hidden'",
      descricao: 'Valor acima de cada ponto; em onHover, os da série mais próxima do ponteiro.',
    },
    { nome: 'includeZero', tipo: 'boolean', padrao: 'true', descricao: 'Inclui o zero no domínio do eixo de valor.' },
    {
      nome: 'formatValue',
      tipo: '(value: number) => string',
      padrao: 'formatNumber',
      descricao: 'Formato do eixo, dos rótulos e das descrições.',
    },
    {
      nome: 'formatTooltipValue',
      tipo: '(value: number) => string',
      padrao: 'formatValue',
      descricao: 'Formato dos valores no balão: o eixo pode sair compacto e o balão, exato.',
    },
    {
      nome: 'formatRightValue',
      tipo: '(value: number) => string',
      padrao: 'formatValue',
      descricao: 'Formato do eixo da direita, dos rótulos e do balão das séries dele.',
    },
    { nome: 'minRightTickStep', tipo: 'number', descricao: 'O mesmo passo mínimo, para o eixo da direita.' },
    { nome: 'accent', tipo: 'string', descricao: 'Cor de tema que abre a paleta categórica.' },
    {
      nome: 'height',
      tipo: "number | 'fill'",
      padrao: '260',
      descricao: 'Altura do desenho; fill a toma do contêiner.',
    },
    {
      nome: 'legend',
      tipo: "'top' | 'bottom' | 'left' | 'right' | 'none'",
      padrao: "'bottom'",
      descricao: 'Posição da legenda, que aparece a partir de duas séries.',
    },
    {
      nome: 'showLegend',
      tipo: "'visible' | 'hidden' | 'onHover'",
      padrao: "'visible'",
      descricao:
        'Quando a legenda aparece. Escondida, não reserva lugar: o desenho o ocupa. Em onHover, revela com o ponteiro ou o foco no gráfico, sem mudar a altura da figura. legend="none" vence.',
    },
    {
      nome: 'legendAlign',
      tipo: "'left' | 'center' | 'right'",
      padrao: "'center'",
      descricao: 'Apoio da legenda horizontal.',
    },
    { nome: 'xAxis', tipo: VISIBILIDADE, padrao: "'visible'", descricao: 'Eixo de baixo.' },
    { nome: 'yAxis', tipo: VISIBILIDADE, padrao: "'visible'", descricao: 'Eixo da esquerda.' },
    {
      nome: 'showGrid',
      tipo: 'boolean',
      padrao: 'true',
      descricao: 'Linhas horizontais de referência e a linha do zero.',
    },
    {
      nome: 'yAxisRight',
      tipo: VISIBILIDADE,
      padrao: "'hidden'",
      descricao:
        "Eixo da direita: espelho da esquerda, ou escala própria das séries com axis 'right'. Sem valor, com série nele, segue o yAxis.",
    },
    {
      nome: 'labelAngle',
      tipo: "0 | 45 | 90 | 'auto'",
      padrao: "'auto'",
      descricao: 'Ângulo dos rótulos do eixo de baixo.',
    },
    { nome: 'hidden', tipo: 'readonly string[]', descricao: 'Séries ocultas, pelo rótulo, no modo controlado.' },
    {
      nome: 'defaultHidden',
      tipo: 'readonly string[]',
      descricao: 'Séries ocultas de início, no modo não controlado.',
    },
    {
      nome: 'onHiddenChange',
      tipo: '(hidden: readonly string[]) => void',
      descricao: 'Avisa cada mudança feita pela legenda.',
    },
    {
      nome: 'onHover',
      tipo: '(category: ChartCategoryHover | null) => void',
      descricao: 'Categoria do ponto mais próximo; costura para o ChartTooltip.',
    },
    {
      nome: 'xAxisTitle',
      tipo: 'string',
      descricao:
        'Título do eixo das categorias, embaixo do desenho. O espaço sai da área de desenho; com o eixo em onHover, o título aparece e some com ele.',
    },
    { nome: 'yAxisTitle', tipo: 'string', descricao: 'Título do eixo de valor, à esquerda do desenho.' },
    {
      nome: 'yAxisRightTitle',
      tipo: 'string',
      descricao: 'Título do eixo de valor da direita; aparece mesmo que o eixo esteja oculto.',
    },
    {
      nome: 'minTickStep',
      tipo: 'number',
      descricao:
        'Passo mínimo entre as marcas do eixo de valor, na unidade do dado. Com 1, uma contagem de 0 a 2 marca 0, 1 e 2, e não 0, 0,2 … 1,8.',
    },
    { nome: 'emptyMessage', tipo: 'string', padrao: "'Sem dados no período'", descricao: 'Texto do estado vazio.' },
    {
      nome: 'palette',
      tipo: 'ChartPalette',
      descricao: (
        <>
          Lista de cores em rotação, ou <code>{'{ base }'}</code>, que gera os tons. Vence o <code>accent</code>.
        </>
      ),
    },
    {
      nome: 'onMarkClick',
      tipo: '(mark: ChartMarkClick) => void',
      descricao: 'Torna os pontos botões, percorridos pelas setas; o clique na faixa vale pelo ponto mais próximo.',
    },
    {
      nome: 'zoomable',
      tipo: 'boolean',
      padrao: 'false',
      descricao:
        'Zoom nas categorias: arrasto sobre o desenho, Ctrl ou ⌘ com a rolagem, dois dedos, teclado e os botões abaixo do gráfico, com os campos "De" e "Até".',
    },
    {
      nome: 'visibleRange',
      tipo: 'ChartVisibleRange | null',
      descricao:
        'Faixa visível, no modo controlado: { start, end }, índices de categories com as duas pontas incluídas; null é a vista inteira. Com zoomable, guarde o valor de onVisibleRangeChange.',
    },
    {
      nome: 'defaultVisibleRange',
      tipo: 'ChartVisibleRange | null',
      padrao: 'null',
      descricao: 'Faixa de início, no modo não controlado.',
    },
    {
      nome: 'onVisibleRangeChange',
      tipo: '(range: ChartVisibleRange | null) => void',
      descricao: 'A faixa pedida por um gesto, um botão, o teclado ou a visão geral.',
    },
    {
      nome: 'overview',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Visão geral com as séries inteiras, a janela e duas alças. Só com zoomable.',
    },
    {
      nome: 'showZoomControls',
      tipo: 'boolean',
      padrao: 'true',
      descricao:
        'Linha com a faixa escrita e os botões. Só com zoomable. Sem ela, ponha controles próprios sobre visibleRange; overview sozinha não muda o tamanho da faixa sem arrasto.',
    },
    {
      nome: 'minVisibleCategories',
      tipo: 'number',
      padrao: '2',
      descricao: 'Menor número de categorias à vista.',
    },
  ],
};
