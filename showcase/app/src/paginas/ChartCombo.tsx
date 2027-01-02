import { useState } from 'react';
import {
  Button,
  ChartCombo,
  ChartTooltip,
  formatCurrency,
  formatPercent,
  resolveSeriesColors,
  type AxisVisibility,
  type ChartComboAxis,
  type ChartCurve,
  type ChartLegendAlign,
  type ChartLegendPosition,
  type ChartVisibleRange,
  type MarkVisibility,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import {
  CONVERSAO,
  FATURAMENTO,
  MESES,
  OPCOES_DE_ACCENT,
  PRODUTOS,
  accentDa,
  formatarCompacto,
  VISIBILIDADES,
  FORMATOS,
} from '../dadosDosGraficos';
import { DecomposicaoDoCombo } from '../estrutura/decomposicao';

const SEMANAS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const ATENDIMENTOS = [58, 72, 84, 69, 91, 77];

const META = [50000, 50000, 50000, 70000, 70000, 70000];

const formatarConversao = (valor: number) => formatPercent(valor / 100, { decimals: 1 });

const playground = definirPlayground({
  inicial: {
    title: 'Faturamento e conversão',
    eixoDaLinha: 'right',
    curve: 'smooth',
    showDots: 'onHover',
    showDataLabels: 'hidden',
    legend: 'bottom',
    legendAlign: 'center',
    showLegend: 'visible',
    yAxis: 'visible',
    yAxisRight: 'automático',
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
    { tipo: 'opcoes', nome: 'eixoDaLinha', opcoes: ['left', 'right'] },
    { tipo: 'opcoes', nome: 'curve', opcoes: ['smooth', 'straight'] },
    { tipo: 'opcoes', nome: 'showDots', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'showDataLabels', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'legend', opcoes: ['top', 'right', 'bottom', 'left', 'none'] },
    { tipo: 'opcoes', nome: 'showLegend', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'legendAlign', opcoes: ['left', 'center', 'right'] },
    { tipo: 'opcoes', nome: 'yAxis', opcoes: ['visible', 'onHover', 'hidden'] },
    { tipo: 'opcoes', nome: 'yAxisRight', opcoes: ['automático', 'visible', 'onHover', 'hidden'] },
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
      <ChartCombo
        accent={accentDa(valores.accent)}
        categories={MESES}
        curve={valores.curve as ChartCurve}
        formatRightValue={formatarConversao}
        formatTooltipValue={FORMATOS[valores.formatTooltipValue]?.formatar}
        formatValue={FORMATOS[valores.formatValue].formatar}
        legend={valores.legend as ChartLegendPosition}
        legendAlign={valores.legendAlign as ChartLegendAlign}
        showLegend={valores.showLegend as MarkVisibility}
        onHiddenChange={(ocultas) => registrar(`onHiddenChange: [${ocultas.join(', ')}]`)}
        onHover={(categoria) =>
          registrar(`onHover: ${categoria ? `${categoria.category} (${categoria.index})` : null}`)
        }
        series={[
          { kind: 'bar', label: 'Faturamento', values: FATURAMENTO },
          { axis: valores.eixoDaLinha as ChartComboAxis, kind: 'line', label: 'Conversão', values: CONVERSAO },
        ]}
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
        yAxis={valores.yAxis as AxisVisibility}
        yAxisRight={valores.yAxisRight === 'automático' ? undefined : (valores.yAxisRight as AxisVisibility)}
      />
    </div>
  ),
  codigo: (valores) =>
    gerarJsx('ChartCombo', [
      ['title', valores.title],
      ['categories', expr('meses')],
      [
        'series',
        expr(
          `[\n  { kind: 'bar', label: 'Faturamento', values: faturamento },\n  { kind: 'line', label: 'Conversão', values: conversao${valores.eixoDaLinha === 'right' ? ", axis: 'right'" : ''} },\n]`,
        ),
      ],
      ['curve', valores.curve, 'smooth'],
      ['showDots', valores.showDots, 'onHover'],
      ['showDataLabels', valores.showDataLabels, 'hidden'],
      ['legend', valores.legend, 'bottom'],
      ['legendAlign', valores.legendAlign, 'center'],
      ['showLegend', valores.showLegend, 'visible'],
      ['yAxis', valores.yAxis, 'visible'],
      ['yAxisRight', valores.yAxisRight, 'automático'],
      ['zoomable', valores.zoomable, false],
      ['overview', valores.zoomable && valores.overview, false],
      ['showZoomControls', !valores.zoomable || valores.showZoomControls, true],
      ['minVisibleCategories', valores.zoomable ? valores.minVisibleCategories : 2, 2],
      ['accent', accentDa(valores.accent)],
      ['formatValue', expr(FORMATOS[valores.formatValue].codigo)],
      ['formatTooltipValue', FORMATOS[valores.formatTooltipValue] && expr(FORMATOS[valores.formatTooltipValue].codigo)],
      ['formatRightValue', expr('formatarConversao')],
      ['onHover', expr('(categoria) => setFaixa(categoria?.index ?? null)')],
    ]),
  verificar: (valores) => {
    const direita = valores.eixoDaLinha === 'right';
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
      direita
        ? {
            nivel: 'ok',
            titulo: 'Eixo declarado',
            detalhe: "A conversão declara axis: 'right' e ganha escala própria, com o zero alinhado ao da esquerda.",
          }
        : {
            nivel: 'atencao',
            titulo: 'Grandezas na mesma escala',
            detalhe: "Percentual na escala de reais: a linha se achata contra a base. Declare axis: 'right' na série.",
          },
    ];

    if (direita && valores.yAxisRight === 'hidden') {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Escala sem eixo',
        detalhe: 'Uma segunda escala sem eixo para lê-la é o duplo eixo que engana. Mantenha o eixo direito visível.',
      });
    }

    return verificacoes;
  },
});

