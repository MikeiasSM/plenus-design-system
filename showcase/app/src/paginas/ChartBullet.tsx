import { useState } from 'react';
import {
  ChartBullet,
  formatCurrency,
  formatNumber,
  formatPercent,
  SegmentedControl,
  Table,
  type ChartBulletOrientation,
  type ChartBulletPart,
  type ChartBulletProps,
  type ChartBulletRimPosition,
  type ChartGaugeIndicator,
  type ChartGaugeScaleLabels,
  type ChartGaugeSegment,
  type ChartGaugeSegmentStyle,
  type ChartGaugeSegmentUnit,
  type ChartGaugeSize,
  type ChartGaugeTicks,
  type ChartGaugeValueDisplay,
  type ChartLegendAlign,
  type ChartLegendPosition,
  type MarkVisibility,
  type SeriesIntent,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';
import { accentDa, OPCOES_DE_ACCENT, VISIBILIDADES } from '../dadosDosGraficos';

const moedaCompacta = (valor: number) => formatCurrency(valor, { compact: true });
const moedaExata = (valor: number) => formatCurrency(valor, { decimals: 0 });
const percentual = (valor: number) => `${formatNumber(valor)}%`;
const terabytes = (valor: number) => `${formatNumber(valor)} TB`;
const graus = (valor: number) => `${formatNumber(valor)} °C`;
const comSinal = (valor: number) => (valor > 0 ? '+' : '') + formatNumber(valor, { decimals: 0 }).replace('-', '−');
const milissegundos = (valor: number) => `${formatNumber(valor, { decimals: 0 })} ms`;
const pontosPercentuais = (variacao: number) => `${formatNumber(variacao, { decimals: 1 })} p.p.`;
const pontos = (variacao: number) => `${formatNumber(variacao, { decimals: 0 })} pts`;

/* ---- Cenários --------------------------------------------------------------------------------------------------- */

const FAIXAS_DO_ARMAZENAMENTO: ChartGaugeSegment[] = [
  { to: 1.4, intent: 'positive', label: 'Folga' },
  { to: 1.8, intent: 'warning', label: 'Planejar' },
  { intent: 'negative', label: 'Crítico' },
];

const FAIXAS_DO_SLA: ChartGaugeSegment[] = [
  { to: 80, intent: 'negative', label: 'Crítico' },
  { to: 90, intent: 'warning', label: 'Atenção' },
  { intent: 'positive', label: 'Bom' },
];

const FAIXAS_DO_NPS: ChartGaugeSegment[] = [
  { to: 0, intent: 'negative', label: 'Zona crítica' },
  { to: 50, intent: 'warning', label: 'Aperfeiçoamento' },
  { intent: 'positive', label: 'Qualidade' },
];

// Menor é melhor: as intenções invertem a ordem de sempre.
const FAIXAS_DA_API: ChartGaugeSegment[] = [
  { to: 200, intent: 'positive', label: 'Bom' },
  { to: 500, intent: 'warning', label: 'Atenção' },
  { intent: 'negative', label: 'Crítico' },
];

const FAIXAS_DA_META: ChartGaugeSegment[] = [
  { to: 0.7, intent: 'negative', label: 'Crítica' },
  { to: 1, intent: 'warning', label: 'Atenção' },
  { intent: 'positive', label: 'Atingida' },
];

const FAIXAS_DA_CAMARA: ChartGaugeSegment[] = [
  { to: 0, intent: 'negative', label: 'Congela' },
  { to: 2, intent: 'warning', label: 'Limite inferior' },
  { to: 8, intent: 'positive', label: 'Ideal' },
  { to: 10, intent: 'warning', label: 'Limite superior' },
  { intent: 'negative', label: 'Quebra' },
];

interface Cenario {
  codigo: { delta?: string; formatTooltipValue?: string; formatValue: string };
  /** Escala que o componente vai usar, para levar a posição do controle ao valor. */
  escala: readonly [number, number];
  props: Omit<ChartBulletProps, 'value'> & { target?: { label?: string; value: number } };
}

/** As faixas de cada cenário em valor; o playground as converte quando a unidade é a meta. */
const CENARIOS: Record<string, Cenario> = {
  Armazenamento: {
    escala: [0, 2],
    props: {
      title: 'Ocupação do armazenamento',
      max: 2,
      formatValue: terabytes,
      segments: FAIXAS_DO_ARMAZENAMENTO,
      target: { value: 1.6, label: 'Alerta' },
      valueLabel: 'de 2 TB',
      delta: { value: 0.08, label: 'em 30 dias', intent: 'warning', format: terabytes },
    },
    codigo: {
      formatValue: '(valor) => `${formatNumber(valor)} TB`',
      delta:
        "{ value: 0.08, label: 'em 30 dias', intent: 'warning', format: (variacao) => `${formatNumber(variacao)} TB` }",
    },
  },
  'Meta de faturamento': {
    escala: [0, 2_400_000],
    props: {
      title: 'Faturamento de outubro',
      formatValue: moedaCompacta,
      formatTooltipValue: moedaExata,
      segments: [
        { to: 1_400_000, intent: 'negative', label: 'Crítica' },
        { to: 2_000_000, intent: 'warning', label: 'Atenção' },
        { intent: 'positive', label: 'Atingida' },
      ],
      target: { value: 2_000_000, label: 'Meta' },
      delta: { value: 120_000, label: 'vs. setembro', format: moedaCompacta },
    },
    codigo: {
      formatValue: '(valor) => formatCurrency(valor, { compact: true })',
      formatTooltipValue: '(valor) => formatCurrency(valor, { decimals: 0 })',
      delta:
        "{ value: 120000, label: 'vs. setembro', format: (variacao) => formatCurrency(variacao, { compact: true }) }",
    },
  },
  'SLA de atendimento': {
    escala: [0, 100],
    props: {
      title: 'SLA de atendimento',
      max: 100,
      formatValue: percentual,
      segments: FAIXAS_DO_SLA,
      target: { value: 95, label: 'Meta' },
      valueLabel: 'chamados no prazo',
      delta: { value: 3.2, label: 'vs. setembro', format: pontosPercentuais },
    },
    codigo: {
      formatValue: '(valor) => `${formatNumber(valor)}%`',
      delta:
        "{ value: 3.2, label: 'vs. setembro', format: (variacao) => `${formatNumber(variacao, { decimals: 1 })} p.p.` }",
    },
  },
  'NPS do trimestre': {
    escala: [-100, 100],
    props: {
      title: 'NPS do trimestre',
      min: -100,
      max: 100,
      formatValue: comSinal,
      segments: FAIXAS_DO_NPS,
      target: { value: 50, label: 'Meta' },
      valueLabel: '1.284 respostas',
      delta: { value: 6, label: 'vs. 2º tri', format: pontos },
    },
    codigo: {
      formatValue: "(valor) => (valor > 0 ? '+' : '') + formatNumber(valor, { decimals: 0 }).replace('-', '−')",
      delta:
        "{ value: 6, label: 'vs. 2º tri', format: (variacao) => `${formatNumber(variacao, { decimals: 0 })} pts` }",
    },
  },
  Disponibilidade: {
    escala: [99, 100],
    props: {
      title: 'Disponibilidade em 30 dias',
      min: 99,
      max: 100,
      formatValue: percentual,
      segments: [
        { to: 99.5, intent: 'negative', label: 'Fora do SLA' },
        { to: 99.9, intent: 'warning', label: 'Risco' },
        { intent: 'positive', label: 'No SLA' },
      ],
      target: { value: 99.9, label: 'SLA' },
    },
    codigo: { formatValue: '(valor) => `${formatNumber(valor)}%`' },
  },
};

function faixasNaUnidade(cenario: Cenario, unidade: ChartGaugeSegmentUnit) {
  const meta = cenario.props.target?.value;
  const faixas = cenario.props.segments ?? [];

  return unidade === 'value' || !meta
    ? faixas
    : faixas.map((faixa) => (faixa.to === undefined ? faixa : { ...faixa, to: faixa.to / meta }));
}

function codigoDasFaixas(faixas: readonly ChartGaugeSegment[]) {
  const linhas = faixas.map((faixa) => {
    const partes = [
      faixa.to === undefined ? undefined : `to: ${Number(faixa.to.toFixed(4))}`,
      `intent: '${faixa.intent}'`,
      `label: '${faixa.label}'`,
    ].filter(Boolean);

    return `  { ${partes.join(', ')} },`;
  });

  return `[\n${linhas.join('\n')}\n]`;
}

function descreverParte(parte: ChartBulletPart) {
  if (parte.kind === 'value') return `valor ${formatNumber(parte.value)}`;
  if (parte.kind === 'target') return `${parte.label ?? 'meta'} ${formatNumber(parte.value)}`;
  if (parte.kind === 'comparison') return `${parte.label ?? 'referência'} ${formatNumber(parte.value)}`;
  if (parte.kind === 'projection') return `${parte.label ?? 'projeção'} ${formatNumber(parte.value)}`;

  return `faixa ${parte.label ?? parte.index + 1}, de ${formatNumber(parte.from)} a ${formatNumber(parte.to)}${parte.current ? ', a do valor' : ''}`;
}

const AUTOMATICO = 'automático';
const ALTURAS = [AUTOMATICO, '200', '320', '400'];
const CORES: Record<string, string | undefined> = {
  nenhuma: undefined,
  'série 3': 'var(--pl-chart-series-3)',
  'série 5': 'var(--pl-chart-series-5)',
};

function marcaEm([inicio, fim]: readonly [number, number], fracao: number, label?: string) {
  return { label, value: Number((inicio + (fim - inicio) * fracao).toFixed(2)) };
}

function origemDa(opcao: string, [inicio, fim]: readonly [number, number]) {
  return opcao === AUTOMATICO ? undefined : opcao === 'início da escala' ? inicio : (inicio + fim) / 2;
}

const playground = definirPlayground({
  inicial: {
    cenario: 'Armazenamento',
    posicaoNaEscala: 73,
    orientation: 'horizontal',
    height: AUTOMATICO,
    segmentStyle: 'rim',
    rimPosition: 'end',
    showSegmentLabels: 'visible',
    segmentUnit: 'value',
    valueDisplay: 'value',
    indicator: AUTOMATICO,
    origin: AUTOMATICO,
    thickness: 18,
    trackRadius: 5,
    size: 'default',
    intent: 'nenhuma',
    color: 'nenhuma',
    target: true,
    delta: true,
    showValue: true,
    valueLabel: true,
    hideTitle: false,
    ticks: 'major',
    tickCount: 4,
    scaleLabels: 'ticks',
    comparison: false,
    projection: false,
    segmentGap: 0,
    segmentPalette: 'series',
    showLegend: AUTOMATICO,
    legend: 'bottom',
    legendAlign: 'center',
    showTooltip: true,
    onMarkClick: false,
    semDado: false,
    loading: false,
    accent: 'nenhuma',
  },
  controles: [
    { tipo: 'opcoes', nome: 'cenario', opcoes: Object.keys(CENARIOS) },
    { tipo: 'numero', nome: 'posicaoNaEscala', min: -10, max: 120, passo: 1 },
    { tipo: 'opcoes', nome: 'orientation', opcoes: ['horizontal', 'vertical'] },
    { tipo: 'opcoes', nome: 'height', opcoes: ALTURAS },
    { tipo: 'opcoes', nome: 'segmentStyle', opcoes: ['rim', 'track', 'hidden'] },
    { tipo: 'opcoes', nome: 'rimPosition', opcoes: ['end', 'start'] },
    { tipo: 'opcoes', nome: 'showSegmentLabels', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'segmentUnit', opcoes: ['value', 'percentOfTarget'] },
    { tipo: 'opcoes', nome: 'valueDisplay', opcoes: ['value', 'percentOfTarget'] },
    { tipo: 'opcoes', nome: 'indicator', opcoes: [AUTOMATICO, 'fill', 'needle', 'fillAndNeedle'] },
    { tipo: 'opcoes', nome: 'origin', opcoes: [AUTOMATICO, 'início da escala', 'meio da escala'] },
    { tipo: 'numero', nome: 'thickness', min: 6, max: 40, passo: 1 },
    { tipo: 'numero', nome: 'trackRadius', min: 0, max: 20, passo: 1 },
    { tipo: 'opcoes', nome: 'size', opcoes: ['default', 'compact'] },
    { tipo: 'opcoes', nome: 'intent', opcoes: ['nenhuma', 'segment', 'positive', 'warning', 'negative', 'neutral'] },
    { tipo: 'opcoes', nome: 'color', opcoes: Object.keys(CORES) },
    { tipo: 'booleano', nome: 'target' },
    { tipo: 'booleano', nome: 'comparison' },
    { tipo: 'booleano', nome: 'projection' },
    { tipo: 'numero', nome: 'segmentGap', min: 0, max: 12, passo: 1 },
    { tipo: 'opcoes', nome: 'segmentPalette', opcoes: ['series', 'tones'] },
    { tipo: 'booleano', nome: 'delta' },
    { tipo: 'booleano', nome: 'showValue' },
    { tipo: 'booleano', nome: 'valueLabel' },
    { tipo: 'booleano', nome: 'hideTitle' },
    { tipo: 'opcoes', nome: 'ticks', opcoes: ['hidden', 'major', 'majorAndMinor'] },
    { tipo: 'numero', nome: 'tickCount', min: 2, max: 10 },
    { tipo: 'opcoes', nome: 'scaleLabels', opcoes: ['hidden', 'minMax', 'ticks'] },
    { tipo: 'opcoes', nome: 'showLegend', opcoes: [AUTOMATICO, ...VISIBILIDADES] },
    { tipo: 'opcoes', nome: 'legend', opcoes: ['top', 'right', 'bottom', 'left', 'none'] },
    { tipo: 'opcoes', nome: 'legendAlign', opcoes: ['left', 'center', 'right'] },
    { tipo: 'booleano', nome: 'showTooltip' },
    { tipo: 'booleano', nome: 'onMarkClick' },
    { tipo: 'booleano', nome: 'semDado' },
    { tipo: 'booleano', nome: 'loading' },
    { tipo: 'opcoes', nome: 'accent', opcoes: OPCOES_DE_ACCENT },
  ],
  renderizar: (valores, registrar) => {
    const cenario = CENARIOS[valores.cenario];
    const [inicio, fim] = cenario.escala;

    return (
      <div style={{ width: '100%' }}>
        <ChartBullet
          {...cenario.props}
          accent={accentDa(valores.accent)}
          color={CORES[valores.color]}
          comparison={valores.comparison ? marcaEm(cenario.escala, 0.55, 'Ano anterior') : undefined}
          delta={valores.delta ? cenario.props.delta : undefined}
          height={valores.height === AUTOMATICO ? undefined : Number(valores.height)}
          hideTitle={valores.hideTitle}
          indicator={valores.indicator === AUTOMATICO ? undefined : (valores.indicator as ChartGaugeIndicator)}
          intent={valores.intent === 'nenhuma' ? undefined : (valores.intent as SeriesIntent | 'segment')}
          legend={valores.legend as ChartLegendPosition}
          legendAlign={valores.legendAlign as ChartLegendAlign}
          loading={valores.loading}
          onHover={(parte) => parte && registrar(`onHover: ${descreverParte(parte)}`)}
          onMarkClick={valores.onMarkClick ? (parte) => registrar(`onMarkClick: ${descreverParte(parte)}`) : undefined}
          orientation={valores.orientation as ChartBulletOrientation}
          projection={valores.projection ? marcaEm(cenario.escala, 0.9) : undefined}
          origin={origemDa(valores.origin, cenario.escala)}
          rimPosition={valores.rimPosition as ChartBulletRimPosition}
          scaleLabels={valores.scaleLabels as ChartGaugeScaleLabels}
          segmentStyle={valores.segmentStyle as ChartGaugeSegmentStyle}
          segmentUnit={valores.segmentUnit as ChartGaugeSegmentUnit}
          segmentGap={valores.segmentGap}
          segmentPalette={valores.segmentPalette as ChartBulletProps['segmentPalette']}
          segments={faixasNaUnidade(cenario, valores.segmentUnit as ChartGaugeSegmentUnit)}
          showLegend={valores.showLegend === AUTOMATICO ? undefined : (valores.showLegend as MarkVisibility)}
          showSegmentLabels={valores.showSegmentLabels as MarkVisibility}
          showTooltip={valores.showTooltip}
          showValue={valores.showValue}
          size={valores.size as ChartGaugeSize}
          target={valores.target ? cenario.props.target : undefined}
          thickness={valores.thickness}
          tickCount={valores.tickCount}
          ticks={valores.ticks as ChartGaugeTicks}
          trackRadius={valores.trackRadius}
          value={valores.semDado ? null : inicio + ((fim - inicio) * valores.posicaoNaEscala) / 100}
          valueDisplay={valores.valueDisplay as ChartGaugeValueDisplay}
          valueLabel={valores.valueLabel ? cenario.props.valueLabel : undefined}
        />
      </div>
    );
  },
  codigo: (valores) => {
    const cenario = CENARIOS[valores.cenario];
    const [inicio, fim] = cenario.escala;
    const { props } = cenario;
    const valor = Number((inicio + ((fim - inicio) * valores.posicaoNaEscala) / 100).toFixed(2));

    return gerarJsx('ChartBullet', [
      ['title', props.title],
      ['hideTitle', valores.hideTitle, false],
      ['accent', accentDa(valores.accent)],
      ['loading', valores.loading, false],
      ['value', valores.semDado ? expr('null') : valor],
      ['min', props.min],
      ['max', props.max],
      ['formatValue', expr(cenario.codigo.formatValue)],
      ['formatTooltipValue', cenario.codigo.formatTooltipValue && expr(cenario.codigo.formatTooltipValue)],
      ['valueDisplay', valores.valueDisplay, 'value'],
      ['orientation', valores.orientation, 'horizontal'],
      ['height', valores.height === AUTOMATICO ? undefined : Number(valores.height)],
      ['origin', origemDa(valores.origin, cenario.escala)],
      ['indicator', valores.indicator, AUTOMATICO],
      ['thickness', valores.thickness, 18],
      ['trackRadius', valores.trackRadius],
      ['size', valores.size, 'default'],
      ['intent', valores.intent, 'nenhuma'],
      ['color', CORES[valores.color]],
      ['segments', expr(codigoDasFaixas(faixasNaUnidade(cenario, valores.segmentUnit as ChartGaugeSegmentUnit)))],
      ['segmentUnit', valores.segmentUnit, 'value'],
      ['segmentGap', valores.segmentGap, 0],
      ['segmentPalette', valores.segmentPalette, 'series'],
      [
        'comparison',
        valores.comparison
          ? expr(`{ value: ${marcaEm(cenario.escala, 0.55).value}, label: 'Ano anterior' }`)
          : undefined,
      ],
      ['projection', valores.projection ? expr(`{ value: ${marcaEm(cenario.escala, 0.9).value} }`) : undefined],
      ['segmentStyle', valores.segmentStyle, 'rim'],
      ['rimPosition', valores.segmentStyle === 'rim' ? valores.rimPosition : undefined, 'end'],
      ['showSegmentLabels', valores.showSegmentLabels, 'hidden'],
      [
        'target',
        valores.target && props.target
          ? expr(`{ value: ${props.target.value}, label: '${props.target.label}' }`)
          : undefined,
      ],
      ['ticks', valores.ticks, 'hidden'],
      ['tickCount', valores.ticks === 'hidden' && valores.scaleLabels !== 'ticks' ? undefined : valores.tickCount, 5],
      ['scaleLabels', valores.scaleLabels, 'minMax'],
      ['showValue', valores.showValue ? undefined : expr('false')],
      ['valueLabel', valores.valueLabel ? props.valueLabel : undefined],
      ['delta', valores.delta && cenario.codigo.delta ? expr(cenario.codigo.delta) : undefined],
      ['showLegend', valores.showLegend, AUTOMATICO],
      ['legend', valores.legend],
      ['legendAlign', valores.legendAlign, 'center'],
      ['showTooltip', valores.showTooltip ? undefined : expr('false')],
      ['onMarkClick', valores.onMarkClick ? expr('(parte) => abrirDetalhe(parte)') : undefined],
    ]);
  },
  verificar: (valores) => {
    const verificacoes: Verificacao[] = [];

    if (valores.loading || valores.semDado) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Imagem sem valor',
        detalhe: 'Carregando ou sem dado, o desenho é role="img" com o estado no nome.',
      });
    } else if (valores.onMarkClick) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Partes acionáveis',
        detalhe:
          'role="group" com a frase no nome; valor, faixas e marcas são botões numa parada só de Tab, percorridos pelas setas.',
      });
    } else {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Medidor',
        detalhe: 'role="meter" com aria-valuenow, aria-valuemin, aria-valuemax e aria-valuetext.',
      });
    }

    const meta = CENARIOS[valores.cenario].props.target;

    if (
      (!valores.target || !meta) &&
      (valores.valueDisplay === 'percentOfTarget' || valores.segmentUnit === 'percentOfTarget')
    ) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Sem meta',
        detalhe: 'percentOfTarget precisa de uma meta positiva. Sem ela, exibição e faixas voltam à unidade do valor.',
      });
    }

    if (valores.size === 'compact') {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Compacto',
        detalhe:
          'Marcas, rótulos de escala, nomes de faixa, rótulo da meta e variação saem do desenho. A barra fica com 12px no máximo.',
      });
    }

    return verificacoes;
  },
});

