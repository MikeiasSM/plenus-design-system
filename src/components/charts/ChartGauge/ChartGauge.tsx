import { useEffect, useId, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import { ChartTooltip } from '../ChartTooltip';
import {
  ChartLegend,
  LegendSlot,
  arcPath,
  chartHeight,
  chartRoot,
  useChartMetrics,
  CHART_MIN_RING,
  useLegendReveal,
  useMarkNavigation,
  useTouchPin,
  useTweenedNumbers,
  type ChartAnchorPoint,
  type ChartHeight,
  type ChartLegendAlign,
  type ChartLegendPosition,
  type ChartRootProps,
  type MarkVisibility,
} from '../core';
import { INTENT_TOKENS, resolveSeriesColors, type SeriesAppearance, type SeriesIntent } from '../palette';
import { formatNumber } from '../../../utils/formatters';
import { gaugeBlocks, layoutGauge, pointAt, type GaugeCenterLayout, type OutsideLabel } from './gaugeLayout';
import {
  gaugeCenter,
  gaugeReading,
  gaugeValueText,
  rangeText,
  segmentName,
  segmentTooltip,
  valueTooltip,
  formatShown,
  type GaugeStatus,
  type GaugeTooltip,
} from './gaugeReading';
import { bandPartName, targetPartName, targetTooltip } from '../ChartBullet/bulletReading';
import {
  clampToDomain,
  gaugeDomain,
  gaugeOrigin,
  gaugeSegments,
  isNumber,
  majorTicks,
  segmentIndexFor,
  targetBase,
  tickLabelPriority,
} from './gaugeScale';
import chartStyles from '../core/Chart.module.css';
import styles from './ChartGauge.module.css';

/** Uma faixa da escala. A cor segue a regra da família: `color`, depois `intent`, depois a paleta. */
export interface ChartGaugeSegment extends SeriesAppearance {
  label?: string;
  /** Limite superior, na unidade de `segmentUnit`. Omitido na última faixa, vai até `max`. */
  to?: number;
}

export interface ChartGaugeTarget {
  label?: string;
  value: number;
}

export interface ChartGaugeDelta {
  /** Formato do módulo da variação; o sinal é do componente. */
  format?: (delta: number) => string;
  /** Sem ela, positiva quando sobe e negativa quando desce. */
  intent?: SeriesIntent;
  label?: string;
  value: number;
}

export type ChartGaugeIndicator = 'fill' | 'needle' | 'fillAndNeedle';
export type ChartGaugeSegmentStyle = 'track' | 'rim' | 'hidden';
export type ChartGaugeScaleLabels = 'hidden' | 'minMax' | 'ticks';
export type ChartGaugeSize = 'default' | 'compact';
export type ChartGaugeTicks = 'hidden' | 'major' | 'majorAndMinor';
/** Leitura contra a meta: a mesma palavra na exibição e na unidade das faixas. */
export type ChartGaugeValueDisplay = 'value' | 'percentOfTarget';
export type ChartGaugeSegmentUnit = 'value' | 'percentOfTarget';

/** A parte do medidor sob o ponteiro, o foco ou a entrada da legenda. */
export type ChartGaugePart =
  /** O número, o ponteiro ou o arco, com o valor real. */
  | { kind: 'value'; value: number }
  /** Uma faixa: `index` é a posição em `segments`, e `current` diz se o valor está nela. */
  | { kind: 'segment'; index: number; label?: string; from: number; to: number; current: boolean }
  /** A marca da meta. */
  | { kind: 'target'; label?: string; value: number };

export interface ChartGaugeProps extends ChartRootProps {
  accent?: string;
  /** Troca a frase montada do `aria-valuetext`. */
  ariaValueText?: string;
  /** Texto sob o valor. Sem ele, na leitura contra a meta, a outra leitura. */
  centerLabel?: string;
  /** O arco assume a cor da faixa onde o valor está. Vence `color`; prefira `intent="segment"`. */
  colorBySegment?: boolean;
  /** Cor do arco fora de `colorBySegment`. Vence `intent`, inclusive `segment`. */
  color?: string;
  delta?: ChartGaugeDelta;
  emptyMessage?: string;
  /** Ângulo final, em graus a partir do topo. */
  endAngle?: number;
  /** Formato exato do balão e, na leitura contra a meta, do `aria-valuetext`. */
  formatTooltipValue?: (value: number) => string;
  /** Formato do centro, da escala e da meta. */
  formatValue?: (value: number) => string;
  height?: ChartHeight;
  indicator?: ChartGaugeIndicator;
  /** Cor do arco por intenção. `segment` segue a cor da faixa do valor; `color` vence. */
  intent?: SeriesIntent | 'segment';
  /** Lado da legenda; sem ele, embaixo. `none` esconde sempre. Com `showLegend` e menos de 360px, `left` e `right` descem. */
  legend?: ChartLegendPosition;
  /** Alinhamento da legenda em cima ou embaixo. */
  legendAlign?: ChartLegendAlign;
  loading?: boolean;
  /** Fim da escala. Omitido com meta, vai a 120% dela. */
  max?: number;
  min?: number;
  /** Parte sob o ponteiro, o foco ou a entrada da legenda; `null` ao sair. */
  onHover?: (part: ChartGaugePart | null) => void;
  /** Clique numa parte. Com ele, o papel passa de `meter` a `group` e as partes viram botões percorridos pelas setas. */
  onMarkClick?: (part: ChartGaugePart) => void;
  /** De onde o arco preenchido parte. Sem ele, o zero quando a escala o cruza; senão, `min`. */
  origin?: number;
  scaleLabels?: ChartGaugeScaleLabels;
  /** Vão entre as faixas, em pixels. Sem faixas ou com `segmentStyle` `hidden`, não tem efeito. */
  segmentGap?: number;
  segmentStyle?: ChartGaugeSegmentStyle;
  segmentUnit?: ChartGaugeSegmentUnit;
  segments?: readonly ChartGaugeSegment[];
  showCenter?: boolean;
  /**
   * Quando a legenda aparece; o lado é de `legend`, e `legend="none"` a esconde sempre. O padrão é
   * `visible` quando `legend` é informado, senão `hidden`. Em `onHover`, com o ponteiro ou o foco no gráfico, e sempre à vista no toque; sem ela, o desenho ocupa o lugar.
   */
  showLegend?: MarkVisibility;
  showSegmentLabels?: MarkVisibility;
  showTooltip?: boolean;
  size?: ChartGaugeSize;
  /** Ângulo inicial, em graus a partir do topo. */
  startAngle?: number;
  target?: ChartGaugeTarget;
  /** Espessura do arco, em pixels. No compacto, até 10. */
  thickness?: number;
  tickCount?: number;
  ticks?: ChartGaugeTicks;
  title: string;
  /** Raio das pontas, limitado a metade da espessura. Sem valor, o token de raio pequeno. */
  trackRadius?: number;
  /** `null` é sem dado. */
  value: number | null;
  valueDisplay?: ChartGaugeValueDisplay;
}

type PartKey = number | 'value' | 'target';

const COMPACT_MAX_THICKNESS = 10;
const LATERAL_MIN_WIDTH = 360;
const TARGET_MARK = 4;
const NO_TOOLTIP: GaugeTooltip = { rows: [] };

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

function radialPath(angle: number, from: number, to: number) {
  const [x1, y1] = pointAt(angle, from);
  const [x2, y2] = pointAt(angle, to);

  return `M${x1},${y1}L${x2},${y2}`;
}

/**
 * Medidor de um valor numa escala com faixas de significado. É `role="meter"`: o leitor de tela ouve o valor, a faixa,
 * a meta e a variação. Carregando ou sem dado, vira `role="img"`.
 */
export function ChartGauge({
  accent,
  ariaValueText,
  centerLabel,
  colorBySegment = false,
  color,
  delta,
  emptyMessage = 'Sem dados no período',
  endAngle = 90,
  formatTooltipValue,
  formatValue = formatNumber,
  height,
  indicator = 'fill',
  intent,
  legend,
  legendAlign,
  loading = false,
  max,
  min,
  onHover,
  onMarkClick,
  origin,
  scaleLabels = 'minMax',
  segmentGap = 0,
  segmentStyle = 'track',
  segmentUnit = 'value',
  segments = [],
  showCenter = true,
  showLegend,
  showSegmentLabels = 'hidden',
  showTooltip = true,
  size = 'default',
  startAngle = -90,
  target,
  thickness = 16,
  tickCount = 5,
  ticks = 'hidden',
  title,
  trackRadius,
  value,
  valueDisplay = 'value',
  ...root
}: ChartGaugeProps) {
  const compact = size === 'compact';
  const { font, height: measuredHeight, radius: tokenRadius, ref, width } = useChartMetrics();
  const body = useChartMetrics();
  const touch = useTouchPin();
  const { fillHeight, value: askedHeight } = chartHeight(height ?? (compact ? 96 : 220), measuredHeight);
  const clipId = useId().replace(/[^\w-]/g, '');
  const [hovered, setHovered] = useState<PartKey | null>(null);
  const highlighted = useRef<PartKey | null>(null);
  const [legendPointer, setLegendPointer] = useState<ChartAnchorPoint | null>(null);

  const measured = !loading && isNumber(value) ? value : null;
  const status: GaugeStatus = loading ? 'loading' : measured === null ? 'empty' : 'value';
  const domain = gaugeDomain(min, max, target);
  const base = targetBase(target);
  const reading = gaugeReading({ base, formatTooltipValue, formatValue, segmentUnit, valueDisplay });
  const unit = segmentUnit === 'percentOfTarget' && base !== null ? base : 1;
  const bands = gaugeSegments(segments, domain, { accent, unit });
  const start = gaugeOrigin(origin, domain);
  const reached = measured === null ? start : clampToDomain(measured, domain);
  const [tweened = reached] = useTweenedNumbers([reached]);
  const shown = clampToDomain(tweened, domain);
  const currentIndex = measured === null ? undefined : segmentIndexFor(segments, measured, domain, unit);
  const currentLabel = currentIndex === undefined ? undefined : segments[currentIndex].label;
  const current = bands.find((band) => band.index === currentIndex);
  const arcColor = resolveSeriesColors([{ color, intent: intent === 'segment' ? undefined : intent }], { accent })[0];
  const segmentColors = resolveSeriesColors(segments, { accent });
  const bySegment = colorBySegment || (intent === 'segment' && !color);
  const colorAt = (index: number | undefined) => (bySegment && index !== undefined ? segmentColors[index] : arcColor);

  const side = legend && legend !== 'none' ? legend : 'bottom';
  const narrow = body.width > 0 && body.width < LATERAL_MIN_WIDTH;
  const reveal = useLegendReveal({
    fillHeight,
    hasLegend: bands.length > 0,
    position:
      legend === 'none' ? 'none' : narrow && showLegend && (side === 'left' || side === 'right') ? 'bottom' : side,
    showLegend: showLegend ?? (legend ? 'visible' : 'hidden'),
  });
  const drawingHeight = askedHeight + (fillHeight ? 0 : reveal.extraHeight);

  const startRadians = toRadians(startAngle);
  const endRadians = toRadians(endAngle);
  const angleOf = (at: number) =>
    startRadians + ((clampToDomain(at, domain) - domain.min) / (domain.max - domain.min)) * (endRadians - startRadians);

  const showFill = indicator !== 'needle';
  const needle = indicator !== 'fill' && status === 'value';
  const rim = segmentStyle === 'rim' && bands.length > 0 && status !== 'loading';
  const trackBands = segmentStyle === 'track' && bands.length > 0 && status !== 'loading';
  const rimGap = compact ? 2 : 3;
  const rimWidth = compact ? 3 : 4;
  const shownTarget = target && isNumber(target.value) && status !== 'loading' ? target : undefined;
  const majors = majorTicks(domain, tickCount, reading.showsPercent ? base : null);

  /** O que a escala mostra em volta do arco: o compacto e o arco sem espaco para ela retiram as marcas e os rotulos. */
  const scaleParts = (bare: boolean) => {
    const hidden = compact || bare;
    const segmentLabels = hidden ? 'hidden' : showSegmentLabels;
    const outsideLabels: OutsideLabel[] = [
      ...(segmentLabels === 'hidden' ? [] : bands)
        .filter((band) => band.label)
        .map((band) => ({
          angle: angleOf((band.from + band.to) / 2),
          index: band.index!,
          kind: 'segment' as const,
          text: band.label!,
        })),
      ...(shownTarget && !hidden
        ? [
            {
              angle: angleOf(shownTarget.value),
              kind: 'target' as const,
              text: `${shownTarget.label || 'Meta'} ${formatValue(shownTarget.value)}`,
            },
          ]
        : []),
    ];

    return {
      outsideLabels,
      scaleMode: hidden ? 'hidden' : scaleLabels,
      segmentLabels,
      tickMode: hidden ? 'hidden' : ticks,
    } as const;
  };

  const center = gaugeCenter({
    centerLabel,
    compact,
    delta,
    domain,
    emptyMessage,
    reading,
    showCenter,
    status,
    value: measured ?? 0,
  });

  const valueText =
    measured === null
      ? undefined
      : (ariaValueText ??
        gaugeValueText({ delta, domain, reading, segment: { label: currentLabel }, target, value: measured }));
  const accessibleName =
    status === 'loading'
      ? `${title}: carregando`
      : status === 'empty'
        ? `${title}: ${emptyMessage.toLocaleLowerCase('pt-BR')}`
        : title;

  const interactive = onMarkClick !== undefined && measured !== null;
  const parts: PartKey[] =
    measured === null
      ? []
      : [
          'value',
          ...(rim || trackBands ? bands.map((band) => band.index!) : []),
          ...(shownTarget ? (['target'] as const) : []),
        ];

  function partOf(key: PartKey): ChartGaugePart | null {
    if (measured === null) {
      return null;
    }

    if (key === 'value') {
      return { kind: 'value', value: measured };
    }

    if (key === 'target') {
      return shownTarget ? { kind: 'target', label: shownTarget.label, value: shownTarget.value } : null;
    }

    const band = bands.find((candidate) => candidate.index === key);

    return band
      ? {
          current: key === currentIndex,
          from: band.from,
          index: key,
          kind: 'segment',
          label: band.label,
          to: band.to,
        }
      : null;
  }

  function highlight(key: PartKey | null) {
    if (key === highlighted.current || (key !== null && !partOf(key))) {
      return;
    }

    highlighted.current = key;
    setHovered(key);
    onHover?.(key === null ? null : partOf(key));
  }

  function activate(key: PartKey) {
    const part = partOf(key);

    if (part) {
      onMarkClick?.(part);
    }
  }

  const marks = useMarkNavigation({
    linear: 'horizontal',
    onActivate: interactive ? ({ column }) => activate(parts[column]) : undefined,
    onFocusMark: (position) => highlight(position ? parts[position.column] : null),
    present: parts.map((_, column) => ({ column, row: 0 })),
  });

  const stale = hovered !== null && partOf(hovered) === null;

  function release() {
    setLegendPointer(null);
    marks.anchorTooltip(undefined);
    highlight(null);
  }

  useEffect(() => {
    if (stale) {
      release();
    }
  });

  function leave(key: PartKey, event: MouseEvent<SVGElement>) {
    const next = (event.relatedTarget as Element | null)?.closest?.('[data-part]');
    const touching = next && event.currentTarget.ownerSVGElement?.contains(next);

    if (!touching && highlighted.current === key) {
      highlight(null);
    }
  }

  function partName(key: PartKey) {
    if (key === 'value') {
      return `Valor: ${valueText}`;
    }

    if (key === 'target') {
      return targetPartName(reading, shownTarget!, measured!);
    }

    return bandPartName(
      reading,
      bands.find((band) => band.index === key)!,
      key === currentIndex,
    );
  }

  function tooltip(): GaugeTooltip {
    if (measured === null || hovered === null) {
      return NO_TOOLTIP;
    }

    if (hovered === 'target') {
      return shownTarget ? targetTooltip(reading, shownTarget, measured) : NO_TOOLTIP;
    }

    if (hovered === 'value') {
      return valueTooltip({
        color: colorAt(currentIndex),
        delta,
        domain,
        reading,
        segment: current,
        segmentLabel: currentLabel,
        target,
        title,
        value: measured,
      });
    }

    const segment = bands.find((band) => band.index === hovered);

    return segment ? segmentTooltip({ current, reading, segment, target, value: measured }) : NO_TOOLTIP;
  }

  // A faixa que não está desenhada não tem o que realçar, e as demais partes ficam como estão.
  const dimming = hovered !== null && parts.includes(hovered);
  const partClass = (key: PartKey) => `${styles.part} ${dimming && hovered !== key ? styles.dimmed : ''}`;
  const hover = (key: PartKey) => ({
    'data-part': key,
    onMouseEnter: () => highlight(key),
    onMouseLeave: (event: MouseEvent<SVGElement>) => leave(key, event),
  });
  // `data-band` faz o primeiro toque no rótulo só realçar, como nas marcas.
  const labelProps = (key: PartKey) => ({
    ...hover(key),
    'data-band': interactive ? '' : undefined,
    onClick: interactive ? () => activate(key) : undefined,
  });
  const button = (key: PartKey) =>
    interactive ? { ...marks.markProps({ column: parts.indexOf(key), row: 0 }), 'aria-label': partName(key) } : {};
  const groupProps = {
    ...marks.groupProps,
    onBlur: (event: FocusEvent<SVGElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        marks.groupProps.onBlur?.();
      }
    },
  };

  const outerBand = (rim ? rimGap + rimWidth : 0) + (shownTarget ? TARGET_MARK : 0);

  function layoutFor(scale: ReturnType<typeof scaleParts>) {
    return layoutGauge({
      center,
      compact,
      endAngle: endRadians,
      font,
      height: drawingHeight,
      minMaxLabels: [
        { angle: startRadians, text: formatShown(reading, domain.min) },
        { angle: endRadians, text: formatShown(reading, domain.max) },
      ],
      needle,
      outerBand,
      outsideLabels: scale.outsideLabels,
      scaleLabels: scale.scaleMode,
      startAngle: startRadians,
      thickness: compact ? Math.min(thickness, COMPACT_MAX_THICKNESS) : thickness,
      tickLabels: tickLabelPriority(majors, base).map((index) => ({
        angle: angleOf(majors[index]),
        text: formatShown(reading, majors[index]),
      })),
      ticks: scale.tickMode,
      width,
    });
  }

  const stripped =
    !compact && width > 0 && drawingHeight > 0 && layoutFor(scaleParts(false)).radius < CHART_MIN_RING / 2;
  const { outsideLabels, scaleMode, segmentLabels, tickMode } = scaleParts(stripped);

  function drawing() {
    const layout = layoutFor({ outsideLabels, scaleMode, segmentLabels, tickMode });
    const { innerRadius, radius } = layout;
    const corner = Math.max(0, Math.min(trackRadius ?? tokenRadius, layout.thickness / 2));
    const ring = (from: number, to: number, inner = innerRadius, outer = radius) =>
      arcPath({ endAngle: to, innerRadius: inner, outerRadius: outer, startAngle: from });
    const trackPath = arcPath({
      cornerRadius: corner,
      endAngle: endRadians,
      innerRadius,
      outerRadius: radius,
      startAngle: startRadians,
    });
    const bandOpacity = status !== 'value' ? 0.5 : showFill ? 0.32 : 1;
    const bandClass = (index: number) =>
      `${styles.segment} ${hovered === index ? styles.segmentHot : hovered !== null ? styles.segmentDimmed : ''}`;
    const gapped = segmentGap > 0 && segmentStyle !== 'hidden' && bands.length > 0 && status !== 'loading';
    const cuts = [
      domain.min,
      ...bands.map((band) => band.to).filter((to) => to > domain.min && to < domain.max),
      domain.max,
    ];
    const blocks = (inner: number, outer: number, cornerRadius: number) =>
      gapped
        ? gaugeBlocks({
            angles: cuts.map(angleOf),
            cornerRadius,
            gap: segmentGap,
            innerRadius: inner,
            outerRadius: outer,
          })
        : [];
    const trackBlocks = blocks(innerRadius, radius, corner);
    const rimBlocks = rim ? blocks(radius + rimGap, radius + rimGap + rimWidth, 1.5) : [];
    const track = gapped ? trackBlocks.map((d, index) => <path className={styles.track} d={d} key={index} />) : null;
    const fillStart = angleOf(start);
    const fillEnd = angleOf(shown);
    const fillColor = colorAt(shown === reached ? currentIndex : segmentIndexFor(segments, shown, domain, unit));
    const hitInner = innerRadius - 4;
    const hitOuter = radius + outerBand + 3;
    const valueInside = rim || bands.length === 0 || (interactive && !trackBands);
    const describe = (text: string) => (showTooltip ? null : <title>{text}</title>);

    return (
      <svg
        aria-busy={status === 'loading' || undefined}
        aria-label={interactive ? `${title}: ${valueText}` : accessibleName}
        aria-valuemax={interactive || measured === null ? undefined : domain.max}
        aria-valuemin={interactive || measured === null ? undefined : domain.min}
        aria-valuenow={interactive || measured === null ? undefined : reached}
        aria-valuetext={interactive ? undefined : valueText}
        className={`${styles.canvas} ${chartStyles.canvas}`}
        height={drawingHeight}
        role={measured === null ? 'img' : interactive ? 'group' : 'meter'}
        viewBox={`0 0 ${width} ${drawingHeight}`}
        width={width}
      >
        <defs>
          <clipPath id={clipId}>
            {gapped ? trackBlocks.map((d, index) => <path d={d} key={index} />) : <path d={trackPath} />}
          </clipPath>
          {rimBlocks.length > 0 && (
            <clipPath id={`${clipId}-rim`}>
              {rimBlocks.map((d, index) => (
                <path d={d} key={index} />
              ))}
            </clipPath>
          )}
        </defs>

        <g transform={`translate(${layout.cx} ${layout.cy})`}>
          <g className={status === 'loading' ? styles.loading : undefined}>
            {track ?? <path className={styles.track} d={trackPath} />}
            {trackBands && (
              <g clipPath={`url(#${clipId})`}>
                {bands.map((band, index) => (
                  <path
                    className={bandClass(index)}
                    d={ring(angleOf(band.from), angleOf(band.to))}
                    fill={band.color}
                    key={index}
                    opacity={bandOpacity}
                  />
                ))}
                {!gapped &&
                  bands
                    .slice(1)
                    .map((band, index) => (
                      <path
                        className={styles.separator}
                        d={radialPath(angleOf(band.from), innerRadius, radius)}
                        key={index}
                      />
                    ))}
              </g>
            )}
          </g>

          {rim && (
            <g clipPath={gapped ? `url(#${clipId}-rim)` : undefined}>
              {bands.map((band, index) => (
                <path
                  className={bandClass(index)}
                  d={ring(angleOf(band.from), angleOf(band.to), radius + rimGap, radius + rimGap + rimWidth)}
                  fill={band.color}
                  key={index}
                  opacity={status === 'value' ? 1 : 0.5}
                />
              ))}
              {!gapped &&
                bands
                  .slice(1)
                  .map((band, index) => (
                    <path
                      className={styles.separator}
                      d={radialPath(angleOf(band.from), radius + rimGap - 1, radius + rimGap + rimWidth + 1)}
                      key={index}
                    />
                  ))}
            </g>
          )}

          {tickMode !== 'hidden' && (
            <g>
              {tickMode === 'majorAndMinor' &&
                majors
                  .slice(1)
                  .flatMap((major, index) =>
                    [1, 2, 3, 4].map((step) => (
                      <path
                        className={styles.tickMinor}
                        d={radialPath(
                          angleOf(majors[index] + (step * (major - majors[index])) / 5),
                          innerRadius - 3,
                          innerRadius - 6,
                        )}
                        key={`${index}-${step}`}
                      />
                    )),
                  )}
              {majors.map((major, index) => (
                <path
                  className={styles.tickMajor}
                  d={radialPath(angleOf(major), innerRadius - 3, innerRadius - 9)}
                  key={index}
                />
              ))}
            </g>
          )}

          {layout.scaleLabels.map(({ anchor, label, x, y }) => (
            <text
              className={styles.scaleLabel}
              dominantBaseline={scaleMode === 'ticks' ? 'central' : undefined}
              key={`${label.angle}-${label.text}`}
              textAnchor={anchor}
              x={x}
              y={y}
            >
              {label.text}
            </text>
          ))}

          {status === 'value' && start > domain.min && start < domain.max && (
            <path className={styles.originMark} d={radialPath(fillStart, innerRadius - 2, radius + 2)} />
          )}

          {showFill && status === 'value' && Math.abs(fillEnd - fillStart) > 1e-4 && (
            <g className={partClass('value')} clipPath={gapped ? `url(#${clipId})` : undefined}>
              <path
                className={styles.fill}
                d={arcPath({
                  cornerRadius: corner,
                  endAngle: Math.max(fillStart, fillEnd),
                  innerRadius,
                  outerRadius: radius,
                  startAngle: Math.min(fillStart, fillEnd),
                })}
                fill={fillColor}
              />
            </g>
          )}

          {shownTarget && (
            <g className={partClass('target')}>
              <path
                className={styles.targetOutline}
                d={radialPath(angleOf(shownTarget.value), innerRadius - 3, radius + outerBand)}
              />
              <path
                className={styles.targetLine}
                d={radialPath(angleOf(shownTarget.value), innerRadius - 3, radius + outerBand)}
              />
            </g>
          )}

          <g {...(interactive ? groupProps : {})}>
            {layout.outsideLabels.map(({ anchor, label, x, y }) => {
              const key = label.kind === 'target' ? 'target' : label.index!;

              return (
                <g className={status === 'value' ? partClass(key) : undefined} key={`${label.kind}-${label.angle}`}>
                  <text
                    {...(status === 'value' ? labelProps(key) : {})}
                    className={
                      label.kind === 'target'
                        ? styles.targetLabel
                        : `${styles.segmentLabel} ${segmentLabels === 'onHover' ? styles.segmentLabelOnHover : ''}`
                    }
                    dominantBaseline="central"
                    textAnchor={anchor}
                    x={x}
                    y={y}
                  >
                    {label.text}
                  </text>
                </g>
              );
            })}

            {needle && (
              <g className={partClass('value')}>
                <path
                  className={styles.needle}
                  d={needlePath(showFill ? innerRadius - 5 : radius - layout.thickness * 0.3, compact ? 2.2 : 3.6)}
                  transform={`rotate(${toDegrees(angleOf(shown))})`}
                />
                <circle className={styles.needle} r={layout.pinRadius} />
                <circle className={styles.pinDot} r={compact ? 1.5 : 2.6} />
              </g>
            )}

            <g className={partClass('value')}>
              <CenterText center={layout.center} empty={status === 'empty'} />
            </g>

            {status === 'value' && (
              <g className={styles.hits}>
                {(interactive && !rim && !trackBands ? [] : bands).map((band) => (
                  <g key={band.index} {...hover(band.index!)} {...button(band.index!)}>
                    {describe(`${segmentName(band)}: ${rangeText(reading, band)}`)}
                    <path d={ring(angleOf(band.from), angleOf(band.to), rim ? radius + 1 : hitInner, hitOuter)} />
                  </g>
                ))}

                <g {...hover('value')} {...button('value')}>
                  {describe(valueText ?? '')}
                  {valueInside && <path d={ring(startRadians, endRadians, hitInner, rim ? radius + 1 : hitOuter)} />}
                  <circle r={Math.max(hitInner * 0.85, 8)} />
                  {needle && (
                    <path
                      d={`M0,0L${pointAt(angleOf(shown), innerRadius - 5).join(',')}`}
                      style={{ stroke: 'transparent', strokeWidth: 12 }}
                    />
                  )}
                  {layout.center.height > 0 && (
                    <rect
                      height={layout.center.height}
                      width={layout.center.width}
                      x={-layout.center.width / 2}
                      y={layout.center.top}
                    />
                  )}
                </g>

                {shownTarget && (
                  <g {...hover('target')} {...button('target')}>
                    {describe(partName('target'))}
                    <path
                      d={ring(
                        angleOf(shownTarget.value) - 7 / radius,
                        angleOf(shownTarget.value) + 7 / radius,
                        innerRadius - 4,
                        radius + outerBand + 2,
                      )}
                    />
                  </g>
                )}
              </g>
            )}
          </g>
        </g>
      </svg>
    );
  }

  const { position } = reveal;
  const lateral = position === 'left' || position === 'right';
  const legendView = position !== 'none' && bands.length > 0 && (
    <LegendSlot reveal={reveal}>
      <ChartLegend
        align={legendAlign}
        entries={bands.map((band) => ({
          active: hovered === band.index,
          color: band.color,
          label: segmentName(band),
          value: rangeText(reading, band),
        }))}
        onHighlight={(label, anchor, order) => {
          if (label === null) {
            setLegendPointer(null);
            highlight(null);
          } else if (order !== undefined) {
            setLegendPointer(anchor ?? null);
            highlight(bands[order].index!);
          }
        }}
        onPointerAt={setLegendPointer}
        position={position}
      />
    </LegendSlot>
  );
  const tip = tooltip();
  const { figureProps, titleClassName } = chartRoot(
    root,
    {
      figure: fillHeight
        ? `${styles.figure} ${chartStyles.figure} ${chartStyles.figureFill}`
        : `${styles.figure} ${chartStyles.figure}`,
      title: chartStyles.title,
    },
    reveal.figureProps,
  );

  return (
    <figure {...figureProps}>
      <figcaption className={titleClassName}>{title}</figcaption>

      <div className={`${chartStyles.body} ${lateral ? chartStyles.bodyRow : chartStyles.bodyColumn}`} ref={body.ref}>
        {(position === 'top' || position === 'left') && legendView}

        <div
          className={`${chartStyles.plot} ${fillHeight ? chartStyles.plotFill : ''}`}
          {...touch.props}
          ref={ref}
          style={fillHeight ? undefined : { minHeight: drawingHeight }}
        >
          {width === 0 || drawingHeight === 0 ? null : showTooltip ? (
            <ChartTooltip
              anchor={legendPointer ?? marks.tooltipAnchor}
              columns={[{ format: reading.formatExact }]}
              computed="none"
              {...tip}
            >
              {drawing()}
            </ChartTooltip>
          ) : (
            drawing()
          )}
        </div>

        {(position === 'bottom' || position === 'right') && legendView}
      </div>
    </figure>
  );
}