function LeituraPorSerie() {
  const [faixa, setFaixa] = useState<number | null>(null);
  const cores = resolveSeriesColors([{}, {}]);

  return (
    <div style={{ width: '100%' }}>
      <ChartTooltip
        columns={[{ format: (valor) => (valor < 100 ? formatarConversao(valor) : formatCurrency(valor)) }]}
        computed="none"
        rows={
          faixa === null
            ? []
            : [
                { color: cores[0], label: 'Faturamento', values: [FATURAMENTO[faixa]] },
                { color: cores[1], label: 'Conversão', values: [CONVERSAO[faixa]] },
              ]
        }
        subtitle="Faturamento na escala da esquerda, conversão na da direita."
        title={faixa === null ? '' : MESES[faixa]}
      >
        <ChartCombo
          showTooltip={false}
          categories={MESES}
          formatRightValue={formatarConversao}
          formatValue={formatarCompacto}
          onHover={(categoria) => setFaixa(categoria?.index ?? null)}
          series={[
            { kind: 'bar', label: 'Faturamento', values: FATURAMENTO },
            { axis: 'right', kind: 'line', label: 'Conversão', values: CONVERSAO },
          ]}
          title="Faturamento e conversão"
        />
      </ChartTooltip>
    </div>
  );
}

function Modos() {
  return (
    <dl className="modes">
      <dt>
        <code>axis</code> da série
      </dt>
      <dd>
        É a declaração que faz nascer o eixo direito. O gráfico nunca parte a escala sozinho: um segundo eixo que
        aparece por conta própria torna o cruzamento entre linha e barra um artefato da escala, e não um fato do dado.
      </dd>
      <dt>Dois eixos</dt>
      <dd>
        O zero fica na mesma altura nos dois, e as barras de cada eixo crescem da mesma base. Os dois domínios caminham
        numa animação só, para as barras e as linhas chegarem juntas.
      </dd>
      <dt>Um eixo</dt>
      <dd>
        Sem série à direita, o domínio é único e o eixo direito, quando pedido, espelha o esquerdo. É o caso em que o
        cruzamento significa alguma coisa.
      </dd>
      <dt>
        <code>yAxisRight</code>
      </dt>
      <dd>Sem valor, aparece assim que uma série pertence à direita. Informado, impõe um dos três estados.</dd>
      <dt>
        Valor <code>null</code>
      </dt>
      <dd>Interrompe a curva e dispensa a barra daquela categoria.</dd>
    </dl>
  );
}