/* ---- Exemplos -------------------------------------------------------------------------------------------------- */

const PILHA = { display: 'grid', gap: 24, width: '100%' } as const;
const GRADE = {
  display: 'grid',
  gap: 24,
  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
  width: '100%',
} as const;

const ARMAZENAMENTO = {
  formatValue: terabytes,
  max: 2,
  segments: FAIXAS_DO_ARMAZENAMENTO,
  target: { value: 1.6, label: 'Alerta' },
  value: 1.46,
} as const;

function LinhaFina() {
  return (
    <div style={PILHA}>
      <ChartBullet {...ARMAZENAMENTO} title="Linha fina abaixo" />
      <ChartBullet {...ARMAZENAMENTO} rimPosition="start" title="Linha fina acima" />
    </div>
  );
}

const SLA = {
  formatValue: percentual,
  max: 100,
  segments: FAIXAS_DO_SLA,
  target: { value: 95, label: 'Meta' },
  value: 87.4,
} as const;

function Legendas() {
  return (
    <div style={PILHA}>
      <div style={GRADE}>
        <ChartBullet {...SLA} legend="top" legendAlign="left" title="Em cima, à esquerda" />
        <ChartBullet {...SLA} legend="bottom" showLegend="onHover" title="Só com o ponteiro ou o foco" />
      </div>
      <ChartBullet {...SLA} legend="right" title="À direita" />
      <ChartBullet {...SLA} legend="left" title="À esquerda" />
    </div>
  );
}

