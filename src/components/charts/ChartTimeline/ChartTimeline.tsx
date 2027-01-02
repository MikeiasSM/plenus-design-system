import { group as groupBy, least, max, min, sum } from 'd3-array';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type UIEvent,
} from 'react';
import { Button } from '../../actions/Button';
import { EmptyState } from '../../feedback/EmptyState';
import { IconChartBar } from '../../icons';
import { ChartTooltip } from '../ChartTooltip';
import {
  CHART_LABEL_OFFSET,
  ChartLegend,
  Grid,
  RangeSelection,
  RangeZoomControls,
  chartRoot,
  isDevelopment,
  measureLabel,
  roundedBarPath,
  truncateToWidth,
  measureLabels,
  useChartMetrics,
  TABLE_TOGGLE_MIN_WIDTH,
  useRangeZoom,
  useTouchPin,
  useSeriesToggle,
  zoomHint,
  type AxisVisibility,
  type ChartHeight,
  type ChartLegendAlign,
  type ChartLegendEntry,
  type ChartRootProps,
  type LabelFont,
  useLegendReveal,
  LegendSlot,
  type MarkVisibility,
} from '../core';
import {
  INTENT_TOKENS,
  resolveSeriesColors,
  textColorOn,
  type ChartPalette,
  type SeriesAppearance,
  type SeriesIntent,
} from '../palette';
import { linearScale } from '../scales';
import type { ChartGaugeSegment } from '../ChartGauge';
import { useMergedRefs } from '../../../hooks/useMergedRefs';
import { formatNumber, formatPercent } from '../../../utils/formatters';
import { formatDuration } from '../../../utils/formatters/formatDuration';
import { blockRepeatedPress } from '../../../utils/press/press';
import { ChartTimelineTable } from './ChartTimelineTable';
import { DependencyFlags, DependencyLayer } from './DependencyLayer';
import { diamondPath, MilestoneMark } from './MilestoneMark';
import { rowWindow, scrollToItem } from './rowWindow';
import { TimelineLabels, TimelineSummaries } from './TimelineColumns';
import {
  dependencyTypeName,
  describeDelay,
  resolveDependencies,
  type DependencyTarget,
  type ResolvedDependency,
} from './timelineDependencies';
import {
  cornersOf,
  dependencyNodes,
  markItems,
  milestoneItemId,
  milestoneShapes,
  MILESTONE_REACH,
  segmentItemId,
  segmentShape,
  type MilestoneShape,
  type SegmentShape,
  type DependencyOwner,
  type TimelineFrame,
  type TimelineMarkItem,
  type TimelineMilestonePoint,
  type TimelineRowItem,
} from './timelineGeometry';
import {
  layoutTimeline,
  rowsInDisplayOrder,
  statesToSegments,
  toRange,
  toTimelineSegments,
  type TimelineItem,
  type TimelineRange,
} from './timelineLayout';
import { readingsToSegments, thresholdNames, thresholdSeries } from './timelineReadings';
import { timelineTableRows } from './timelineTableRows';
import {
  autoDomain,
  clockPosition,
  durationMs,
  formatPeriod,
  formatPosition,
  timeTicks,
  toDate,
  toPosition,
} from './timelineTime';
import { timelineTooltip, type TimelineMarker, type TimelineRowBand, type TimelineTarget } from './timelineTooltip';
import { useDependencyFocus } from './useDependencyFocus';
import { GROUP_BAR, milestoneNames, useTimelineRoutes } from './useTimelineRoutes';
import { useViewAnnouncement } from '../core/useViewAnnouncement';
import { useVisibleRange } from './useVisibleRange';
import chartStyles from '../core/Chart.module.css';
import zoomStyles from '../core/RangeZoom.module.css';
import { useShowTableToggle } from '../ChartsProvider';
import styles from './ChartTimeline.module.css';
import { thinScrollbar } from '../../../utils/scrollbar/scrollbar';

/** Em `calendar`, `Date` ou milissegundos desde a epoca; em `dayHours`, `Date` pela hora do dia ou a hora decimal. */
export type ChartTimelineTime = Date | number;
export type ChartTimelineScale = 'calendar' | 'dayHours';
export type ChartTimelineOverlap = 'stack' | 'overlay';
export type ChartTimelineDensity = 'sm' | 'md';
export type ChartTimelineSegmentLabels = 'auto' | 'visible' | 'hidden';
export type ChartTimelineSegmentLabelContent = 'duration' | 'label';
export type ChartTimelineLabelAlign = 'start' | 'center' | 'end';
export type ChartTimelineMarkerShape = 'line' | 'dot' | 'diamond';

export interface ChartTimelineRow {
  description?: string;
  /** Chave do grupo a que a linha pertence. */
  group?: string;
  /** Identifica a linha; o `label` pode repetir. */
  key: string;
  label: string;
}

export interface ChartTimelineGroup {
  key: string;
  label: string;
}

export interface ChartTimelineSeries extends SeriesAppearance {
  label: string;
}

export interface ChartTimelineSegment {
  end: ChartTimelineTime;
  /** Identifica o intervalo para as `dependencies`; única entre intervalos e marcos. */
  key?: string;
  /** Nome do intervalo, como a reuniao ou o responsavel. */
  label?: string;
  /** De 0 a 1. */
  progress?: number;
  /** `key` da linha. */
  row: string;
  /** `label` da serie. */
  series: string;
  start: ChartTimelineTime;
}

export interface ChartTimelineState {
  row: string;
  /** `label` da serie. */
  state: string;
  time: ChartTimelineTime;
}

export interface ChartTimelineRowBand {
  end: ChartTimelineTime;
  row: string;
  series: string;
  start: ChartTimelineTime;
}

export interface ChartTimelineBand {
  end: ChartTimelineTime;
  label?: string;
  series: string;
  start: ChartTimelineTime;
}

export interface ChartTimelineMarker {
  label?: string;
  row: string;
  series: string;
  shape?: ChartTimelineMarkerShape;
  time: ChartTimelineTime;
}

export interface ChartTimelineReferenceLine {
  intent?: SeriesIntent;
  label: string;
  time: ChartTimelineTime;
}

export interface ChartTimelineSummary {
  subtitle?: string;
  title: string;
}

/** Intervalo clicado e a linha dele. */
export interface ChartTimelineMark {
  row: ChartTimelineRow;
  segment: ChartTimelineSegment;
}

/** Instante com nome, como uma aprovação ou uma entrega: não tem duração. */
export interface ChartTimelineMilestone {
  /** Identifica o marco para as `dependencies`; única entre intervalos e marcos. */
  key: string;
  label: string;
  /** `key` da linha. */
  row: string;
  /** `label` da série. */
  series: string;
  time: ChartTimelineTime;
}

/** Marco clicado e a linha dele. */
export interface ChartTimelineMilestoneMark {
  milestone: ChartTimelineMilestone;
  row: ChartTimelineRow;
}

/** Ponta da antecessora e ponta da sucessora que a dependência liga. */
export type ChartTimelineDependencyType = 'finish-to-start' | 'start-to-start' | 'finish-to-finish' | 'start-to-finish';

export interface ChartTimelineDependency {
  /** `key` da antecessora. */
  from: string;
  /** `key` da sucessora. */
  to: string;
  /** O padrão é `finish-to-start`. */
  type?: ChartTimelineDependencyType;
}

export interface ChartTimelineDependencyMark {
  dependency: ChartTimelineDependency;
  /** A sucessora está antes do que a dependência permite. */
  violated: boolean;
}

export type ChartTimelineDependencyVisibility = 'visible' | 'onHover' | 'hidden';
export type ChartTimelineDependencyHighlight = 'chain' | 'adjacent' | 'none';
export type ChartTimelineMilestoneLabels = 'visible' | 'auto' | 'hidden';

/** Período à vista. Em `calendar`, as pontas entregues são `Date`; em `dayHours`, a hora decimal. */
export interface ChartTimelineVisibleRange {
  end: ChartTimelineTime;
  start: ChartTimelineTime;
}

/** Leitura de uma linha: vale até a seguinte da mesma linha. */
export interface ChartTimelineReading {
  /** `key` da linha. */
  row: string;
  time: ChartTimelineTime;
  /** `null` é lacuna: o trecho fica vazio. */
  value: number | null;
}