function needlePath(length: number, halfBase: number) {
  return `M${-halfBase},0L-0.8,${-length}L0.8,${-length}L${halfBase},0Z`;
}

/** Valor e linhas do centro, cada linha na sua altura dentro do bloco medido pelo layout. */
function CenterText({ center, empty }: { center: GaugeCenterLayout; empty: boolean }) {
  const valueHeight = center.value ? center.value.size : 0;

  return (
    <g className={styles.center}>
      {center.value && (
        <text
          className={`${styles.centerValue} ${empty ? styles.centerValueEmpty : ''}`}
          style={{ fontFamily: center.value.family, fontSize: center.value.size }}
          textAnchor="middle"
          y={center.top + center.value.size * 0.84}
        >
          {center.value.text}
        </text>
      )}
      {center.lines.map((line, index) => {
        const y = center.top + valueHeight + (index + 1) * center.lineHeight - 3;

        if (line.kind === 'text') {
          return (
            <text className={styles.centerLine} key={index} textAnchor="middle" y={y}>
              {line.text}
            </text>
          );
        }

        if (line.kind === 'warn') {
          return (
            <text className={styles.centerWarn} key={index} textAnchor="middle" y={y}>
              <tspan className={styles.warnGlyph}>{`${line.glyph} `}</tspan>
              {line.text}
            </text>
          );
        }

        return (
          <text className={styles.centerLine} key={index} textAnchor="middle" y={y}>
            <tspan fill={INTENT_TOKENS[line.intent]}>{`${line.glyph} `}</tspan>
            <tspan className={styles.deltaNumber}>{line.text}</tspan>
            {line.label && <tspan className={styles.deltaLabel}>{` ${line.label}`}</tspan>}
          </text>
        );
      })}
    </g>
  );
}