function PartesClicaveis() {
  const [ativada, setAtivada] = useState<ChartBulletPart | null>(null);

  return (
    <div style={PILHA}>
      <ChartBullet {...SLA} legend="bottom" onMarkClick={setAtivada} title="SLA de atendimento" />
      <p aria-live="polite" className="note">
        {ativada ? `Parte ativada: ${descreverParte(ativada)}.` : 'Nenhuma parte ativada.'}
      </p>
    </div>
  );
}

const CENTROS = [
  { nome: 'Norte', ocupacao: 72 },
  { nome: 'Centro', ocupacao: 38 },
  { nome: 'Sul', ocupacao: 21 },
];

const FAIXAS_DE_ESTOQUE: ChartGaugeSegment[] = [
  { to: 25, intent: 'negative', label: 'Crítico' },
  { to: 45, intent: 'warning', label: 'Baixo' },
  { intent: 'positive', label: 'Normal' },
];

function Vertical() {
  return (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', width: '100%' }}>
      {CENTROS.map((centro) => (
        <ChartBullet
          formatValue={percentual}
          height={320}
          key={centro.nome}
          max={100}
          orientation="vertical"
          segments={FAIXAS_DE_ESTOQUE}
          thickness={28}
          title={centro.nome}
          value={centro.ocupacao}
        />
      ))}
    </div>
  );
}