export interface ChartTimelineProps extends Omit<ChartRootProps, 'hidden'> {
  /** Cor de tema que abre a paleta das séries sem cor nem intenção, como nos demais gráficos. */
  accent?: string;
  axisPosition?: 'top' | 'bottom';
  /** Faixas globais, hachuradas em todas as linhas, como o adicional noturno ou o fim de semana. */
  bands?: readonly ChartTimelineBand[];
  collapsedGroups?: readonly string[];
  collapsibleGroups?: boolean;
  /** Em largura estreita, o resumo vai para baixo do rotulo ou sai. */
  compactSummary?: 'below' | 'hidden';
  defaultCollapsedGroups?: readonly string[];
  /** Series ocultas de inicio, enquanto o produto nao controla `hidden`. */
  defaultHidden?: readonly string[];
  /** Período à vista de início, enquanto o produto não controla `visibleRange`. */
  defaultVisibleRange?: ChartTimelineVisibleRange | null;
  density?: ChartTimelineDensity;
  /** Faixa fixa do eixo. Sem ela, do primeiro ao ultimo instante, arredondada a hora ou ao dia. */
  domain?: readonly [ChartTimelineTime, ChartTimelineTime];
  /** Ligações entre intervalos e marcos, pela `key`. A que aponta para uma `key` desconhecida não é desenhada. */
  dependencies?: readonly ChartTimelineDependency[];
  emptyMessage?: string;
  emptyRowLabel?: string;
  /** Formato do valor das `readings` na legenda, no balão e na tabela. As durações continuam em `formatValue`. */
  formatReading?: (value: number) => string;
  formatTick?: (time: Date) => string;
  formatTime?: (time: Date) => string;
  formatTooltipValue?: (durationMs: number) => string;
  /** Formato das duracoes no rotulo da barra, na descricao e na tabela. */
  formatValue?: (durationMs: number) => string;
  groups?: readonly ChartTimelineGroup[];
  /** Altura da area das linhas, com o eixo: as linhas rolam na vertical e o eixo fica fixo. `fill` ocupa a altura imposta pelo conteiner. Sem ela, a altura vem das linhas. */
  height?: ChartHeight;
  /** Rotulos das series desligadas pela legenda (controlado). Substitui o `hidden` nativo da figure. */
  hidden?: readonly string[];
  /**
   * O que o ponteiro, o foco ou o clique num intervalo realça: toda a cadeia de antecessoras e sucessoras, só as
   * vizinhas, ou nada. O clique fixa o realce; outro clique, a área vazia ou Esc soltam. O padrão é `chain`.
   */
  highlightDependencies?: ChartTimelineDependencyHighlight;
  highlightOnHover?: boolean;
  legend?: 'top' | 'bottom' | 'none';
  legendAlign?: ChartLegendAlign;
  markers?: readonly ChartTimelineMarker[];
  mergeConsecutive?: boolean;
  /** Marcos: losango com nome, foco e clique próprios, que as `dependencies` podem ligar. */
  milestones?: readonly ChartTimelineMilestone[];
  /** Abaixo dessa largura, o desenho rola de lado dentro do conteiner, com rotulos e resumo fixos. */
  minPlotWidth?: number;
  /**
   * Menor período à vista, pelo usuário, por `visibleRange` ou por `defaultVisibleRange`: em milissegundos em
   * `calendar` (padrão, 1 dia) e em horas em `dayHours` (padrão, 1 hora). O gráfico que não passa do mínimo não tem
   * zoom: num de até 1 dia em `calendar`, informe um menor.
   */
  minVisibleRange?: number;
  onCollapsedGroupsChange?: (collapsed: readonly string[]) => void;
  /** Clique ou toque na seta. Só do ponteiro: pelo teclado, a dependência é lida na descrição dos itens. */
  onDependencyClick?: (mark: ChartTimelineDependencyMark) => void;
  /** Entrada e saída do ponteiro na seta; `null` na saída. */
  onDependencyHover?: (mark: ChartTimelineDependencyMark | null) => void;
  /** Rotulos das series ocultas, a cada alternancia da legenda. */
  onHiddenChange?: (hidden: readonly string[]) => void;
  /** Com ele, os intervalos viram botoes e entram no teclado. */
  onMarkClick?: (mark: ChartTimelineMark) => void;
  /** Com ele, os marcos viram botões e entram no teclado. */
  onMilestoneClick?: (mark: ChartTimelineMilestoneMark) => void;
  /** A cada mudança do período à vista; `null` ao voltar à vista inteira. */
  onVisibleRangeChange?: (range: ChartTimelineVisibleRange | null) => void;
  overlap?: ChartTimelineOverlap;
  /** Linhas desenhadas além das visíveis, acima e abaixo, com `virtualized`. O padrão é 4. */
  overscan?: number;
  /** Cores das series sem cor propria: lista em rotacao ou `{ base }`, que gera os tons. Vence o `accent`. */
  palette?: ChartPalette;
  /** Alternativa a `segments` e `states`: o valor de cada leitura, classificado pelas `thresholds`. */
  readings?: readonly ChartTimelineReading[];
  referenceLines?: readonly ChartTimelineReferenceLine[];
  rowBands?: readonly ChartTimelineRowBand[];
  rowGap?: number;
  rowLabelWidth?: number | 'auto';
  /** Coluna de resumo, calculada sobre os intervalos visiveis da linha: a legenda filtra a leitura inteira. */
  rowSummary?: (row: ChartTimelineRow, segments: readonly ChartTimelineSegment[]) => ChartTimelineSummary | undefined;
  rows: readonly ChartTimelineRow[];
  segmentLabel?: ChartTimelineSegmentLabelContent;
  segmentLabelAlign?: ChartTimelineLabelAlign;
  segments?: readonly ChartTimelineSegment[];
  /**
   * Séries da legenda e das cores. Só com `readings` é dispensável: as das faixas saem das `thresholds`, e as daqui
   * se somam. Marcos, marcadores e faixas continuam precisando da série deles aqui.
   */
  series?: readonly ChartTimelineSeries[];
  /** Setas sempre à vista, só no caminho realçado, ou só na descrição e na tabela. O padrão é `visible`. */
  showDependencies?: ChartTimelineDependencyVisibility;
  showGrid?: boolean;
  /** Nome do marco ao lado do losango; em `auto`, só no caminho realçado e no marco com o ponteiro ou o foco. O padrão é `visible`. */
  showMilestoneLabels?: ChartTimelineMilestoneLabels;
  showProgress?: boolean;
  showSegmentLabels?: ChartTimelineSegmentLabels;
  /**
   * Quando a legenda aparece; o lado é de `legend`, e `legend="none"` a esconde sempre. O padrão é `visible`. Em
   * `onHover`, com o ponteiro ou o foco no gráfico, e sempre à vista no toque; sem ela, a altura da figura é a mesma.
   */
  showLegend?: MarkVisibility;
  /** Botao "Ver como tabela". Sem a prop, vale o do `ChartsProvider`, ligado por padrao. */
  showTableToggle?: boolean;
  showTooltip?: boolean;
  /** Botões do zoom no cabeçalho. `false` os tira; o gesto, o teclado e `visibleRange` continuam. */
  showZoomControls?: boolean;
  /** Alternativa a `segments`: cada mudanca de estado vale ate a seguinte. */
  states?: readonly ChartTimelineState[];
  /** Fim do ultimo estado de cada linha, como o instante atual. Sem ele, o fim do eixo. */
  statesEnd?: ChartTimelineTime;
  /** Escreve na legenda o intervalo de valores depois do nome de cada faixa. Ligado por padrão. */
  thresholdRanges?: boolean;
  /** Faixas de valor das `readings`, em ordem crescente: o valor igual ao limite conta na faixa de cima. As séries delas entram sozinhas na legenda. */
  thresholds?: readonly ChartGaugeSegment[];
  timeScale?: ChartTimelineScale;
  title: string;
  /** Desenha só as linhas visíveis. Exige `height`. A busca da página deixa de achar o texto das linhas fora da vista. */
  virtualized?: boolean;
  /** Período à vista (controlado); `null` é a vista inteira. O `domain` continua sendo o limite. */
  visibleRange?: ChartTimelineVisibleRange | null;
  xAxis?: AxisVisibility;
  /** Zoom no tempo pelo usuário: arrasto, Ctrl ou ⌘ com a rolagem, dois dedos, botões e teclado. */
  zoomable?: boolean;
}

const DENSITY: Record<ChartTimelineDensity, { bar: number; row: number }> = {
  sm: { bar: 14, row: 26 },
  md: { bar: 20, row: 36 },
};

const ROW_WITH_SUMMARY_BELOW = 40;
/** Abaixo dessa altura de linha, titulo e subtitulo do resumo dividem a mesma linha. */
const STACKED_SUMMARY_ROW = 32;
const LANE_GAP = 3;
const GROUP_HEIGHT = 28;
const AXIS_HEIGHT = 24;
const TOP_ROOM = 6;
const LABELED_TOP_ROOM = 20;
const BOTTOM_ROOM = 6;
const TRACK_PADDING = 4;
const PLOT_START = 10;
const PLOT_END = 14;
const LABEL_PADDING = 10;
const MIN_LABELED_BAR = 22;
const MIN_CLIP_MARK_BAR = 12;

const NO_GROUPS: readonly ChartTimelineGroup[] = [];
const NO_LINES: readonly ChartTimelineReferenceLine[] = [];
const NO_SERIES: readonly ChartTimelineSeries[] = [];
const NO_DEPENDENCIES: readonly ResolvedDependency[] = [];

const NO_ROW_MARKS = { items: [], milestones: [], segments: [] } as const;

function clipNote({ clippedEnd, clippedStart }: SegmentShape) {
  if (clippedStart && clippedEnd) {
    return 'começa antes e continua depois do eixo';
  }

  if (clippedStart) {
    return 'começa antes do eixo';
  }

  return clippedEnd ? 'continua depois do eixo' : undefined;
}

/** Seta para fora na ponta cortada. */
function clipMarkPath({ height, width, x, y }: SegmentShape, side: 'start' | 'end') {
  const tip = side === 'end' ? x + width - 3 : x + 3;
  const back = side === 'end' ? tip - 4 : tip + 4;

  return `M${back},${y + 3}L${tip},${y + height / 2}L${back},${y + height - 3}`;
}

/** Rotulo dentro da barra: `auto` so quando cabe inteiro; `visible` corta com reticencias o que nao cabe. */
function fitLabel(text: string, width: number, font: LabelFont, mode: ChartTimelineSegmentLabels) {
  if (mode === 'hidden') {
    return undefined;
  }

  if (measureLabel(text, font) + LABEL_PADDING <= width) {
    return text;
  }

  if (mode === 'auto' || width < MIN_LABELED_BAR) {
    return undefined;
  }

  return truncateToWidth(text, font, width - LABEL_PADDING) || undefined;
}

function hatch(color: string) {
  return `repeating-linear-gradient(45deg, ${color} 0 1.5px, var(--pl-color-surface-muted) 1.5px 4px)`;
}

function byRow<T>(entries: readonly T[], rowOf: (entry: T) => string): ReadonlyMap<string, readonly T[]> {
  return groupBy(entries, rowOf);
}

/**
 * Barras de intervalo em linhas sobre um eixo de tempo continuo: quem fez o que, de quando ate quando. O desenho e
 * imagem nomeada pelo titulo; com `onMarkClick`, um grupo cujos intervalos sao botoes de tabulacao movel. A leitura
 * medida a medida esta na visao em tabela.
 */