/** Dois anos fictícios, mês a mês. */
const MESES_DE_ZOOM = ['25', '26'].flatMap((ano) =>
  ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'].map((mes) => `${mes}/${ano}`),
);
const VALORES_DE_ZOOM = MESES_DE_ZOOM.map((_, i) => 40000 + Math.round(Math.sin(i / 2) * 12000) + i * 900);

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
      <ChartCombo
        categories={MESES_DE_ZOOM}
        formatValue={formatarCompacto}
        height={240}
        onVisibleRangeChange={setFaixa}
        overview
        series={[
          { kind: 'bar', label: 'Receita', values: VALORES_DE_ZOOM },
          { kind: 'line', label: 'Meta', values: VALORES_DE_ZOOM.map((valor) => valor + 6000) },
        ]}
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
          <ChartCombo
            categories={MESES_DE_ZOOM}
            formatValue={formatarCompacto}
            height={240}
            overview
            zoomable
            series={[
              { kind: 'bar', label: 'Receita', values: VALORES_DE_ZOOM },
              { kind: 'line', label: 'Meta', values: VALORES_DE_ZOOM.map((valor) => valor + 6000) },
            ]}
            title="Receita por mês"
          />
        </div>
      ),
      codigo: `<ChartCombo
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
<ChartCombo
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
      titulo: 'Meta e faixa aceitável',
      descricao:
        'A linha tracejada marca a meta, com o rótulo e o valor na ponta; a faixa é um fundo leve atrás das marcas. As duas entram na legenda, no nome do gráfico e na tabela, que diz se cada semana ficou acima, dentro ou abaixo. A escala se estende para alcançá-las.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartCombo
            categories={SEMANAS}
            height={240}
            references={[
              { type: 'line', value: 80, label: 'Meta' },
              { type: 'band', from: 60, to: 95, label: 'Faixa aceitável', tone: 'success' },
            ]}
            series={[
              { kind: 'bar', label: 'Atendimentos', values: ATENDIMENTOS },
              { kind: 'line', label: 'Média móvel', values: [58, 65, 71, 75, 79, 79] },
            ]}
            title="Atendimentos por semana"
          />
        </div>
      ),
      codigo: `<ChartCombo
  title="Atendimentos por semana"
  categories={semanas}
  series={[
    { kind: 'bar', label: 'Atendimentos', values: atendimentos },
    { kind: 'line', label: 'Média móvel', values: mediaMovel },
  ]}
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
          <ChartCombo
            categories={SEMANAS}
            exportable
            height={240}
            series={[
              { kind: 'bar', label: 'Atendimentos', values: ATENDIMENTOS },
              { kind: 'line', label: 'Média móvel', values: [58, 65, 71, 75, 79, 79] },
            ]}
            subtitle="Últimas 6 semanas"
            title="Atendimentos por semana"
          />
        </div>
      ),
      codigo: `<ChartCombo
  title="Atendimentos por semana"
  subtitle="Últimas 6 semanas"
  exportable
  categories={semanas}
  series={[
    { kind: 'bar', label: 'Atendimentos', values: atendimentos },
    { kind: 'line', label: 'Média móvel', values: mediaMovel },
  ]}
/>

// ou, sem o menu:
import { exportChart } from '@plenustech/design-system';
exportChart(ref.current, { format: 'png', fileName: 'atendimentos' });`,
    },
    {
      titulo: 'Decomposição por encaixe',
      descricao:
        'Arraste o canto da caixa. Sem espaço, o gráfico retira a legenda, o título dos eixos, os rótulos do eixo direito, depois os do esquerdo, os eixos e, por fim, a grade e os rótulos de dado, em vez de encolher tudo. A leitura continua pelo aria-label de cada marca e pela visão em tabela; o que se perde é o controle da legenda.',
      largo: true,
      Previa: DecomposicaoDoCombo,
      codigo: `<div style={{ height: 240, overflow: 'hidden', resize: 'both' }}>
  <ChartCombo height="fill" title="..." /* dados */ />
</div>`,
    },
    {
      titulo: 'Rótulo e curva por série, com títulos',
      descricao:
        'Barra e linha de valores próximos disputam o mesmo lugar: só a linha mostra o rótulo, em traço reto. Cada eixo tem o seu título e o seu passo mínimo.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartCombo
            categories={MESES}
            formatRightValue={formatarConversao}
            formatValue={formatarCompacto}
            height={240}
            minRightTickStep={1}
            series={[
              { kind: 'bar', label: 'Realizado', values: FATURAMENTO, showDataLabels: 'hidden' },
              { curve: 'straight', kind: 'line', label: 'Meta', showDataLabels: 'visible', values: META },
              { axis: 'right', kind: 'line', label: 'Conversão', values: CONVERSAO },
            ]}
            title="Realizado, meta e conversão"
            xAxisTitle="Mês"
            yAxisRightTitle="Conversão (%)"
            yAxisTitle="Faturamento (R$)"
          />
        </div>
      ),
      codigo: `<ChartCombo
  title="Realizado, meta e conversão"
  categories={meses}
  series={[
    { kind: 'bar', label: 'Realizado', values: realizado, showDataLabels: 'hidden' },
    { kind: 'line', label: 'Meta', values: meta, curve: 'straight', showDataLabels: 'visible' },
    { kind: 'line', label: 'Conversão', values: conversao, axis: 'right' },
  ]}
  xAxisTitle="Mês"
  yAxisTitle="Faturamento (R$)"
  yAxisRightTitle="Conversão (%)"
  minRightTickStep={1}
/>`,
    },
    {
      titulo: 'Eixo próprio para a segunda grandeza',
      descricao: 'O volume em barra, a taxa em linha, cada um na sua escala.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartCombo
            categories={MESES}
            formatRightValue={formatarConversao}
            formatValue={formatarCompacto}
            series={[
              { kind: 'bar', label: 'Faturamento', values: FATURAMENTO },
              { axis: 'right', kind: 'line', label: 'Conversão', values: CONVERSAO },
            ]}
            title="Faturamento e conversão"
          />
        </div>
      ),
      codigo: `<ChartCombo
  title="Faturamento e conversão"
  categories={meses}
  series={[
    { kind: 'bar', label: 'Faturamento', values: faturamento },
    { kind: 'line', label: 'Conversão', values: conversao, axis: 'right' },
  ]}
  formatValue={formatarCompacto}
  formatRightValue={(valor) => formatPercent(valor / 100, { decimals: 1 })}
/>`,
    },
    {
      titulo: 'Realizado contra a meta',
      descricao: 'Medidas comparáveis num eixo só: aqui o cruzamento da linha com a barra significa alguma coisa.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartCombo
            categories={MESES}
            formatValue={formatarCompacto}
            height={220}
            series={[
              { kind: 'bar', label: 'Realizado', values: FATURAMENTO },
              { kind: 'line', label: 'Meta', values: META },
            ]}
            title="Realizado contra a meta"
          />
        </div>
      ),
      codigo: `<ChartCombo
  title="Realizado contra a meta"
  categories={meses}
  series={[
    { kind: 'bar', label: 'Realizado', values: realizado },
    { kind: 'line', label: 'Meta', values: [50000, 50000, 50000, 70000, 70000, 70000] },
  ]}
  height={220}
  formatValue={formatarCompacto}
/>`,
    },
    {
      titulo: 'Uma medida por série no ponteiro',
      descricao: 'O subtítulo do ChartTooltip lembra qual escala lê cada linha.',
      Previa: LeituraPorSerie,
      codigo: `const [faixa, setFaixa] = useState<number | null>(null);
const cores = resolveSeriesColors([{}, {}]);

<ChartTooltip
  title={faixa === null ? '' : meses[faixa]}
  subtitle="Faturamento na escala da esquerda, conversão na da direita."
  columns={[{ format: (valor) => (valor < 100 ? formatarConversao(valor) : formatCurrency(valor)) }]}
  computed="none"
  rows={faixa === null ? [] : [
    { color: cores[0], label: 'Faturamento', values: [faturamento[faixa]] },
    { color: cores[1], label: 'Conversão', values: [conversao[faixa]] },
  ]}
>
  <ChartCombo showTooltip={false} ... onHover={(categoria) => setFaixa(categoria?.index ?? null)} />
</ChartTooltip>`,
    },
  ],
  faca: {
    Previa: () => (
      <div style={{ width: '100%' }}>
        <ChartCombo
          categories={MESES}
          formatRightValue={formatarConversao}
          formatValue={formatarCompacto}
          height={180}
          series={[
            { kind: 'bar', label: 'Faturamento', values: FATURAMENTO },
            { axis: 'right', kind: 'line', label: 'Conversão', values: CONVERSAO },
          ]}
          title="Faturamento e conversão"
        />
      </div>
    ),
    texto:
      'Uma categoria com duas leituras de naturezas diferentes: o volume em barra, a taxa em linha, com o eixo declarado.',
    codigo: `<ChartCombo
  title="Faturamento e conversão"
  categories={meses}
  series={[
    { kind: 'bar', label: 'Faturamento', values: faturamento },
    { kind: 'line', label: 'Conversão', values: conversao, axis: 'right' },
  ]}
  height={180}
  formatValue={formatarCompacto}
  formatRightValue={(valor) => formatPercent(valor / 100, { decimals: 1 })}
/>`,
  },
  evite: {
    Previa: () => (
      <div style={{ width: '100%' }}>
        <ChartCombo
          categories={MESES}
          formatValue={formatarCompacto}
          height={180}
          series={[
            { kind: 'bar', label: 'Faturamento', values: FATURAMENTO },
            { kind: 'bar', label: 'Produtos', values: PRODUTOS },
          ]}
          title="Faturamento e produtos"
        />
      </div>
    ),
    texto: 'Um único tipo de marca: com só barras ou só linhas, ChartBar e ChartLine são os componentes certos.',
    codigo: `<ChartCombo
  title="Faturamento e produtos"
  categories={meses}
  series={[
    { kind: 'bar', label: 'Faturamento', values: faturamento },
    { kind: 'bar', label: 'Produtos', values: produtos },
  ]}
  height={180}
  formatValue={formatarCompacto}
/>`,
  },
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
      teste: 'ChartCombo.test.tsx',
    },
    {
      garantia: 'Descrição da marca',
      como: (
        <>
          <code>aria-label</code> no formato do eixo a que a série pertence.
        </>
      ),
      teste: 'ChartCombo.test.tsx',
    },
    {
      garantia: 'Eixo declarado',
      como: 'O eixo direito nasce só quando uma série pertence a ele, com o zero alinhado.',
      teste: 'ChartCombo.test.tsx',
    },
    {
      garantia: 'Legenda como controle',
      como: (
        <>
          Botão com <code>aria-pressed</code>; desligar não repinta as demais séries.
        </>
      ),
      teste: 'ChartCombo.test.tsx',
    },
    {
      garantia: 'Ponto isolado',
      como: 'O ponto da linha sem vizinho aparece sempre.',
      teste: 'ponto-isolado.test.tsx',
    },
    {
      garantia: 'Ausência anunciada',
      como: 'Sem séries ou categorias, um EmptyState no lugar do desenho.',
      teste: 'ChartCombo.test.tsx',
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
    {
      nome: 'categories',
      tipo: 'readonly string[]',
      descricao: 'Categorias do eixo de baixo, comuns a barras e linhas.',
    },
    {
      nome: 'series',
      tipo: 'readonly ChartComboSeries[]',
      descricao: (
        <>
          <code>{"{ kind: 'bar' | 'line', label, values, axis?, curve?, showDataLabels?, color?, intent? }"}</code>;{' '}
          <code>axis</code> padrão <code>'left'</code>. <code>curve</code> e <code>showDataLabels</code> da série vencem
          os do gráfico.
        </>
      ),
    },
    {
      nome: 'formatValue',
      tipo: '(value: number) => string',
      padrao: 'formatNumber',
      descricao: 'Formato do eixo esquerdo e das séries dele.',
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
      descricao: 'Formato do eixo direito e das séries dele.',
    },
    { nome: 'curve', tipo: "'smooth' | 'straight'", padrao: "'smooth'", descricao: 'Traço das linhas.' },
    {
      nome: 'showDots',
      tipo: "'visible' | 'onHover' | 'hidden'",
      padrao: "'onHover'",
      descricao: 'Pontos das linhas; em onHover, os da categoria sob o ponteiro.',
    },
    {
      nome: 'showDataLabels',
      tipo: "'visible' | 'onHover' | 'hidden'",
      padrao: "'hidden'",
      descricao: 'Valor de cada marca; em onHover, os da barra sob o ponteiro e os das linhas na categoria dela.',
    },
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
      nome: 'yAxisRight',
      tipo: VISIBILIDADE,
      descricao: 'Eixo da direita. Sem valor, segue o yAxis quando uma série pertence a ele.',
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
      descricao: 'Categoria sob o ponteiro; costura para o ChartTooltip.',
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
        'Passo mínimo entre as marcas do eixo de valor, na unidade do dado. Com 1, uma contagem de 0 a 2 marca 0, 1 e 2, e não 0, 0,2 … 1,8. Vale para o eixo da esquerda.',
    },
    { nome: 'minRightTickStep', tipo: 'number', descricao: 'O mesmo passo mínimo, para o eixo da direita.' },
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
      descricao:
        'Torna barras e pontos botões de uma grade só: setas laterais entre categorias, verticais entre séries.',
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