const ORCAMENTOS = [
  { id: 'fiscal', projeto: 'Integração fiscal', uso: 78 },
  { id: 'portal', projeto: 'Novo portal', uso: 94 },
  { id: 'dados', projeto: 'Migração de dados', uso: 41 },
];

const FAIXAS_DE_ORCAMENTO: ChartGaugeSegment[] = [
  { to: 70, intent: 'positive', label: 'Folga' },
  { to: 90, intent: 'warning', label: 'Atenção' },
  { intent: 'negative', label: 'Estouro' },
];

function OrcamentoNaTabela() {
  return (
    <div style={{ width: '100%' }}>
      <Table label="Orçamento por projeto" rows={ORCAMENTOS} size="sm">
        <Table.Header>
          <Table.Column id="projeto">Projeto</Table.Column>
          <Table.Column id="medidor">Orçamento</Table.Column>
          <Table.Column id="uso">Usado</Table.Column>
        </Table.Header>
        <Table.Body items={ORCAMENTOS}>
          {(linha) => (
            <Table.Row id={linha.id}>
              <Table.Cell>{linha.projeto}</Table.Cell>
              <Table.Cell>
                <div style={{ width: 160 }}>
                  <ChartBullet
                    formatValue={percentual}
                    hideTitle
                    max={100}
                    segments={FAIXAS_DE_ORCAMENTO}
                    showValue={false}
                    size="compact"
                    thickness={9}
                    title={`Orçamento de ${linha.projeto}`}
                    value={linha.uso}
                  />
                </div>
              </Table.Cell>
              <Table.Cell>{percentual(linha.uso)}</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    </div>
  );
}

const VENDEDORES = [
  { nome: 'Ana Ribeiro', valor: 381_000, meta: 300_000 },
  { nome: 'Bruno Tavares', valor: 276_000, meta: 260_000 },
  { nome: 'Carla Mendes', valor: 225_000, meta: 250_000 },
  { nome: 'Diego Farias', valor: 204_000, meta: 240_000 },
  { nome: 'Elisa Moura', valor: 213_000, meta: 260_000 },
  { nome: 'Fábio Nunes', valor: 117_000, meta: 220_000 },
  { nome: 'Gabriela Rocha', valor: 200_000, meta: 230_000 },
  { nome: 'Hugo Lima', valor: 224_000, meta: 240_000 },
];

const VENDEDORES_POR_ATINGIMENTO = [...VENDEDORES].sort((a, b) => b.valor / b.meta - a.valor / a.meta);

/** A grade e a ordem são do produto: um ChartBullet por vendedor, com o máximo na mesma fração da meta de cada um. */
function MetaPorVendedor() {
  const [exibicao, setExibicao] = useState<ChartGaugeValueDisplay>('percentOfTarget');

  return (
    <div className="stack" style={{ width: '100%' }}>
      <SegmentedControl
        items={[
          { label: 'Moeda', value: 'value' },
          { label: '% da meta', value: 'percentOfTarget' },
        ]}
        label="Exibir"
        onValueChange={(valor) => setExibicao(valor as ChartGaugeValueDisplay)}
        size="sm"
        value={exibicao}
      />
      <div style={GRADE}>
        {VENDEDORES_POR_ATINGIMENTO.map((vendedor) => (
          <ChartBullet
            formatTooltipValue={moedaExata}
            formatValue={moedaCompacta}
            key={vendedor.nome}
            max={vendedor.meta * 1.3}
            segmentUnit="percentOfTarget"
            segments={FAIXAS_DA_META}
            size="compact"
            target={{ value: vendedor.meta, label: 'Meta' }}
            thickness={12}
            title={vendedor.nome}
            value={vendedor.valor}
            valueDisplay={exibicao}
          />
        ))}
      </div>
    </div>
  );
}

const FAIXAS_EM_TONS: ChartGaugeSegment[] = [
  { to: 1_400_000, label: 'Fraco' },
  { to: 2_000_000, label: 'Regular' },
  { label: 'Bom' },
];

const RECEITA = {
  formatValue: moedaCompacta,
  max: 2_500_000,
  segments: FAIXAS_EM_TONS,
  segmentPalette: 'tones',
  segmentStyle: 'track',
  target: { value: 2_000_000, label: 'Meta' },
  thickness: 22,
} as const;

function EmTons() {
  return (
    <div style={PILHA}>
      <ChartBullet
        {...RECEITA}
        comparison={{ value: 1_500_000, label: 'Ano anterior' }}
        title="Receita"
        value={1_720_000}
      />
      <ChartBullet
        {...RECEITA}
        comparison={{ value: 1_900_000, label: 'Ano anterior' }}
        title="Receita da filial"
        value={2_100_000}
      />
    </div>
  );
}

function MesEmAndamento() {
  return (
    <div style={{ width: '100%' }}>
      <ChartBullet
        {...RECEITA}
        onMarkClick={() => {}}
        projection={{ value: 1_860_000 }}
        title="Receita até o dia 18"
        value={1_150_000}
      />
    </div>
  );
}

function EmBlocos() {
  return (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', width: '100%' }}>
      {[
        { nome: 'Loja A', valor: 1_900_000, projecao: 2_100_000 },
        { nome: 'Loja B', valor: 1_200_000, projecao: 1_500_000 },
      ].map(({ nome, projecao, valor }) => (
        <ChartBullet
          formatValue={moedaCompacta}
          height={320}
          key={nome}
          max={2_500_000}
          orientation="vertical"
          projection={{ value: projecao }}
          segmentGap={4}
          segments={FAIXAS_EM_TONS}
          segmentPalette="tones"
          segmentStyle="track"
          target={{ value: 2_000_000, label: 'Meta' }}
          title={nome}
          value={valor}
        />
      ))}
    </div>
  );
}

function MarcasNoCompacto() {
  return (
    <div style={PILHA}>
      {[
        { nome: 'Norte', valor: 1_400_000, anterior: 1_200_000, projecao: 1_800_000 },
        { nome: 'Sul', valor: 2_100_000, anterior: 1_900_000, projecao: 2_300_000 },
      ].map(({ anterior, nome, projecao, valor }) => (
        <ChartBullet
          comparison={{ value: anterior, label: 'Ano anterior' }}
          formatValue={moedaCompacta}
          key={nome}
          max={2_500_000}
          projection={{ value: projecao }}
          segmentGap={2}
          segmentPalette="tones"
          segments={FAIXAS_EM_TONS}
          size="compact"
          target={{ value: 2_000_000 }}
          title={nome}
          value={valor}
        />
      ))}
    </div>
  );
}

/* ---- Variantes e modos ----------------------------------------------------------------------------------------- */

const CODIGO_DAS_VARIANTES = `<ChartBullet title="SLA de atendimento" value={87.4} max={100} segments={faixasDoSla} target={{ value: 95 }} indicator="fill" />
<ChartBullet title="SLA de atendimento" value={87.4} max={100} segments={faixasDoSla} target={{ value: 95 }} indicator="needle" />
<ChartBullet title="SLA de atendimento" value={87.4} max={100} segments={faixasDoSla} target={{ value: 95 }} indicator="fillAndNeedle" />

<ChartBullet title="SLA de atendimento" value={87.4} max={100} segments={faixasDoSla} target={{ value: 95 }} segmentStyle="rim" />
<ChartBullet title="SLA de atendimento" value={87.4} max={100} segments={faixasDoSla} target={{ value: 95 }} segmentStyle="track" />
<ChartBullet title="SLA de atendimento" value={87.4} max={100} segments={faixasDoSla} target={{ value: 95 }} segmentStyle="hidden" intent="segment" />`;

function Variantes() {
  return (
    <Demonstracao codigo={CODIGO_DAS_VARIANTES}>
      <div className="demo-grid">
        {(['fill', 'needle', 'fillAndNeedle'] as const).map((indicator) => (
          <div className="demo-box" key={indicator}>
            <ChartBullet {...SLA} indicator={indicator} title={`indicator="${indicator}"`} />
          </div>
        ))}
        {(['rim', 'track', 'hidden'] as const).map((segmentStyle) => (
          <div className="demo-box" key={segmentStyle}>
            <ChartBullet
              {...SLA}
              intent={segmentStyle === 'hidden' ? 'segment' : undefined}
              segmentStyle={segmentStyle}
              title={`segmentStyle="${segmentStyle}"`}
            />
          </div>
        ))}
      </div>
    </Demonstracao>
  );
}

const CODIGO_DOS_ESTADOS = `<ChartBullet title="Acima do máximo" value={112} max={100} segments={faixasDoSla} target={{ value: 95 }} />
<ChartBullet title="Carregando" value={87.4} max={100} segments={faixasDoSla} target={{ value: 95 }} loading />
<ChartBullet title="Sem dado" value={null} max={100} segments={faixasDoSla} target={{ value: 95 }} />`;

function Modos() {
  return (
    <div className="stack">
      <Demonstracao codigo={CODIGO_DOS_ESTADOS}>
        <div className="stack">
          <dl className="modes">
            <dt>Escala e faixas</dt>
            <dd>
              As regras são as do <code>ChartGauge</code>: cada faixa vai do fim da anterior até o seu <code>to</code>,
              e sem <code>max</code> e com meta a escala vai a 120% dela.
            </dd>
            <dt>Zero e origem</dt>
            <dd>
              Numa escala que cruza o zero, a barra parte dele, ou de <code>origin</code>, com uma marca fina.
            </dd>
            <dt>Escala que não parte do zero</dt>
            <dd>
              Com <code>min</code> acima de zero, o comprimento da barra não representa o valor, e o padrão de{' '}
              <code>indicator</code> passa a <code>needle</code>. O valor informado na propriedade vence.
            </dd>
            <dt>Fora da escala</dt>
            <dd>
              A barra para na ponta e o texto diz &quot;acima do máximo&quot; ou &quot;abaixo do mínimo&quot;. A faixa
              atual é classificada pelo valor real, mesmo quando ela não cabe no desenho.
            </dd>
            <dt>
              <code>size=&quot;compact&quot;</code>
            </dt>
            <dd>
              Para célula de tabela e cartão pequeno: marcas, rótulos de escala, nomes de faixa, rótulo da meta e
              variação saem do desenho.
            </dd>
          </dl>
          <div style={GRADE}>
            <ChartBullet {...SLA} title="Acima do máximo" value={112} />
            <ChartBullet {...SLA} loading title="Carregando" />
            <ChartBullet {...SLA} title="Sem dado" value={null} />
          </div>
        </div>
      </Demonstracao>
      <p className="note">
        Carregando ou sem dado, o desenho vira <code>role=&quot;img&quot;</code>: um medidor sem valor não existe.
      </p>
    </div>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Linha fina abaixo e acima',
      descricao:
        'O desenho padrão: barra cheia de uma cor só, e as faixas numa linha fina ao lado, abaixo ou, com rimPosition="start", acima. Cada faixa, o valor e a meta respondem sozinhos ao ponteiro.',
      Previa: LinhaFina,
      codigo: `<ChartBullet title="Linha fina abaixo" value={1.46} max={2} formatValue={terabytes}
  segments={faixasDoArmazenamento} target={{ value: 1.6, label: 'Alerta' }} />
<ChartBullet title="Linha fina acima" rimPosition="start" /* mesmos dados */ />`,
    },
    {
      titulo: 'Barra dentro das faixas',
      descricao: 'O desenho clássico: faixas ao fundo, esmaecidas, e a barra por dentro, mais fina.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartBullet {...SLA} segmentStyle="track" showSegmentLabels="visible" title="SLA de atendimento" />
        </div>
      ),
      codigo: `<ChartBullet
  title="SLA de atendimento"
  value={87.4}
  max={100}
  formatValue={(valor) => \`\${formatNumber(valor)}%\`}
  segments={faixasDoSla}
  target={{ value: 95, label: 'Meta' }}
  segmentStyle="track"
  showSegmentLabels="visible"
/>`,
    },
    {
      titulo: 'Faixas em tons e segunda marca',
      descricao:
        'segmentPalette="tones" pinta as faixas em tons de um matiz, a primeira mais forte, e deixa a barra na cor do texto. comparison é o losango vazado.',
      largo: true,
      Previa: EmTons,
      codigo: `<ChartBullet
  title="Receita"
  value={1720000}
  max={2500000}
  segments={faixas}
  segmentPalette="tones"
  segmentStyle="track"
  thickness={22}
  target={{ value: 2000000, label: 'Meta' }}
  comparison={{ value: 1500000, label: 'Ano anterior' }}
/>`,
    },
    {
      titulo: 'Período em andamento, com projeção',
      descricao:
        'projection é o valor calculado pelo produto para o fim do período: hachura do realizado até ele, e uma linha sob o número.',
      largo: true,
      Previa: MesEmAndamento,
      codigo: `<ChartBullet {...receita} title="Receita até o dia 18" value={1150000} projection={{ value: 1860000 }}
  onMarkClick={abrirDetalhe} />`,
    },
    {
      titulo: 'Em pé, em blocos',
      descricao: 'segmentGap separa as faixas, cortando trilho, faixas e barra, também na vertical.',
      Previa: EmBlocos,
      codigo: `<ChartBullet {...loja} orientation="vertical" height={320} segmentGap={4} segmentStyle="track"
  projection={{ value: 2100000 }} />`,
    },
    {
      titulo: 'Marcas no compacto',
      descricao: 'Sem os rótulos: a segunda marca e a projeção ficam no desenho, no balão e no texto acessível.',
      Previa: MarcasNoCompacto,
      codigo: `<ChartBullet {...loja} size="compact" segmentGap={2}
  comparison={{ value: 1200000, label: 'Ano anterior' }} projection={{ value: 1800000 }} />`,
    },
    {
      titulo: 'Barra na cor da faixa',
      descricao:
        'Com intent="segment", a barra assume a cor da faixa em que o valor caiu. Um color informado vence. Cinco faixas, com o ideal no meio.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartBullet
            formatValue={graus}
            intent="segment"
            max={15}
            min={-5}
            scaleLabels="ticks"
            segments={FAIXAS_DA_CAMARA}
            tickCount={4}
            ticks="major"
            title="Câmara fria 2"
            value={3.8}
            valueLabel="leitura de agora"
          />
        </div>
      ),
      codigo: `<ChartBullet
  title="Câmara fria 2"
  value={3.8}
  min={-5}
  max={15}
  formatValue={(valor) => \`\${formatNumber(valor)} °C\`}
  intent="segment"
  segments={[
    { to: 0, intent: 'negative', label: 'Congela' },
    { to: 2, intent: 'warning', label: 'Limite inferior' },
    { to: 8, intent: 'positive', label: 'Ideal' },
    { to: 10, intent: 'warning', label: 'Limite superior' },
    { intent: 'negative', label: 'Quebra' },
  ]}
  ticks="major"
  tickCount={4}
  scaleLabels="ticks"
  valueLabel="leitura de agora"
/>`,
    },
    {
      titulo: 'Legenda nos lados e com o ponteiro',
      descricao:
        'legend diz o lado e showLegend, quando. Em onHover, a legenda escondida não ocupa lugar, e a altura da figura é a mesma nos dois estados; onde não há hover, ela fica à vista. Ao lado e em figura estreita, desce para baixo. Passar na entrada realça a faixa.',
      largo: true,
      Previa: Legendas,
      codigo: `<ChartBullet {...sla} legend="top" legendAlign="left" />
<ChartBullet {...sla} legend="bottom" showLegend="onHover" />
<ChartBullet {...sla} legend="right" />
<ChartBullet {...sla} legend="left" />`,
    },
    {
      titulo: 'Partes clicáveis',
      descricao:
        'Com onMarkClick, o valor, cada faixa e cada marca viram botões numa parada só de Tab. No toque, o primeiro toque fixa a parte e o segundo a ativa.',
      Previa: PartesClicaveis,
      codigo: `const [ativada, setAtivada] = useState(null);

<ChartBullet {...sla} legend="bottom" onMarkClick={setAtivada} title="SLA de atendimento" />
// { kind: 'value', value } | { kind: 'segment', index, label, from, to, current }
// | { kind: 'target' | 'comparison' | 'projection', label, value }`,
    },
    {
      titulo: 'Menor é melhor, com ponteiro',
      descricao: 'A ordem das faixas diz o que é melhor. Ponteiro sobre o trilho colorido, com o limite como meta.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartBullet
            delta={{ value: -18, label: 'vs. hora anterior', intent: 'positive', format: milissegundos }}
            formatValue={milissegundos}
            indicator="needle"
            max={1000}
            scaleLabels="ticks"
            segmentStyle="track"
            segments={FAIXAS_DA_API}
            target={{ label: 'Limite', value: 250 }}
            ticks="majorAndMinor"
            title="Tempo de resposta da API"
            value={320}
            valueLabel="últimos 15 min"
          />
        </div>
      ),
      codigo: `<ChartBullet
  title="Tempo de resposta da API"
  value={320}
  max={1000}
  formatValue={(valor) => \`\${formatNumber(valor, { decimals: 0 })} ms\`}
  indicator="needle"
  segmentStyle="track"
  segments={[
    { to: 200, intent: 'positive', label: 'Bom' },
    { to: 500, intent: 'warning', label: 'Atenção' },
    { intent: 'negative', label: 'Crítico' },
  ]}
  target={{ label: 'Limite', value: 250 }}
  ticks="majorAndMinor"
  scaleLabels="ticks"
  valueLabel="últimos 15 min"
  delta={{ value: -18, label: 'vs. hora anterior', intent: 'positive', format: (variacao) => \`\${formatNumber(variacao, { decimals: 0 })} ms\` }}
/>`,
    },
    {
      titulo: 'Escala que cruza o zero',
      descricao: 'NPS de −100 a 100: a barra parte do zero, não do mínimo.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartBullet
            delta={{ value: 6, label: 'vs. 2º tri', format: pontos }}
            formatValue={comSinal}
            max={100}
            min={-100}
            scaleLabels="ticks"
            segments={FAIXAS_DO_NPS}
            target={{ value: 50, label: 'Meta' }}
            tickCount={4}
            title="NPS do trimestre"
            value={-18}
            valueLabel="1.284 respostas"
          />
        </div>
      ),
      codigo: `<ChartBullet
  title="NPS do trimestre"
  value={-18}
  min={-100}
  max={100}
  formatValue={(valor) => (valor > 0 ? '+' : '') + formatNumber(valor, { decimals: 0 }).replace('-', '−')}
  segments={faixasDoNps}
  target={{ value: 50, label: 'Meta' }}
  scaleLabels="ticks"
  tickCount={4}
  valueLabel="1.284 respostas"
  delta={{ value: 6, label: 'vs. 2º tri', format: (variacao) => \`\${formatNumber(variacao, { decimals: 0 })} pts\` }}
/>`,
    },
    {
      titulo: 'Vertical',
      descricao: 'A mesma API em pé. A grade com os três centros é composição do produto.',
      Previa: Vertical,
      codigo: `{centros.map((centro) => (
  <ChartBullet key={centro.nome} title={centro.nome} value={centro.ocupacao} max={100}
    formatValue={(valor) => \`\${formatNumber(valor)}%\`} segments={faixasDeEstoque}
    orientation="vertical" height={320} thickness={28} />
))}`,
    },
    {
      titulo: 'Compacto em célula de tabela',
      descricao: 'Sem título visível nem número: o percentual está na coluna ao lado, e a faixa vem pela linha fina.',
      Previa: OrcamentoNaTabela,
      codigo: `<Table.Cell>
  <ChartBullet
    title={\`Orçamento de \${linha.projeto}\`}
    hideTitle
    showValue={false}
    value={linha.uso}
    max={100}
    formatValue={(valor) => \`\${formatNumber(valor)}%\`}
    segments={faixasDeOrcamento}
    size="compact"
    thickness={9}
  />
</Table.Cell>`,
    },
    {
      titulo: 'Meta por vendedor',
      descricao:
        'Um ChartBullet por pessoa, em ordem de atingimento. Com max na mesma fração da meta de cada um, as metas ficam alinhadas e as barras se comparam. A grade, a ordem e a exibição são composição do produto.',
      largo: true,
      Previa: MetaPorVendedor,
      codigo: `const [exibicao, setExibicao] = useState('percentOfTarget');

{porAtingimento(vendedores).map((vendedor) => (
  <ChartBullet
    key={vendedor.nome}
    title={vendedor.nome}
    value={vendedor.valor}
    max={vendedor.meta * 1.3}
    target={{ value: vendedor.meta, label: 'Meta' }}
    formatValue={(valor) => formatCurrency(valor, { compact: true })}
    formatTooltipValue={(valor) => formatCurrency(valor, { decimals: 0 })}
    valueDisplay={exibicao}
    segmentUnit="percentOfTarget"
    segments={faixasDaMeta}
    size="compact"
    thickness={12}
  />
))}`,
    },
  ],
  faca: {
    Previa: () => (
      <div style={{ width: '100%' }}>
        <ChartBullet {...SLA} title="SLA de atendimento" />
      </div>
    ),
    texto:
      'Uma medida numa escala com faixas de significado e meta, onde o espaço é largo e baixo, ou em coluna estreita. Isso é ChartBullet. Várias medidas são vários componentes.',
    codigo: `<ChartBullet
  title="SLA de atendimento"
  value={87.4}
  max={100}
  formatValue={(valor) => \`\${formatNumber(valor)}%\`}
  segments={faixasDoSla}
  target={{ value: 95, label: 'Meta' }}
/>`,
  },
  evite: {
    Previa: () => (
      <div style={{ width: '100%' }}>
        <ChartBullet formatValue={(valor) => formatPercent(valor / 100)} max={100} title="Espaço ocupado" value={64} />
      </div>
    ),
    texto:
      'Uma medida parada numa faixa conhecida, sem faixas desenhadas nem meta, é Meter. Várias categorias contra uma referência comum são ChartBar com references.',
    codigo: `<ChartBullet
  title="Espaço ocupado"
  value={64}
  max={100}
  formatValue={(valor) => formatPercent(valor / 100)}
/>`,
  },
  Variantes,
  Modos,
  teclado: [
    {
      teclas: ['Tab'],
      acao: 'Sem onMarkClick, o medidor não recebe foco. Com ele, a Tab entra numa parte e a seguinte sai do componente.',
    },
    {
      teclas: ['←', '→', '↑', '↓'],
      acao: 'Com onMarkClick, andam entre o valor, a projeção, as faixas, a meta e a segunda marca: → e ↓ avançam na horizontal; → e ↑, na vertical.',
    },
    { teclas: ['Home', 'End'], acao: 'Vão à primeira e à última parte.' },
    { teclas: ['Enter', 'Espaço'], acao: 'Ativam a parte com foco.' },
    { teclas: ['Esc'], acao: 'Fecha o balão aberto pelo foco.' },
  ],
  notaDaApi: (
    <>
      Sem <code>onMarkClick</code>, o ChartBullet é um <code>meter</code>. Com ele, passa a <code>group</code> com
      botões: o conteúdo de um <code>meter</code> é apresentacional, e controles dentro dele não chegariam à tecnologia
      assistiva.
    </>
  ),
  garantias: [
    {
      garantia: 'Medidor',
      como: (
        <>
          <code>role=&quot;meter&quot;</code> nomeado pelo <code>title</code>, com <code>aria-valuenow</code>,{' '}
          <code>aria-valuemin</code>, <code>aria-valuemax</code> e a frase no <code>aria-valuetext</code>.
        </>
      ),
      teste: 'ChartBullet.test.tsx',
    },
    {
      garantia: 'Partes acionáveis',
      como: 'Com onMarkClick, group com botões nomeados, uma parada de Tab, setas, Home e End.',
      teste: 'ChartBullet.test.tsx',
    },
    {
      garantia: 'Toque',
      como: 'O primeiro toque fixa a parte e o balão; o segundo ativa onMarkClick.',
      teste: 'ChartBullet.test.tsx',
    },
    {
      garantia: 'Faixa pelo valor real',
      como: 'Fora da escala, a faixa atual continua a do valor, e não a da ponta do desenho.',
      teste: 'ChartBullet.test.tsx',
    },
    {
      garantia: 'Estados',
      como: 'Carregando e sem dado viram role="img" com o estado no nome.',
      teste: 'ChartBullet.test.tsx',
    },
  ],
  api: [
    { nome: 'title', tipo: 'string', descricao: 'Título visível e nome acessível.' },
    { nome: 'hideTitle', tipo: 'boolean', padrao: 'false', descricao: 'Título só para o leitor de tela.' },
    {
      nome: 'value',
      tipo: 'number | null',
      descricao: 'O valor medido. null é sem dado: aparece emptyMessage e o papel vira img.',
    },
    { nome: 'min', tipo: 'number', padrao: '0', descricao: 'Início da escala. Pode ser negativo.' },
    { nome: 'max', tipo: 'number', padrao: '100 · com meta, 120% dela', descricao: 'Fim da escala.' },
    { nome: 'origin', tipo: 'number', padrao: 'automático', descricao: 'De onde a barra parte.' },
    {
      nome: 'orientation',
      tipo: "'horizontal' | 'vertical'",
      padrao: "'horizontal'",
      descricao: 'Sentido da barra.',
    },
    {
      nome: 'segments',
      tipo: 'readonly ChartGaugeSegment[]',
      padrao: '[]',
      descricao: 'Faixas em ordem crescente: { to?, label?, color?, intent? }.',
    },
    {
      nome: 'segmentUnit',
      tipo: "'value' | 'percentOfTarget'",
      padrao: "'value'",
      descricao: 'Unidade do to. Em percentOfTarget, fração da meta.',
    },
    {
      nome: 'segmentStyle',
      tipo: "'track' | 'rim' | 'hidden'",
      padrao: "'rim'",
      descricao: 'Faixas numa linha fina ao lado, ao fundo da barra ou só no texto.',
    },
    {
      nome: 'rimPosition',
      tipo: "'start' | 'end'",
      padrao: "'end'",
      descricao: 'Lado da linha fina. start é acima na horizontal e à esquerda na vertical.',
    },
    { nome: 'showSegmentLabels', tipo: 'MarkVisibility', padrao: "'hidden'", descricao: 'Nome de cada faixa.' },
    {
      nome: 'target',
      tipo: 'ChartGaugeTarget',
      descricao: '{ value, label? }: traço que cruza a barra e as faixas.',
    },
    {
      nome: 'valueDisplay',
      tipo: "'value' | 'percentOfTarget'",
      padrao: "'value'",
      descricao: 'Leitura no valor ou no atingimento da meta.',
    },
    {
      nome: 'comparison',
      tipo: '{ value: number; label?: string }',
      descricao: "Segunda marca: losango vazado no meio da barra. Não muda a escala. Nome padrão 'Referência'.",
    },
    {
      nome: 'projection',
      tipo: '{ value: number; label?: string }',
      descricao:
        "Do valor até a projeção: hachura com contorno tracejado e traço no fim. Nome padrão 'Projeção no fim do período'.",
    },
    { nome: 'segmentGap', tipo: 'number', padrao: '0', descricao: 'Vão entre as faixas, em px.' },
    {
      nome: 'segmentPalette',
      tipo: "'series' | 'tones'",
      padrao: "'series'",
      descricao: 'tones: um matiz (accent, ou a cor do texto), da primeira faixa, mais forte, à última.',
    },
    { nome: 'showValue', tipo: 'boolean', padrao: 'true', descricao: 'O número acima da barra.' },
    {
      nome: 'valueLabel',
      tipo: 'string',
      descricao: 'Texto ao lado do número. Sem ele, na leitura contra a meta, a outra leitura.',
    },
    {
      nome: 'delta',
      tipo: 'ChartGaugeDelta',
      descricao: '{ value, label?, intent?, format? }: variação com seta e sinal.',
    },
    {
      nome: 'indicator',
      tipo: "'fill' | 'needle' | 'fillAndNeedle'",
      padrao: "'fill' · 'needle' com min acima de 0",
      descricao: 'Barra, ponteiro ou os dois.',
    },
    { nome: 'thickness', tipo: 'number', padrao: '18 · compact até 12', descricao: 'Espessura da barra, em px.' },
    { nome: 'trackRadius', tipo: 'number', padrao: 'raio sm', descricao: 'Raio das pontas.' },
    { nome: 'size', tipo: "'default' | 'compact'", padrao: "'default'", descricao: 'Densidade do desenho.' },
    {
      nome: 'height',
      tipo: "number | 'fill'",
      padrao: 'do conteúdo · vertical 260',
      descricao: 'Altura do desenho.',
    },
    { nome: 'ticks', tipo: "'hidden' | 'major' | 'majorAndMinor'", padrao: "'hidden'", descricao: 'Marcas.' },
    { nome: 'tickCount', tipo: 'number', padrao: '5', descricao: 'Divisões principais entre min e max.' },
    {
      nome: 'scaleLabels',
      tipo: "'hidden' | 'minMax' | 'ticks'",
      padrao: "'minMax'",
      descricao: 'Rótulos da escala.',
    },
    {
      nome: 'formatValue',
      tipo: '(value: number) => string',
      padrao: 'formatNumber',
      descricao: 'Formato do desenho.',
    },
    {
      nome: 'formatTooltipValue',
      tipo: '(value: number) => string',
      padrao: 'formatValue',
      descricao: 'Formato exato do balão.',
    },
    { nome: 'ariaValueText', tipo: 'string', padrao: 'montado', descricao: 'Troca a frase do valor.' },
    {
      nome: 'showLegend',
      tipo: "'visible' | 'hidden' | 'onHover'",
      padrao: "'visible' com legend · senão 'hidden'",
      descricao: 'Quando a legenda aparece.',
    },
    {
      nome: 'legend',
      tipo: "'top' | 'bottom' | 'left' | 'right' | 'none'",
      padrao: "'bottom'",
      descricao: 'Lado da legenda. none a esconde sempre.',
    },
    {
      nome: 'legendAlign',
      tipo: "'left' | 'center' | 'right'",
      padrao: "'center'",
      descricao: 'Alinhamento da legenda em cima e embaixo.',
    },
    {
      nome: 'onHover',
      tipo: '(part: ChartBulletPart | null) => void',
      descricao: 'Parte sob o ponteiro, o foco ou a entrada da legenda; null ao sair.',
    },
    {
      nome: 'onMarkClick',
      tipo: '(part: ChartBulletPart) => void',
      descricao: 'Parte ativada. Com ele, as partes viram botões.',
    },
    { nome: 'showTooltip', tipo: 'boolean', padrao: 'true', descricao: 'Um balão por parte.' },
    {
      nome: 'intent',
      tipo: "SeriesIntent | 'segment'",
      descricao: "Cor da barra. 'segment' segue a faixa do valor. color vence.",
    },
    { nome: 'color', tipo: 'string', descricao: 'Cor da barra.' },
    { nome: 'accent', tipo: 'string', descricao: 'Cor de tema da barra e das faixas sem cor nem intenção.' },
    {
      nome: 'loading',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Trilho pulsando, com o lugar do que vai chegar guardado.',
    },
    {
      nome: 'emptyMessage',
      tipo: 'string',
      padrao: "'Sem dados no período'",
      descricao: 'Texto quando value é null.',
    },
  ],
};