export function ChartTimeline({
  accent,
  axisPosition = 'top',
  bands,
  collapsedGroups,
  collapsibleGroups = true,
  compactSummary = 'below',
  defaultCollapsedGroups,
  defaultHidden,
  defaultVisibleRange,
  density = 'md',
  dependencies,
  domain,
  emptyMessage = 'Sem dados no período',
  emptyRowLabel = 'Sem registro',
  formatReading,
  formatTick,
  formatTime,
  formatTooltipValue,
  formatValue = formatDuration,
  groups = NO_GROUPS,
  height,
  hidden,
  highlightDependencies = 'chain',
  highlightOnHover = false,
  legend = 'top',
  legendAlign = 'left',
  markers,
  mergeConsecutive = true,
  milestones,
  minPlotWidth: minPlotWidthProp,
  minVisibleRange,
  onCollapsedGroupsChange,
  onDependencyClick,
  onDependencyHover,
  onHiddenChange,
  onMarkClick,
  onMilestoneClick,
  onVisibleRangeChange,
  overlap = 'stack',
  overscan = 4,
  palette,
  readings,
  referenceLines = NO_LINES,
  rowBands,
  rowGap = 4,
  rowLabelWidth = 'auto',
  rowSummary,
  rows,
  segmentLabel = 'duration',
  segmentLabelAlign = 'center',
  segments,
  series: givenSeries,
  showDependencies = 'visible',
  showGrid = true,
  showMilestoneLabels = 'visible',
  showProgress = true,
  showSegmentLabels = 'auto',
  showLegend = 'visible',
  showTableToggle: showTableToggleProp,
  showTooltip = true,
  showZoomControls = true,
  states,
  statesEnd,
  thresholdRanges = true,
  thresholds,
  timeScale = 'calendar',
  title,
  virtualized = false,
  visibleRange,
  xAxis = 'visible',
  zoomable = false,
  ...root
}: ChartTimelineProps) {
  const minPlotWidth = minPlotWidthProp ?? (zoomable ? 200 : 360);
  const showTableToggle = useShowTableToggle(showTableToggleProp);
  const titleId = useId();
  const hintId = useId();
  const patternPrefix = useId().replace(/[^\w-]/g, '');
  const outer = useChartMetrics();
  const plot = useChartMetrics();
  const touch = useTouchPin();
  const seriesToggle = useSeriesToggle({
    defaultHidden,
    hidden,
    onHiddenChange,
  });
  // Recolher grupo e o mesmo controle da legenda: estado proprio ou do produto, pela chave.
  const groupToggle = useSeriesToggle({
    defaultHidden: defaultCollapsedGroups,
    hidden: collapsedGroups,
    onHiddenChange: onCollapsedGroupsChange,
  });
  const [target, setTarget] = useState<TimelineTarget | null>(null);
  const [focused, setFocused] = useState<{ id: string; rowKey: string } | null>(null);
  const [tabStopId, setTabStopId] = useState<string | null>(null);
  const [tableView, setTableView] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const markNodes = useRef(new Map<string, SVGGElement>());
  const focusedNode = useRef<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const figureNode = useRef<HTMLElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const svgNode = useRef<SVGSVGElement>(null);
  const axisNode = useRef<SVGSVGElement>(null);
  const labelsNode = useRef<HTMLDivElement>(null);
  const summaryNode = useRef<HTMLDivElement>(null);
  const syncedLabelsTop = useRef(0);
  const scrollNode = useRef<HTMLDivElement>(null);
  const hoveredArrow = useRef<number | null>(null);
  // O contêiner que volta (da tabela, do estado vazio) nasce no topo, e a janela de linhas tem de acompanhar.
  const restartScroll = useCallback((node: HTMLDivElement | null) => setScrollTop(node?.scrollTop ?? 0), []);
  const scrollRef = useMergedRefs(plot.ref, scrollNode, restartScroll);
  const [horizontalBarHeight, setHorizontalBarHeight] = useState(0);

  const rangeNames = useMemo(
    () =>
      readings && thresholds ? thresholdNames(thresholds, { format: formatReading, ranges: thresholdRanges }) : null,
    [formatReading, readings, thresholdRanges, thresholds],
  );
  const series = useMemo(() => {
    if (!rangeNames || !thresholds) {
      return givenSeries ?? NO_SERIES;
    }

    const fromBands = thresholdSeries(thresholds, { format: formatReading, ranges: thresholdRanges });
    const known = new Set(fromBands.map((entry) => entry.label));

    return [...fromBands, ...(givenSeries ?? []).filter((entry) => !known.has(entry.label))];
  }, [formatReading, givenSeries, rangeNames, thresholdRanges, thresholds]);
  const colors = useMemo(() => resolveSeriesColors(series, { accent, palette }), [accent, palette, series]);
  const colorByLabel = useMemo(() => {
    const byLabel = new Map<string, string>();
    series.forEach((entry, index) => {
      // Rotulo repetido e a mesma serie, como na legenda dos demais graficos: vale a primeira cor.
      if (!byLabel.has(entry.label)) {
        byLabel.set(entry.label, colors[index]);
      }
    });
    return byLabel;
  }, [colors, series]);
  const colorOf = (label: string) => colorByLabel.get(label);

  const data = useMemo(() => {
    const position = (time: ChartTimelineTime) => toPosition(time, timeScale);
    const allRowBands = (rowBands ?? []).flatMap((band): TimelineRowBand[] => {
      const range = toRange(band.start, band.end, timeScale);
      return range ? [{ ...range, row: band.row, series: band.series }] : [];
    });
    const allMarkers = (markers ?? []).flatMap((marker): TimelineMarker[] => {
      const markerPosition = position(marker.time);
      return Number.isFinite(markerPosition) ? [{ ...marker, position: markerPosition }] : [];
    });
    const allMilestones = (milestones ?? []).flatMap((source, id): TimelineMilestonePoint[] => {
      const milestonePosition = position(source.time);
      return Number.isFinite(milestonePosition) ? [{ id, position: milestonePosition, source }] : [];
    });
    const given = rangeNames || states ? [] : toTimelineSegments(segments ?? [], timeScale);
    const changes = rangeNames ? readings : states;
    const instants = changes
      ? [...changes.map((change) => position(change.time)), ...(statesEnd === undefined ? [] : [position(statesEnd)])]
      : given.flatMap((segment) => [segment.start, segment.end]);
    const fixed = domain?.map(position);
    const range: [number, number] =
      fixed && fixed[0] < fixed[1]
        ? [fixed[0], fixed[1]]
        : autoDomain(
            [
              ...instants,
              ...allRowBands.flatMap((band) => [band.start, band.end]),
              ...allMarkers.map((marker) => marker.position),
              ...allMilestones.map((milestone) => milestone.position),
            ],
            timeScale,
          );
    const converted =
      rangeNames && readings && thresholds
        ? readingsToSegments(readings, statesEnd ?? range[1], thresholds, {
            format: formatReading,
            merge: mergeConsecutive,
            names: rangeNames,
            scale: timeScale,
          })
        : states
          ? statesToSegments(states, statesEnd ?? range[1], mergeConsecutive, timeScale)
          : undefined;
    const allSegments = converted ? toTimelineSegments(converted, timeScale) : given;
    const rowsWithSegments = new Set(allSegments.map((segment) => segment.row));
    const rowsWithData = new Set([
      ...rowsWithSegments,
      ...allRowBands.map((band) => band.row),
      ...allMarkers.map((marker) => marker.row),
      ...allMilestones.map((milestone) => milestone.source.row),
    ]);

    return { allMarkers, allMilestones, allRowBands, allSegments, range, rowsWithData, rowsWithSegments };
  }, [
    domain,
    formatReading,
    markers,
    mergeConsecutive,
    milestones,
    rangeNames,
    readings,
    rowBands,
    segments,
    states,
    statesEnd,
    thresholds,
    timeScale,
  ]);
  const { rowsWithData, rowsWithSegments } = data;
  const empty = rows.length === 0 || rowsWithData.size === 0;

  const { isHidden } = seriesToggle;
  const visible = useMemo(() => {
    const isVisible = (label: string) => colorByLabel.has(label) && !isHidden(label);
    const visibleSegments = data.allSegments.filter((segment) => isVisible(segment.series));
    const segmentsByRow = new Map(
      [...byRow(visibleSegments, (segment) => segment.row)].map(([row, list]) => [
        row,
        [...list].sort((a, b) => a.start - b.start || a.end - b.end),
      ]),
    );

    return {
      bands: (bands ?? []).flatMap((band) => {
        const range = toRange(band.start, band.end, timeScale);
        return range && isVisible(band.series) ? [{ ...band, ...range }] : [];
      }),
      bandsByRow: byRow(
        data.allRowBands.filter((band) => isVisible(band.series)),
        (band) => band.row,
      ),
      isVisible,
      markersByRow: byRow(
        data.allMarkers.filter((marker) => isVisible(marker.series)),
        (marker) => marker.row,
      ),
      milestonesByRow: byRow(
        data.allMilestones.filter((milestone) => isVisible(milestone.source.series)),
        (milestone) => milestone.source.row,
      ),
      segments: visibleSegments,
      segmentsByRow,
    };
  }, [bands, colorByLabel, data, isHidden, timeScale]);
  const { bandsByRow, markersByRow, milestonesByRow, segmentsByRow } = visible;

  const orderedRows = useMemo(() => rowsInDisplayOrder(rows, groups), [groups, rows]);
  const summaries = useMemo(
    () =>
      new Map(
        rowSummary
          ? orderedRows.map((row) => [
              row.key,
              rowSummary(
                row,
                (segmentsByRow.get(row.key) ?? []).map((segment) => segment.source),
              ),
            ])
          : [],
      ),
    [orderedRows, rowSummary, segmentsByRow],
  );

  // As colunas ao lado do desenho saem pela medida do texto delas, na ordem: o resumo vai para baixo do rotulo, depois o rotulo encurta.
  const labelWidths = useMemo(() => {
    const labels = measureLabels(
      rows.map((row) => row.label),
      outer.font,
    );
    const descriptionWidths = measureLabels(
      rows.map((row) => row.description ?? ''),
      outer.font,
    );

    return new Map(
      rows.map((row, index) => [
        row.key,
        { description: row.description ? descriptionWidths[index] : 0, label: labels[index] },
      ]),
    );
  }, [outer.font, rows]);
  const labelsRoom = useMemo(
    () =>
      [...labelWidths.values()].reduce((wide, { description, label }) => Math.max(wide, label, description), 0) +
      LABEL_PADDING * 2,
    [labelWidths],
  );
  const summaryWidths = useMemo(() => {
    const found = [...summaries.values()].filter((summary): summary is ChartTimelineSummary => summary !== undefined);

    return {
      found,
      subtitles: measureLabels(
        found.map((summary) => summary.subtitle ?? ''),
        outer.font,
      ),
      titles: measureLabels(
        found.map((summary) => summary.title),
        outer.font,
      ),
    };
  }, [outer.font, summaries]);
  const summaryRoom = useMemo(
    () =>
      [...summaryWidths.titles, ...summaryWidths.subtitles].reduce((wide, width) => Math.max(wide, width), 0) +
      LABEL_PADDING * 2,
    [summaryWidths],
  );
  const measured = outer.width > 0;
  const compact = measured && outer.width < minPlotWidth + labelsRoom;
  const summaryBeside = !measured || outer.width >= minPlotWidth + labelsRoom + summaryRoom;
  const summaryMode = !rowSummary ? 'none' : summaryBeside ? 'right' : compactSummary;
  const size = DENSITY[density];
  const rowHeight = summaryMode === 'below' ? Math.max(size.row, ROW_WITH_SUMMARY_BELOW) : size.row;
  const laneStep = size.bar + LANE_GAP;
  const isCollapsed = groupToggle.isHidden;
  const { height: rowsHeight, items } = useMemo(
    () =>
      layoutTimeline({
        groupHeight: GROUP_HEIGHT,
        groups,
        isCollapsed: collapsibleGroups ? isCollapsed : () => false,
        laneStep,
        overlap,
        rowGap,
        rowHeight,
        rows,
        segments: visible.segments,
      }),
    [collapsibleGroups, groups, isCollapsed, laneStep, overlap, rowGap, rowHeight, rows, visible.segments],
  );
  const places = useMemo(() => {
    const rowIndex = new Map<string, number>();
    const collapsedIndex = new Map<string, number>();
    const ordinal = new Map<number, number>();

    items.forEach((item, index) => {
      if (item.kind === 'row') {
        rowIndex.set(item.row.key, index);
        ordinal.set(index, ordinal.size + 1);
      } else if (item.collapsed) {
        item.rows.forEach((row) => collapsedIndex.set(row.key, index));
      }
    });

    return { collapsedIndex, ordinal, rowIndex };
  }, [items]);

  const axisHeight = xAxis === 'hidden' ? 0 : AXIS_HEIGHT;
  const axisOnTop = axisPosition === 'top';
  const plotTop = axisOnTop ? axisHeight : 0;
  const labeledTop = referenceLines.length > 0 || visible.bands.some((band) => band.label);
  const rowsTop = plotTop + (labeledTop ? LABELED_TOP_ROOM : TOP_ROOM);
  const rowsBottom = rowsTop + rowsHeight;
  const svgHeight = rowsBottom + BOTTOM_ROOM + (axisOnTop ? 0 : axisHeight);
  const sized = height !== undefined;
  const fillHeight = height === 'fill';
  // Com altura, o eixo sai do desenho das linhas e fica fixo enquanto elas rolam na vertical.
  const fixedAxis = sized && xAxis !== 'hidden';
  const rowsViewTop = fixedAxis && axisOnTop ? axisHeight : 0;
  const rowsViewHeight = fixedAxis ? svgHeight - axisHeight : svgHeight;
  const axisViewTop = axisOnTop ? 0 : rowsBottom + BOTTOM_ROOM;
  const svgWidth = Math.max(plot.width, minPlotWidth);

  const {
    change: changeView,
    limits,
    view,
  } = useVisibleRange({
    defaultVisibleRange,
    domain: data.range,
    minVisibleRange,
    onVisibleRangeChange,
    scale: timeScale,
    visibleRange,
  });
  const [rangeStart, rangeEnd] = view ? [view.start, view.end] : data.range;
  const x = useMemo(
    () =>
      linearScale({
        domain: { max: rangeEnd, min: rangeStart },
        nice: false,
        range: [PLOT_START, svgWidth - PLOT_END],
      }),
    [rangeEnd, rangeStart, svgWidth],
  );
  const xStart = x(rangeStart);
  const xEnd = x(rangeEnd);
  const ticks = timeTicks([rangeStart, rangeEnd], timeScale, xEnd - xStart, formatTick, view !== null);
  const font = outer.font;
  const radius = outer.radius;

  const virtual = virtualized && sized;
  const stickyTop = fixedAxis && axisOnTop ? axisHeight : 0;
  const viewHeight = plot.height || (typeof height === 'number' ? height : 0);
  const viewportAt = (top: number) => ({
    scrollTop: top + stickyTop - rowsTop,
    viewHeight: Math.max(viewHeight - (fixedAxis ? axisHeight : 0), 0),
  });
  const shown = virtual ? rowWindow(items, { overscan, ...viewportAt(scrollTop) }) : null;
  const focusedIndex = focused ? places.rowIndex.get(focused.rowKey) : undefined;
  const windowStart = shown?.start;
  const windowEnd = shown?.end;
  const keptIndex =
    focusedIndex !== undefined && shown && (focusedIndex < shown.start || focusedIndex >= shown.end)
      ? focusedIndex
      : undefined;
  const mounted = useMemo(() => {
    if (windowStart === undefined || windowEnd === undefined) {
      return undefined;
    }

    const indices = Array.from({ length: windowEnd - windowStart }, (_, offset) => windowStart + offset);

    return keptIndex === undefined ? indices : [...indices, keptIndex].sort((a, b) => a - b);
  }, [keptIndex, windowEnd, windowStart]);
  // O cabeçalho do grupo é botão: fora da vista ele continua montado, ou o Tab não o alcançaria.
  const mountedLabels = useMemo(() => {
    if (!mounted || !collapsibleGroups) {
      return mounted;
    }

    const headers = items.flatMap((item, index) => (item.kind === 'group' ? [index] : []));

    return [...new Set([...mounted, ...headers])].sort((a, b) => a - b);
  }, [collapsibleGroups, items, mounted]);
  const mountedItems = useMemo(() => (mounted ? mounted.map((index) => items[index]) : items), [items, mounted]);

  const frame = useMemo<TimelineFrame>(
    () => ({
      bar: size.bar,
      laneStep,
      range: [rangeStart, rangeEnd],
      rowHeight,
      rowsTop,
      x,
      xEnd,
      xStart,
    }),
    [laneStep, rangeEnd, rangeStart, rowHeight, rowsTop, size.bar, x, xEnd, xStart],
  );
  const marksOf = useMemo(
    () => (item: TimelineRowItem) => {
      const segmentShapes = item.segments.flatMap(
        (segment) => segmentShape(segment, item.row, frame.rowsTop + item.y, frame) ?? [],
      );
      const milestoneMarks = milestoneShapes(milestonesByRow.get(item.row.key) ?? [], item, frame);

      return {
        items: markItems(segmentShapes, milestoneMarks),
        milestones: milestoneMarks,
        segments: segmentShapes,
      };
    },
    [frame, milestonesByRow],
  );
  const drawing = useMemo(
    () => new Map(mountedItems.flatMap((item) => (item.kind === 'row' ? [[item.row.key, marksOf(item)]] : []))),
    [marksOf, mountedItems],
  );
  const rowMarks = (rowKey: string) => drawing.get(rowKey) ?? NO_ROW_MARKS;
  const segmentShapes = [...drawing.values()].flatMap((marks) => marks.segments);
  const milestoneMarks = [...drawing.values()].flatMap((marks) => marks.milestones);

  const { owners, resolved } = useMemo(() => {
    if (!dependencies?.length) {
      return { owners: new Map<string, DependencyOwner>(), resolved: NO_DEPENDENCIES };
    }

    const { nodes, owners: found } = dependencyNodes(data.allSegments, data.allMilestones, rows);

    return { owners: found, resolved: resolveDependencies(dependencies, nodes) };
  }, [data, dependencies, rows]);
  const descriptions = useMemo(() => {
    const parts = new Map<string, [string[], string[]]>();
    const of = (key: string) => {
      const found = parts.get(key) ?? [[], []];
      parts.set(key, found);
      return found;
    };

    for (const { delay, from, to, type } of resolved) {
      const violation = delay > 0 ? `, violada em ${describeDelay(delay, timeScale)}` : '';

      of(to.key)[0].push(`depende de ${from.label}, ${dependencyTypeName(type)}${violation}`);
      of(from.key)[1].push(`libera ${to.label}, ${dependencyTypeName(type)}${violation}`);
    }

    return new Map([...parts].map(([key, [before, after]]) => [key, [...before, ...after].join('; ')]));
  }, [resolved, timeScale]);

  const routed = useTimelineRoutes({
    dependencies: showDependencies === 'hidden' ? NO_DEPENDENCIES : resolved,
    drawing,
    font,
    items,
    laneStep,
    mountedItems,
    owners,
    places,
    rowGap,
    rowHeight,
    rowsTop,
    scale: timeScale,
    showNames: showMilestoneLabels === 'visible',
    size,
    svgWidth,
    visible: visible.isVisible,
    windowEnd,
    windowStart,
    x,
    xEnd,
    xStart,
  });

  const clickSegment = onMarkClick
    ? (segment: ChartTimelineSegment, row: ChartTimelineRow) => onMarkClick({ row, segment })
    : undefined;
  const pinnable = highlightDependencies !== 'none' && resolved.length > 0;

  const nodeKeyOf = (key: string | undefined, itemId: string) =>
    key !== undefined && owners.get(key)?.itemId === itemId ? key : undefined;
  const nodeTarget = (key: string | undefined): DependencyTarget | undefined =>
    key === undefined ? undefined : { key, kind: 'node' };
  const keyOfItem = (item: TimelineMarkItem) =>
    nodeKeyOf(item.kind === 'segment' ? item.shape.segment.source.key : item.shape.point.source.key, item.id);
  const linked = (key: string | undefined) => pinnable && key !== undefined && descriptions.has(key);
  const interactiveItem = (item: TimelineMarkItem) =>
    (item.kind === 'segment' ? onMarkClick : onMilestoneClick) !== undefined || linked(keyOfItem(item));
  const interactiveKinds = useMemo(() => {
    const drawn = (row: string, seriesLabel: string) => places.rowIndex.has(row) && visible.isVisible(seriesLabel);
    const linkedNodes = (pinnable ? resolved : [])
      .flatMap(({ from, to }) => [from, to])
      .filter(({ end, key, milestone, row, start }) => {
        const inRange = milestone ? start >= rangeStart && end <= rangeEnd : end > rangeStart && start < rangeEnd;
        return inRange && drawn(row, owners.get(key)?.series ?? '');
      });

    return {
      milestones: onMilestoneClick
        ? data.allMilestones.some(({ source }) => drawn(source.row, source.series))
        : linkedNodes.some((node) => node.milestone),
      segments: onMarkClick !== undefined || linkedNodes.some((node) => !node.milestone),
    };
  }, [data, onMarkClick, onMilestoneClick, owners, pinnable, places, rangeEnd, rangeStart, resolved, visible]);
  const interactive = interactiveKinds.segments || interactiveKinds.milestones;

  const focusedItem = focused ? rowMarks(focused.rowKey).items.find((item) => item.id === focused.id) : undefined;
  const hovered: DependencyTarget | undefined =
    target?.kind === 'segment'
      ? nodeTarget(nodeKeyOf(target.segment.source.key, segmentItemId(target.segment.id)))
      : target?.kind === 'milestone'
        ? nodeTarget(nodeKeyOf(target.milestone.source.key, milestoneItemId(target.milestone.id)))
        : target?.kind === 'dependency'
          ? { id: target.dependency.id, kind: 'dependency' }
          : undefined;
  const route = useDependencyFocus({
    available: (key) => {
      const owner = owners.get(key);
      return owner !== undefined && visible.isVisible(owner.series);
    },
    dependencies: resolved,
    figureRef: figureNode,
    focused: focusedItem && nodeTarget(keyOfItem(focusedItem)),
    focusedId: focused?.id,
    highlight: highlightDependencies,
    hovered,
  });
  const emphasizedSeries = !highlightOnHover
    ? undefined
    : target?.kind === 'segment'
      ? target.segment.series
      : target?.kind === 'milestone'
        ? target.milestone.source.series
        : route.focusReleased
          ? undefined
          : focusedItem?.kind === 'segment'
            ? focusedItem.shape.segment.series
            : focusedItem?.shape.point.source.series;
  const dimmed = (key: string | undefined, seriesLabel: string) =>
    route.active
      ? key === undefined || !route.path.nodes.has(key)
      : emphasizedSeries !== undefined && emphasizedSeries !== seriesLabel;

  const highlightedNames =
    showMilestoneLabels === 'auto'
      ? milestoneNames(
          milestoneMarks.filter(({ point }) => {
            const key = nodeKeyOf(point.source.key, milestoneItemId(point.id));

            return (
              (key !== undefined && route.active && route.path.nodes.has(key)) ||
              focused?.id === milestoneItemId(point.id) ||
              (target?.kind === 'milestone' && target.milestone.id === point.id)
            );
          }),
          segmentShapes,
          font,
          svgWidth,
          { flags: routed.flags, linked: showDependencies !== 'hidden' && resolved.length > 0 },
        )
      : undefined;
  const names = highlightedNames ?? routed.names;

  const navigableIn = (index: number) => {
    const item = items[index];

    return item?.kind === 'row' ? (drawing.get(item.row.key) ?? marksOf(item)).items.filter(interactiveItem) : [];
  };
  const mountedNavigable = interactive
    ? mountedItems.flatMap((item) => (item.kind === 'row' ? rowMarks(item.row.key).items.filter(interactiveItem) : []))
    : [];
  const firstInView = () => {
    if (!virtual) {
      return mountedNavigable[0];
    }

    const inView = rowWindow(items, { overscan: 0, ...viewportAt(scrollTop) });

    return (
      mountedNavigable.find((item) => {
        const index = places.rowIndex.get(item.row.key) ?? 0;
        return index >= inView.start && index < inView.end;
      }) ?? mountedNavigable[0]
    );
  };
  const tabStop = mountedNavigable.some((item) => item.id === tabStopId) ? tabStopId : firstInView()?.id;

  // A seta que some sob o ponteiro não dispara a saída dele.
  useEffect(() => {
    const id = hoveredArrow.current;
    const shown =
      !tableView &&
      routed.routes.some((entry) => entry.id === id) &&
      (showDependencies === 'visible' || (id !== null && route.path.dependencies.has(id)));

    if (id !== null && !shown) {
      hoveredArrow.current = null;
      setTarget((current) => (current?.kind === 'dependency' ? null : current));
      onDependencyHover?.(null);
    }
  }, [onDependencyHover, route.path, routed.routes, showDependencies, tableView]);

  function reveal(index: number) {
    const node = scrollNode.current;

    if (!sized || !node || viewHeight <= 0) {
      return;
    }

    const current = viewportAt(node.scrollTop);
    const next = scrollToItem(items[index], current);

    if (next !== current.scrollTop) {
      node.scrollTop = Math.max(next - stickyTop + rowsTop, 0);
      setScrollTop(node.scrollTop);
    }
  }

  function focusItem(item: TimelineMarkItem | undefined) {
    if (!item) {
      return;
    }

    setTabStopId(item.id);

    const index = places.rowIndex.get(item.row.key);

    if (index !== undefined) {
      reveal(index);
    }

    const node = markNodes.current.get(item.id);

    if (node) {
      node.focus();
    } else {
      pendingFocus.current = item.id;
      setFocused({ id: item.id, rowKey: item.row.key });
    }
  }

  useLayoutEffect(() => {
    const pending = pendingFocus.current;

    if (pending) {
      const node = markNodes.current.get(pending);

      if (node) {
        pendingFocus.current = null;
        node.focus();
      }

      return;
    }

    const held = focusedNode.current;

    if (held && !markNodes.current.has(held)) {
      focusedNode.current = null;
      setFocused(null);
      areaRef.current?.focus();
    }
  }, [drawing, focused, tableView]);

  const duration = (range: TimelineRange) => durationMs(range.start, range.end, timeScale);
  const formatInstant = (position: number) => {
    const time = clockPosition(position, timeScale);
    return formatTime ? formatTime(toDate(time, timeScale)) : formatPosition(time, timeScale);
  };
  const periodText = (start: number, end: number) =>
    formatTime ? `${formatInstant(start)} a ${formatInstant(end)}` : formatPeriod(start, end, timeScale);

  const scrollsAside = svgWidth > plot.width + 1;
  const scrollsDown = sized && svgHeight > plot.height + 1;
  const scrolls = scrollsAside || scrollsDown;
  // Com só parte dos itens como botão, as linhas fora da janela dependem da rolagem pelo teclado.
  const scrollRegion = scrolls && (!interactive || (virtual && onMarkClick === undefined));

  const zoom = useRangeZoom({
    anchor: () =>
      focusedItem?.kind === 'segment'
        ? (focusedItem.shape.segment.start + focusedItem.shape.segment.end) / 2
        : focusedItem?.position,
    areaRef,
    enabled: zoomable,
    isAxis: (_clientX, clientY) => {
      if (xAxis === 'hidden') {
        return false;
      }

      if (fixedAxis) {
        const box = axisNode.current?.getBoundingClientRect();
        return box !== undefined && clientY >= box.top && clientY <= box.bottom;
      }

      const offset = clientY - (svgNode.current?.getBoundingClientRect().top ?? 0);

      return axisOnTop ? offset >= 0 && offset <= axisHeight : offset >= rowsBottom + BOTTOM_ROOM;
    },
    limits,
    onChange: changeView,
    plot: { end: xEnd, start: xStart },
    range: view,
    scrollsAside,
  });
  const announcement = useViewAnnouncement(
    view ? `Mostrando de ${periodText(view.start, view.end)}` : 'Vista inteira',
    zoom.dragging,
  );

  const unsized = virtualized && !sized;

  useEffect(() => {
    if (unsized && isDevelopment()) {
      console.warn(
        `ChartTimeline "${title}": \`virtualized\` exige \`height\`; sem ela, todas as linhas são desenhadas.`,
      );
    }
  }, [title, unsized]);

  function handleKeyDown(event: KeyboardEvent<SVGGElement>, item: TimelineMarkItem, activate: () => void) {
    if (blockRepeatedPress(event) || zoom.onKeyDown(event)) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
      return;
    }

    const index = places.rowIndex.get(item.row.key) ?? 0;
    const inRow = navigableIn(index);
    const at = inRow.findIndex((candidate) => candidate.id === item.id);
    const nearestIn = (list: readonly TimelineMarkItem[] | undefined) =>
      list && least(list, (candidate) => Math.abs(candidate.position - item.position));
    const rowFrom = (from: number, step: number) => {
      for (let next = from; next >= 0 && next < items.length; next += step) {
        const list = navigableIn(next);

        if (list.length > 0) {
          return list;
        }
      }

      return undefined;
    };
    const screenAway = (step: number) => {
      const screen = viewportAt(0).viewHeight;
      let reached: readonly TimelineMarkItem[] | undefined;

      for (let next = index + step; next >= 0 && next < items.length; next += step) {
        const list = navigableIn(next);

        if (list.length > 0) {
          reached = list;

          if (Math.abs(items[next].y - items[index].y) >= screen - rowHeight) {
            break;
          }
        }
      }

      return nearestIn(reached);
    };
    const whole = virtual && (event.ctrlKey || event.metaKey);
    const destinations: Record<string, () => TimelineMarkItem | undefined> = {
      ArrowDown: () => nearestIn(rowFrom(index + 1, 1)),
      ArrowLeft: () => inRow[at - 1],
      ArrowRight: () => inRow[at + 1],
      ArrowUp: () => nearestIn(rowFrom(index - 1, -1)),
      End: () => (whole ? rowFrom(items.length - 1, -1)?.at(-1) : inRow.at(-1)),
      Home: () => (whole ? rowFrom(0, 1)?.[0] : inRow[0]),
      ...(virtual && { PageDown: () => screenAway(1), PageUp: () => screenAway(-1) }),
    };

    if (event.key in destinations) {
      const destination = destinations[event.key]();
      const acrossRows = whole || /^(ArrowUp|ArrowDown|Page)/.test(event.key);

      // Sem outro botão adiante, a tecla rola as linhas que não são botões.
      if (virtual && acrossRows && (!destination || destination.id === item.id)) {
        return;
      }

      event.preventDefault();
      focusItem(destination);
    }
  }

  const positionText = (rowKey: string) => {
    const index = places.rowIndex.get(rowKey);

    return virtual && index !== undefined
      ? `linha ${formatNumber(places.ordinal.get(index) ?? 0)} de ${formatNumber(places.ordinal.size)}`
      : undefined;
  };

  const describe = (shape: SegmentShape, key: string | undefined) => {
    const { row, segment } = shape;

    return [
      row.label,
      segment.series,
      segment.label !== segment.series ? segment.label : undefined,
      `${formatInstant(segment.start)} a ${formatInstant(segment.end)}`,
      formatValue(duration(segment)),
      showProgress && segment.progress !== undefined ? `${formatPercent(segment.progress)} concluído` : undefined,
      clipNote(shape),
      key === undefined ? undefined : descriptions.get(key),
      positionText(row.key),
    ]
      .filter(Boolean)
      .join(', ');
  };

  const pressedOf = (key: string | undefined) =>
    linked(key) ? route.pinned?.kind === 'node' && route.pinned.key === key : undefined;

  const markRef = (itemId: string) => (node: SVGGElement | null) => {
    if (node) {
      markNodes.current.set(itemId, node);
    } else {
      markNodes.current.delete(itemId);
    }
  };
  const focusMark = (itemId: string, rowKey: string) => () => {
    focusedNode.current = itemId;
    setFocused({ id: itemId, rowKey });
    setTabStopId(itemId);
  };
  const blurMark = () => {
    focusedNode.current = null;
    setFocused(null);
  };

  function renderSegment(shape: SegmentShape) {
    const { segment } = shape;
    const id = segment.id;
    const itemId = segmentItemId(id);
    const key = nodeKeyOf(segment.source.key, itemId);
    const color = colorOf(segment.series) ?? 'currentColor';
    const onColor = textColorOn(color);
    const progress = showProgress ? segment.progress : undefined;
    const text = fitLabel(
      segmentLabel === 'label' ? (segment.label ?? segment.series) : formatValue(duration(segment)),
      shape.width,
      font,
      showSegmentLabels,
    );
    const anchor = { center: 'middle', end: 'end', start: 'start' } as const;
    const textX =
      segmentLabelAlign === 'start'
        ? shape.x + 5
        : segmentLabelAlign === 'end'
          ? shape.x + shape.width - 5
          : shape.x + shape.width / 2;
    const overFill = progress === undefined || (textX - shape.x) / shape.width <= progress;
    const activate = () => {
      route.toggle(nodeTarget(key));
      clickSegment?.(segment.source, shape.row);
    };
    const item: TimelineMarkItem = {
      id: itemId,
      kind: 'segment',
      position: segment.start,
      row: shape.row,
      shape,
    };

    const clickable = interactiveItem(item);

    return (
      <g
        aria-label={describe(shape, key)}
        aria-pressed={pressedOf(key)}
        data-mark={clickable ? id : undefined}
        className={`${styles.segment} ${clickable ? styles.clickable : ''} ${
          dimmed(key, segment.series) ? styles.dimmed : ''
        }`}
        key={id}
        onBlur={clickable ? blurMark : undefined}
        onClick={
          clickable
            ? () => {
                setTabStopId(itemId);
                activate();
              }
            : undefined
        }
        onFocus={clickable ? focusMark(itemId, shape.row.key) : undefined}
        onKeyDown={clickable ? (event) => handleKeyDown(event, item, activate) : undefined}
        onMouseEnter={() => setTarget({ clip: clipNote(shape), kind: 'segment', row: shape.row, segment })}
        onMouseLeave={() => setTarget(null)}
        ref={clickable ? markRef(itemId) : undefined}
        role={clickable ? 'button' : 'graphics-symbol'}
        tabIndex={clickable ? (itemId === tabStop ? 0 : -1) : undefined}
      >
        {progress !== undefined && routed.routes.length > 0 && (
          <rect
            className={styles.barBackdrop}
            height={shape.height}
            rx={radius}
            width={shape.width}
            x={shape.x}
            y={shape.y}
          />
        )}
        <path
          className={overlap === 'overlay' ? styles.barOverlay : undefined}
          d={roundedBarPath(
            shape.x,
            shape.y,
            shape.width,
            shape.height,
            cornersOf(shape.clippedStart, shape.clippedEnd, radius),
          )}
          fill={color}
          fillOpacity={progress === undefined ? undefined : 0.3}
        />
        {progress !== undefined && progress > 0 && (
          <path
            d={roundedBarPath(
              shape.x,
              shape.y,
              Math.max(shape.width * progress, 2),
              shape.height,
              cornersOf(shape.clippedStart, shape.clippedEnd, radius, progress >= 1),
            )}
            fill={color}
          />
        )}
        {shape.width >= MIN_CLIP_MARK_BAR &&
          (['start', 'end'] as const)
            .filter((side) => (side === 'start' ? shape.clippedStart : shape.clippedEnd))
            .map((side) => (
              <path className={styles.clipMark} d={clipMarkPath(shape, side)} key={side} stroke={onColor} />
            ))}
        {text !== undefined && (
          <text
            className={styles.segmentLabel}
            dominantBaseline="central"
            fill={overFill ? onColor : 'var(--pl-color-text)'}
            textAnchor={anchor[segmentLabelAlign]}
            x={textX}
            y={shape.y + shape.height / 2}
          >
            {text}
          </text>
        )}
      </g>
    );
  }

  function renderMilestone(shape: MilestoneShape) {
    const { point, row } = shape;
    const { label, series: seriesLabel } = point.source;
    const itemId = milestoneItemId(point.id);
    const key = nodeKeyOf(point.source.key, itemId);
    const activate = () => {
      route.toggle(nodeTarget(key));
      onMilestoneClick?.({ milestone: point.source, row });
    };
    const item: TimelineMarkItem = { id: itemId, kind: 'milestone', position: point.position, row, shape };
    const clickable = interactiveItem(item);

    return (
      <MilestoneMark
        color={colorOf(seriesLabel)}
        description={[
          row.label,
          'marco',
          label,
          formatInstant(point.position),
          key === undefined ? undefined : descriptions.get(key),
          positionText(row.key),
        ]
          .filter(Boolean)
          .join(', ')}
        dimmed={dimmed(key, seriesLabel)}
        interactive={clickable}
        key={point.id}
        label={names.get(point.id)}
        onBlur={clickable ? blurMark : undefined}
        onClick={
          clickable
            ? () => {
                setTabStopId(itemId);
                activate();
              }
            : undefined
        }
        onFocus={clickable ? focusMark(itemId, row.key) : undefined}
        onKeyDown={clickable ? (event) => handleKeyDown(event, item, activate) : undefined}
        onMouseEnter={() => setTarget({ kind: 'milestone', milestone: point, row })}
        onMouseLeave={() => setTarget(null)}
        pressed={pressedOf(key)}
        ref={clickable ? markRef(itemId) : undefined}
        shape={shape}
        tabStop={itemId === tabStop}
      />
    );
  }

  const crossesView = (range: TimelineRange) => !view || (range.end > view.start && range.start < view.end);

  function renderRow(item: TimelineRowItem) {
    const top = rowsTop + item.y;
    const { row } = item;
    const trackY = top + (rowHeight - size.bar) / 2 - TRACK_PADDING;
    const trackHeight = size.bar + (item.laneCount - 1) * laneStep + TRACK_PADDING * 2;
    const ofRow = bandsByRow.get(row.key) ?? [];

    return (
      <g aria-hidden="true" key={row.key}>
        <rect
          className={styles.track}
          height={trackHeight}
          rx={TRACK_PADDING}
          width={xEnd - xStart}
          x={xStart}
          y={trackY}
        />
        {ofRow.map((band, index) => {
          const start = Math.max(x(band.start), xStart);
          const end = Math.min(x(band.end), xEnd);

          return end > start ? (
            <rect
              fill={colorOf(band.series)}
              height={trackHeight}
              key={index}
              rx={TRACK_PADDING}
              width={end - start}
              x={start}
              y={trackY}
            />
          ) : null;
        })}
        {!rowsWithData.has(row.key) && (
          <text className={styles.emptyRowText} dominantBaseline="central" x={xStart + 8} y={top + rowHeight / 2}>
            {emptyRowLabel}
          </text>
        )}
        <rect
          className={styles.hoverArea}
          height={item.height}
          onMouseEnter={() =>
            setTarget({
              empty: !rowsWithSegments.has(row.key) && !milestonesByRow.has(row.key),
              kind: 'row',
              milestones: milestonesByRow
                .get(row.key)
                ?.filter(({ position }) => position >= rangeStart && position <= rangeEnd),
              row,
              rowBands: ofRow.filter(crossesView),
              segments: (segmentsByRow.get(row.key) ?? []).filter(crossesView),
            })
          }
          onMouseLeave={() => setTarget(null)}
          width={svgWidth}
          x={0}
          y={top}
        />
      </g>
    );
  }

  function renderMarker(marker: TimelineMarker, index: number, { height, row, y }: TimelineRowItem) {
    if (marker.position < rangeStart || marker.position > rangeEnd) {
      return null;
    }

    const color = colorOf(marker.series);
    const top = rowsTop + y;
    const cx = x(marker.position);
    const cy = top + rowHeight / 2;
    const shape = marker.shape ?? 'line';

    return (
      <g key={`${row.key}-${index}`}>
        {shape === 'line' && (
          <rect
            className={styles.marker}
            fill={color}
            height={size.bar + 6}
            rx={1}
            width={2}
            x={cx - 1}
            y={cy - size.bar / 2 - 3}
          />
        )}
        {shape === 'dot' && <circle className={styles.marker} cx={cx} cy={cy} fill={color} r={4} />}
        {shape === 'diamond' && <path className={styles.marker} d={diamondPath(cx, cy, 6)} fill={color} />}
        <rect
          className={styles.hoverArea}
          height={height}
          onMouseEnter={() => setTarget({ kind: 'marker', marker, row })}
          onMouseLeave={() => setTarget(null)}
          width={10}
          x={cx - 5}
          y={top}
        />
      </g>
    );
  }

  function renderGroupBar(item: Extract<TimelineItem, { kind: 'group' }>) {
    const top = rowsTop + item.y;
    const barY = top + item.height / 2 - GROUP_BAR / 2;
    const drawn = item.segments.length > 0;
    const start = drawn ? Math.max(x(min(item.segments, (segment) => segment.start) ?? 0), xStart) : 0;
    const end = drawn ? Math.min(x(max(item.segments, (segment) => segment.end) ?? 0), xEnd) : 0;
    const withProgress = item.segments.filter((segment) => segment.progress !== undefined);
    const total = sum(withProgress, duration);
    const done = sum(withProgress, (segment) => duration(segment) * (segment.progress ?? 0));
    const width = Math.max(end - start, 2);

    return (
      <g aria-hidden="true" key={`group-${item.group.key}`}>
        {drawn && end > start && (
          <g className={styles.passThrough}>
            <rect className={styles.groupBar} height={GROUP_BAR} rx={GROUP_BAR / 2} width={width} x={start} y={barY} />
            {showProgress && done > 0 && total > 0 && (
              <rect
                className={styles.groupProgress}
                height={GROUP_BAR}
                rx={GROUP_BAR / 2}
                width={Math.max((width * done) / total, 2)}
                x={start}
                y={barY}
              />
            )}
          </g>
        )}
        <rect
          className={styles.hoverArea}
          height={item.height}
          onMouseEnter={() =>
            setTarget({
              collapsed: item.collapsed,
              group: item.group,
              kind: 'group',
              rowCount: item.rows.length,
              segments: item.segments.filter(crossesView),
            })
          }
          onMouseLeave={() => setTarget(null)}
          width={svgWidth}
          x={0}
          y={top}
        />
      </g>
    );
  }

  const tickAnchor = (position: number, label: string) => {
    const half = measureLabel(label, font) / 2;
    return position - half < 0 ? 'start' : position + half > svgWidth ? 'end' : 'middle';
  };
  const axisLineY = axisOnTop ? axisHeight - 0.5 : rowsBottom + BOTTOM_ROOM + 0.5;

  const axis = (
    <g aria-hidden="true" className={`${styles.passThrough} ${xAxis === 'onHover' ? styles.axisOnHover : ''}`}>
      <line className={chartStyles.axisLine} x1={xStart} x2={xEnd} y1={axisLineY} y2={axisLineY} />
      {ticks.map((tick) => (
        <text
          className={chartStyles.axisLabel}
          dominantBaseline={axisOnTop ? 'auto' : 'hanging'}
          key={tick.position}
          textAnchor={tickAnchor(x(tick.position), tick.label)}
          x={x(tick.position)}
          y={axisOnTop ? axisLineY - CHART_LABEL_OFFSET : axisLineY + CHART_LABEL_OFFSET}
        >
          {tick.label}
        </text>
      ))}
    </g>
  );

  const outline = (item: TimelineMarkItem, className: string) =>
    item.kind === 'segment' ? (
      <rect
        aria-hidden="true"
        className={className}
        height={item.shape.height + 6}
        rx={radius}
        width={item.shape.width + 6}
        x={item.shape.x - 3}
        y={item.shape.y - 3}
      />
    ) : (
      <path
        aria-hidden="true"
        className={className}
        d={diamondPath(item.shape.cx, item.shape.cy, MILESTONE_REACH + 4)}
      />
    );
  const pinnedOwner = route.pinned?.kind === 'node' ? owners.get(route.pinned.key) : undefined;
  const pinnedItem = pinnedOwner && rowMarks(pinnedOwner.rowKey).items.find((item) => item.id === pinnedOwner.itemId);

  const selectionTop = Math.max(plotTop, sized ? (scrollNode.current?.scrollTop ?? 0) + rowsViewTop : 0);
  const instantAt = (px: number) => rangeStart + ((px - xStart) / Math.max(xEnd - xStart, 1)) * (rangeEnd - rangeStart);

  const mountedRows = mountedItems.filter((item): item is TimelineRowItem => item.kind === 'row');

  const svg = (
    <svg
      aria-describedby={interactive ? hintId : undefined}
      aria-labelledby={titleId}
      className={styles.canvas}
      height={rowsViewHeight}
      ref={svgNode}
      role={interactive ? 'group' : 'img'}
      viewBox={`0 ${rowsViewTop} ${svgWidth} ${rowsViewHeight}`}
      width={svgWidth}
    >
      <defs>
        {visible.bands.map((band, index) => (
          <pattern
            height={6}
            id={`${patternPrefix}-${index}`}
            key={index}
            patternTransform="rotate(45)"
            patternUnits="userSpaceOnUse"
            width={6}
          >
            <line className={styles.hatchLine} stroke={colorOf(band.series)} x1={0} x2={0} y1={0} y2={6} />
          </pattern>
        ))}
      </defs>

      {mountedRows.map(renderRow)}

      <g aria-hidden="true" className={styles.passThrough}>
        {visible.bands.map((band, index) => {
          const start = Math.max(x(band.start), xStart);
          const end = Math.min(x(band.end), xEnd);

          if (end <= start) {
            return null;
          }

          return (
            <g key={index}>
              <rect
                fill={`url(#${patternPrefix}-${index})`}
                height={rowsBottom + BOTTOM_ROOM - plotTop}
                width={end - start}
                x={start}
                y={plotTop}
              />
              {band.label && measureLabel(band.label, font) + 8 <= end - start && (
                <text className={styles.bandLabel} x={start + 4} y={rowsTop - 7}>
                  {band.label}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {showGrid && (
        <g className={styles.passThrough} transform={`translate(0 ${plotTop})`}>
          <Grid
            length={rowsBottom + BOTTOM_ROOM - plotTop}
            lines={ticks.map((tick) => Math.round(x(tick.position)) + 0.5)}
            orientation="vertical"
          />
        </g>
      )}

      {mountedItems.map((item) => (item.kind === 'group' ? renderGroupBar(item) : null))}

      {routed.routes.length > 0 && (
        <DependencyLayer
          highlighted={route.path.dependencies}
          onClick={
            onDependencyClick || pinnable
              ? (dependency) => {
                  route.toggle({ id: dependency.id, kind: 'dependency' });
                  onDependencyClick?.({ dependency: dependency.source, violated: dependency.delay > 0 });
                }
              : undefined
          }
          onEnter={(dependency) => {
            hoveredArrow.current = dependency.id;
            setTarget({ dependency, kind: 'dependency' });
            onDependencyHover?.({ dependency: dependency.source, violated: dependency.delay > 0 });
          }}
          onLeave={() => {
            hoveredArrow.current = null;
            setTarget(null);
            onDependencyHover?.(null);
          }}
          plot={{ end: xEnd, start: xStart }}
          routes={routed.routes}
          visibility={showDependencies}
        />
      )}

      <g>{segmentShapes.map(renderSegment)}</g>

      <g aria-hidden="true">
        {mountedRows.flatMap((item) =>
          (markersByRow.get(item.row.key) ?? []).map((marker, index) => renderMarker(marker, index, item)),
        )}
      </g>

      {routed.flags.length > 0 && (
        <DependencyFlags flags={routed.flags} highlighted={route.path.dependencies} visibility={showDependencies} />
      )}

      {milestoneMarks.length > 0 && <g>{milestoneMarks.map(renderMilestone)}</g>}

      <g aria-hidden="true" className={styles.passThrough}>
        {referenceLines.map((line, index) => {
          const position = toPosition(line.time, timeScale);

          if (!(position >= rangeStart && position <= rangeEnd)) {
            return null;
          }

          const lineX = Math.round(x(position)) + 0.5;
          const toTheRight = lineX + 4 + measureLabel(line.label, font) <= svgWidth - 2;
          const color = line.intent ? INTENT_TOKENS[line.intent] : 'var(--pl-color-text-secondary)';

          return (
            <g key={index}>
              <line
                className={styles.referenceLine}
                stroke={color}
                x1={lineX}
                x2={lineX}
                y1={rowsTop - 16}
                y2={rowsBottom + BOTTOM_ROOM}
              />
              <text
                className={styles.referenceLabel}
                textAnchor={toTheRight ? 'start' : 'end'}
                x={toTheRight ? lineX + 4 : lineX - 4}
                y={rowsTop - 7}
              >
                {line.label}
              </text>
            </g>
          );
        })}
      </g>

      {xAxis !== 'hidden' && !fixedAxis && axis}

      {focusedItem && focusedItem.id !== pinnedItem?.id && outline(focusedItem, styles.focusRing ?? '')}
      {pinnedItem && outline(pinnedItem, styles.pinRing ?? '')}

      {zoom.selection && (
        <RangeSelection
          bottom={rowsBottom + BOTTOM_ROOM}
          font={font}
          label={periodText(instantAt(zoom.selection.start), instantAt(zoom.selection.end))}
          selection={zoom.selection}
          top={selectionTop}
          width={svgWidth}
        />
      )}
    </svg>
  );

  const tooltip = timelineTooltip(zoom.dragging ? null : target, {
    colorOf,
    duration,
    emptyRowLabel,
    formatDuration: formatTooltipValue ?? formatValue,
    formatInstant,
    scale: timeScale,
    seriesOrder: series.map((entry) => entry.label),
    showProgress,
  });

  // Rotulos e resumo param onde o desenho para: acima do eixo de baixo e da barra de rolagem horizontal.
  useLayoutEffect(() => {
    const node = scrollNode.current;
    setHorizontalBarHeight(sized && node ? node.offsetHeight - node.clientHeight : 0);
  }, [plot.height, plot.width, sized, svgWidth]);
  const axisSvg = fixedAxis && (
    <svg
      aria-hidden="true"
      className={`${styles.canvas} ${axisOnTop ? styles.axisTop : styles.axisBottom}`}
      height={axisHeight}
      ref={axisNode}
      viewBox={`0 ${axisViewTop} ${svgWidth} ${axisHeight}`}
      width={svgWidth}
    >
      {axis}
    </svg>
  );
  const drawingContent = (
    <>
      {axisOnTop && axisSvg}
      {svg}
      {!axisOnTop && axisSvg}
    </>
  );
  const plotContent = zoomable ? (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- o teclado do zoom, quando não há marca em foco
    <div
      aria-label={`Zoom de ${title}: as teclas mais e menos aproximam e afastam, zero volta à vista inteira, Shift com as setas desloca`}
      className={styles.zoomArea}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget) {
          zoom.onKeyDown(event);
        }
      }}
      ref={areaRef}
      role="group"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- sem item focável, a área é o alvo das teclas
      tabIndex={mountedNavigable.length > 0 ? -1 : 0}
      {...zoom.props}
    >
      {drawingContent}
    </div>
  ) : (
    drawingContent
  );
  const labelsClass =
    rowLabelWidth !== 'auto'
      ? styles.labelsFixed
      : compact
        ? summaryMode === 'below'
          ? styles.labelsCompactWithSummary
          : styles.labelsCompact
        : '';
  const columnStyle: CSSProperties = {
    gap: rowGap,
    marginBottom: sized ? (fixedAxis && !axisOnTop ? axisHeight : 0) + horizontalBarHeight : undefined,
    marginTop: fixedAxis && axisOnTop ? axisHeight : undefined,
    paddingBottom: scrollsDown ? BOTTOM_ROOM : undefined,
    paddingTop: fixedAxis ? rowsTop - plotTop : rowsTop,
  };
  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const { scrollTop: top } = event.currentTarget;

    if (labelsNode.current) {
      labelsNode.current.scrollTop = top;
      syncedLabelsTop.current = labelsNode.current.scrollTop;
    }

    if (summaryNode.current) {
      summaryNode.current.scrollTop = top;
    }

    if (shown) {
      const next = rowWindow(items, { overscan, ...viewportAt(top) });

      if (next.start !== shown.start || next.end !== shown.end) {
        setScrollTop(top);
        setTarget(null);
      }
    }
  };

  const labelSizer = useMemo(() => {
    if (!virtual || rowLabelWidth !== 'auto') {
      return undefined;
    }

    const grouped = new Set(groups.map((group) => group.key));
    const childOf = (row: ChartTimelineRow) => row.group !== undefined && grouped.has(row.group);
    const widthOf = (row: ChartTimelineRow) => {
      const { description = 0, label = 0 } = labelWidths.get(row.key) ?? {};

      return label * 1.2 + (description ? description + LABEL_PADDING : 0) + (childOf(row) ? LABEL_PADDING * 2 : 0);
    };

    return orderedRows
      .map((row) => ({ row, width: widthOf(row) }))
      .sort((a, b) => b.width - a.width)
      .slice(0, 3)
      .map(({ row }) => ({ child: childOf(row), row }));
  }, [groups, labelWidths, orderedRows, rowLabelWidth, virtual]);
  const summarySizer = useMemo(() => {
    const { found, subtitles, titles } = summaryWidths;

    if (!virtual || found.length === 0) {
      return undefined;
    }

    const widest = (widths: readonly number[]) =>
      found[widths.reduce((at, width, i) => (width > widths[at] ? i : at), 0)];

    return [widest(titles), widest(subtitles)];
  }, [summaryWidths, virtual]);

  const violated =
    showDependencies !== 'hidden' &&
    resolved.some(
      ({ delay, from, to }) =>
        delay > 0 &&
        !(
          places.collapsedIndex.has(from.row) &&
          places.collapsedIndex.get(from.row) === places.collapsedIndex.get(to.row)
        ) &&
        [from, to].every((node) => {
          const owner = owners.get(node.key);
          return owner !== undefined && visible.isVisible(owner.series);
        }),
    );
  const hasLegend = series.length >= 2 || violated;
  const revelacao = useLegendReveal({ fillHeight, hasLegend, position: legend, showLegend });
  const body = (
    <div
      className={`${styles.body} ${sized ? styles.bodySized : ''}`}
      style={typeof height === 'number' ? { height: height + revelacao.extraHeight } : undefined}
    >
      <TimelineLabels
        className={labelsClass}
        columnRef={labelsNode}
        collapsibleGroups={collapsibleGroups}
        items={items}
        mounted={mountedLabels}
        onScroll={
          sized
            ? ({ currentTarget }) => {
                // Só a rolagem que o foco num grupo provoca: devolver a do desenho interromperia a animação dela.
                if (
                  scrollNode.current &&
                  currentTarget.scrollTop !== syncedLabelsTop.current &&
                  currentTarget.contains(document.activeElement)
                ) {
                  scrollNode.current.scrollTop = currentTarget.scrollTop;
                }
              }
            : undefined
        }
        onToggleGroup={groupToggle.toggle}
        rowGap={rowGap}
        sizer={labelSizer}
        style={{ ...columnStyle, width: rowLabelWidth === 'auto' ? undefined : rowLabelWidth }}
        summaries={summaryMode === 'below' ? summaries : undefined}
      />

      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events -- pelo teclado, o percurso solta com Esc */}
      <div
        aria-label={scrollRegion ? `${title}, ${scrollsDown ? 'área rolável' : 'área rolável de lado'}` : undefined}
        className={`${styles.scroll} ${thinScrollbar} ${sized ? styles.scrollSized : ''}`}
        {...touch.props}
        onClick={
          pinnable
            ? (event) => {
                if (!(event.target as Element).closest('[data-mark]')) {
                  route.release();
                }
              }
            : undefined
        }
        onScroll={sized ? handleScroll : undefined}
        ref={scrollRef}
        role={scrollRegion ? 'region' : undefined}
        // A seta não recebe foco: sem um lugar aqui, o clique nela o deixaria fora do gráfico, e o Esc não a soltaria.
        tabIndex={scrollRegion ? 0 : pinnable ? -1 : undefined}
      >
        {plot.width > 0 && (showTooltip ? <ChartTooltip {...tooltip}>{plotContent}</ChartTooltip> : plotContent)}
      </div>

      {summaryMode === 'right' && (
        <TimelineSummaries
          inline={rowHeight < STACKED_SUMMARY_ROW}
          columnRef={summaryNode}
          items={items}
          mounted={mounted}
          rowGap={rowGap}
          sizer={summarySizer}
          style={columnStyle}
          summaries={summaries}
        />
      )}
    </div>
  );

  const hatchedSeries = new Set((bands ?? []).map((band) => band.series));
  const legendEntries: ChartLegendEntry[] = series.map((entry, index) => ({
    // A faixa global e hachurada no desenho, e a amostra repete a hachura.
    color: hatchedSeries.has(entry.label) ? hatch(colors[index]) : colors[index],
    hidden: seriesToggle.isHidden(entry.label),
    label: entry.label,
  }));

  if (violated) {
    legendEntries.push({
      color: 'var(--pl-color-danger)',
      label: 'Dependência violada',
      reference: { kind: 'line', tone: 'danger' },
    });
  }

  const legendView = revelacao.position !== 'none' && hasLegend && (
    <ChartLegend align={legendAlign} entries={legendEntries} onToggle={seriesToggle.toggle} position={legend} />
  );
  const { figureProps, titleClassName } = chartRoot(
    root,
    {
      figure: `${styles.figure} ${chartStyles.figure} ${fillHeight ? chartStyles.figureFill : ''}`,
      title: `${styles.title} ${chartStyles.title}`,
    },
    revelacao.figureProps,
  );
  const placedLegend = <LegendSlot reveal={revelacao}>{legendView}</LegendSlot>;
  const figureRef = useMergedRefs<HTMLElement>(figureNode, figureProps.ref);
  const zoomHeader = zoomable && showZoomControls;
  const toggle = showTableToggle && !empty && (outer.width === 0 || outer.width >= TABLE_TOGGLE_MIN_WIDTH) && (
    <Button
      aria-pressed={tableView}
      className={styles.tableToggle}
      onClick={() => setTableView((current) => !current)}
      size="sm"
      variant="secondary"
    >
      Ver como tabela
    </Button>
  );

  return (
    <figure {...figureProps} ref={figureRef}>
      <figcaption className={zoomHeader ? `${styles.header} ${styles.headerZoom}` : styles.header}>
        <span className={titleClassName} id={titleId}>
          {title}
        </span>
        {zoomHeader ? (
          <div className={styles.headerActions}>
            {!empty && !tableView && outer.width > 0 && (
              <RangeZoomControls
                canReset={zoom.canReset}
                canZoomIn={zoom.canZoomIn}
                canZoomOut={zoom.canZoomOut}
                onReset={zoom.reset}
                onZoomIn={zoom.zoomIn}
                onZoomOut={zoom.zoomOut}
              />
            )}
            {toggle}
          </div>
        ) : (
          toggle
        )}
      </figcaption>

      {interactive && (
        <span className={styles.visuallyHidden} id={hintId}>
          {`Use as setas para percorrer ${[
            interactiveKinds.segments && 'os intervalos',
            interactiveKinds.milestones && 'os marcos',
          ]
            .filter(Boolean)
            .join(' e ')}.`}
        </span>
      )}
      {(zoomable || visibleRange !== undefined || defaultVisibleRange !== undefined) && (
        <span className={styles.visuallyHidden} role="status">
          {announcement}
        </span>
      )}

      {legend === 'top' && placedLegend}

      <div
        className={`${styles.plot} ${fillHeight ? styles.plotFill : ''}${zoomable ? ` ${styles.plotZoom}` : ''}`}
        ref={outer.ref}
        // Sem altura imposta as linhas nao crescem: o lugar da legenda fica vazio, e a figura nao muda de tamanho.
        style={height === undefined && revelacao.extraHeight ? { paddingBottom: revelacao.extraHeight } : undefined}
      >
        {empty ? (
          <div className={styles.empty}>
            <EmptyState icon={<IconChartBar />} size="sm" title={emptyMessage} />
          </div>
        ) : outer.width === 0 ? null : tableView ? (
          <ChartTimelineTable
            emptyRowLabel={emptyRowLabel}
            height={typeof height === 'number' ? height : undefined}
            overscan={overscan}
            period={view ? `de ${periodText(view.start, view.end)}` : undefined}
            rows={timelineTableRows({
              bandsByRow,
              colorOf,
              dependencies: resolved,
              duration: (range) => formatValue(duration(range)),
              formatInstant,
              markersByRow,
              milestonesByRow,
              owners,
              rows: orderedRows,
              scale: timeScale,
              segmentsByRow,
              summaries,
              view,
            })}
            showDependencies={resolved.length > 0}
            showProgress={showProgress && visible.segments.some((segment) => segment.progress !== undefined)}
            title={title}
            virtualized={virtual}
          />
        ) : (
          body
        )}
        {zoom.hint && (
          <span aria-hidden="true" className={zoomStyles.hint}>
            {zoomHint()}
          </span>
        )}
      </div>

      {legend === 'bottom' && placedLegend}
    </figure>
  );
}
