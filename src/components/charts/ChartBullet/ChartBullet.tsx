import { useEffect, useId, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import { ChartTooltip } from '../ChartTooltip';
import {
  ChartLegend,
  chartHeight,
  chartRoot,
  measureLabel,
  useChartMetrics,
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
import { INTENT_TOKENS, resolveSeriesColors, type SeriesIntent } from '../palette';
import { formatNumber } from '../../../utils/formatters';
import type {
  ChartGaugeDelta,
  ChartGaugeIndicator,
  ChartGaugeScaleLabels,
  ChartGaugeSegment,
  ChartGaugeSegmentStyle,
  ChartGaugeSegmentUnit,
  ChartGaugeSize,
  ChartGaugeTarget,
  ChartGaugeTicks,
  ChartGaugeValueDisplay,
} from '../ChartGauge';
import {
  formatShown,
  gaugeCenter,
  gaugeReading,
  gaugeValueText,
  segmentName,
  valueTooltip,
  type GaugeStatus,
  type GaugeTooltip,
} from '../ChartGauge/gaugeReading';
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
} from '../ChartGauge/gaugeScale';
import { bandLegendText, bandPartName, bandTooltip, targetPartName, targetTooltip } from './bulletReading';
import { bulletLayout, bulletPoint, bulletRect, type BulletPlaced } from './bulletLayout';
import chartStyles from '../core/Chart.module.css';
import styles from './ChartBullet.module.css';

/** Direção da barra: da esquerda para a direita ou de baixo para cima. */
export type ChartBulletOrientation = 'horizontal' | 'vertical';

/** Lado da linha de faixas: `start` é acima na horizontal e à esquerda na vertical; `end`, abaixo e à direita. */
export type ChartBulletRimPosition = 'start' | 'end';

/** A parte do medidor sob o ponteiro, o foco ou a entrada da legenda. */
export type ChartBulletPart =
  /** A barra, o ponteiro ou o número, com o valor real. */
  | { kind: 'value'; value: number }
  /** Uma faixa: `index` é a posição em `segments`, e `current` diz se o valor está nela. */
  | { kind: 'segment'; index: number; label?: string; from: number; to: number; current: boolean }
  /** A marca da meta. */
  | { kind: 'target'; label?: string; value: number };

export interface ChartBulletProps extends ChartRootProps {
  /** Cor de destaque da paleta. */
  accent?: string;
  /** Troca a frase montada do `aria-valuetext`. */
  ariaValueText?: string;
  /** Cor da barra. Vence `intent`, inclusive `segment`. */
  color?: string;
  /** Variação mostrada ao lado do valor. */
  delta?: ChartGaugeDelta;
  /** Texto quando não há valor. */
  emptyMessage?: string;
  /** Formato exato do balão e, na leitura contra a meta, do `aria-valuetext`. */
  formatTooltipValue?: (value: number) => string;
  /** Formato do número, da escala e da meta. */
  formatValue?: (value: number) => string;
  /** Altura do desenho. Na horizontal, sem ela, vem do conteúdo; na vertical o padrão é 260. */
  height?: ChartHeight;
  /** Como o valor é marcado. O padrão é `fill`, ou `needle` quando `min` é maior que 0. */
  indicator?: ChartGaugeIndicator;
  /** Cor da barra por intenção. `segment` segue a cor da faixa do valor; `color` vence. */
  intent?: SeriesIntent | 'segment';
  /** Lado da legenda; sem ele, embaixo. `none` esconde sempre. */
  legend?: ChartLegendPosition;
  /** Alinhamento da legenda em cima ou embaixo. */
  legendAlign?: ChartLegendAlign;
  /** Mostra o trilho pulsando, sem faixas nem meta, e guarda o lugar delas quando já informadas. */
  loading?: boolean;
  /** Fim da escala. Omitido com meta, vai a 120% dela. */
  max?: number;
  /** Início da escala. */
  min?: number;
  /** Parte sob o ponteiro, o foco ou a entrada da legenda; `null` ao sair. */
  onHover?: (part: ChartBulletPart | null) => void;
  /** Clique numa parte. Com ele, o papel passa de `meter` a `group` e as partes viram botões percorridos pelas setas. */
  onMarkClick?: (part: ChartBulletPart) => void;
  /** De onde a barra parte. Sem ele, o zero quando a escala o cruza; senão, `min`. */
  origin?: number;
  /** Direção da barra. */
  orientation?: ChartBulletOrientation;
  /** Lado da linha de faixas no `segmentStyle` `rim`; o padrão é `end`. */
  rimPosition?: ChartBulletRimPosition;
  /** Rótulos da escala: nenhum, as pontas ou as marcas. */
  scaleLabels?: ChartGaugeScaleLabels;
  /** Como as faixas aparecem. O padrão é `rim`, uma linha fina ao lado da barra. */
  segmentStyle?: ChartGaugeSegmentStyle;
  /** Unidade do `to` das faixas: a do valor ou fração da meta. */
  segmentUnit?: ChartGaugeSegmentUnit;
  /** Faixas de significado, em ordem crescente. */
  segments?: readonly ChartGaugeSegment[];
  /** Quando a legenda aparece. O padrão é `visible` quando `legend` é informado, senão `hidden`. */
  showLegend?: MarkVisibility;
  /** Quando os nomes das faixas aparecem no desenho. */
  showSegmentLabels?: MarkVisibility;
  /** Balão da parte sob o ponteiro ou o foco. */
  showTooltip?: boolean;
  /** O número acima da barra. */
  showValue?: boolean;
  /** `compact` dispensa marcas, rótulos, nomes de faixa e variação. */
  size?: ChartGaugeSize;
  /** Meta, marcada por um traço. */
  target?: ChartGaugeTarget;
  /** Espessura da barra, em pixels. O padrão é 18; no compacto, até 12. */
  thickness?: number;
  /** Quantidade de divisões da escala. */
  tickCount?: number;
  /** Marcas da escala. */
  ticks?: ChartGaugeTicks;
  /** Nome da medida. */
  title: string;
  /** Raio das pontas, limitado a metade da espessura. Sem valor, o token de raio pequeno. */
  trackRadius?: number;
  /** `null` é sem dado. */
  value: number | null;
  /** Texto ao lado do número. Sem ele, na leitura contra a meta, a outra leitura. */
  valueLabel?: string;
  /** Mostra o valor no seu formato ou em percentual da meta. */
  valueDisplay?: ChartGaugeValueDisplay;
}

type PartKey = number | 'value' | 'target';

const COMPACT_MAX_THICKNESS = 12;
const VERTICAL_HEIGHT = 260;
const LATERAL_MIN_WIDTH = 360;
const TRACK_INSET = 0.28;
const LOADING_TEXT = 'Carregando…';
const NO_TOOLTIP: GaugeTooltip = { rows: [] };

/**
 * Medidor reto de uma medida por componente: onde o valor cai numa escala com faixas de significado e quanto falta
 * para a meta. Várias medidas são composição do produto.
 */
export function ChartBullet({
  accent,
  ariaValueText,
  color,
  delta,
  emptyMessage = 'Sem dados no período',
  formatTooltipValue,
  formatValue = formatNumber,
  height,
  indicator,
  intent,
  legend,
  legendAlign,
  loading = false,
  max,
  min,
  onHover,
  onMarkClick,
  orientation = 'horizontal',
  origin,
  rimPosition = 'end',
  scaleLabels = 'minMax',
  segmentStyle = 'rim',
  segmentUnit = 'value',
  segments = [],
  showLegend,
  showSegmentLabels = 'hidden',
  showTooltip = true,
  showValue = true,
  size = 'default',
  target,
  thickness = 18,
  tickCount = 5,
  ticks = 'hidden',
  title,
  trackRadius,
  value,
  valueDisplay = 'value',
  valueLabel,
  ...root
}: ChartBulletProps) {
  const compact = size === 'compact';
  const horizontal = orientation === 'horizontal';
  const { font, height: measuredHeight, radius: tokenRadius, ref, width } = useChartMetrics();
  const body = useChartMetrics();
  const touch = useTouchPin();
  const { fillHeight, value: askedHeight } = chartHeight(height ?? (horizontal ? 0 : VERTICAL_HEIGHT), measuredHeight);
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
  const fraction = (at: number) => (clampToDomain(at, domain) - domain.min) / (domain.max - domain.min);

  const currentIndex = measured === null ? undefined : segmentIndexFor(segments, measured, domain, unit);
  const currentDefinition = currentIndex === undefined ? undefined : segments[currentIndex];
  const currentBand = bands.find((band) => band.index === currentIndex);
  const segmentColor = currentIndex === undefined ? undefined : resolveSeriesColors(segments, { accent })[currentIndex];
  const barColor =
    color ??
    (intent === 'segment' ? segmentColor : undefined) ??
    resolveSeriesColors([{ intent: intent === 'segment' ? undefined : intent }], { accent })[0];

  const settledTarget = target && isNumber(target.value) ? target : undefined;
  const shownTarget = loading ? undefined : settledTarget;
  const drawn = !loading && bands.length > 0;
  const rimSpace = segmentStyle === 'rim' && bands.length > 0;
  const rim = rimSpace && drawn;
  const trackBands = segmentStyle === 'track' && drawn;
  const mode = indicator ?? (domain.min > 0 ? 'needle' : 'fill');
  const showFill = status === 'value' && mode !== 'needle';
  const needleSpace = mode !== 'fill';
  const needle = needleSpace && status === 'value';
  const barThickness = compact ? Math.min(thickness, COMPACT_MAX_THICKNESS) : thickness;
  const scaleMode = compact ? 'hidden' : scaleLabels;
  const tickMode = compact ? 'hidden' : ticks;
  const nameMode = compact ? 'hidden' : showSegmentLabels;
  const majors = majorTicks(domain, tickCount, reading.showsPercent ? base : null);
  const scaleValues =
    scaleMode === 'ticks'
      ? tickLabelPriority(majors, base).map((index) => majors[index])
      : scaleMode === 'minMax'
        ? [domain.min, domain.max]
        : [];
  const head = gaugeCenter({
    centerLabel: valueLabel,
    compact,
    delta,
    domain,
    emptyMessage,
    reading,
    showCenter: showValue,
    status: loading ? 'value' : status,
    value: isNumber(value) ? value : (base ?? domain.max),
  });

  const valueText =
    measured === null
      ? undefined
      : (ariaValueText ??
        gaugeValueText({ delta, domain, reading, segment: currentDefinition, target, value: measured }));
  const interactive = onMarkClick !== undefined && measured !== null;

  const parts: PartKey[] =
    measured === null
      ? []
      : [
          'value',
          ...(rim || trackBands ? bands.map((band) => band.index!) : []),
          ...(shownTarget ? (['target'] as const) : []),
        ];

  function partOf(key: PartKey): ChartBulletPart | null {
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
    linear: orientation,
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
        color: barColor,
        delta,
        domain,
        reading,
        segment: currentBand,
        segmentLabel: currentDefinition?.label,
        target,
        title,
        value: measured,
      });
    }

    const segment = bands.find((band) => band.index === hovered);

    return segment
      ? bandTooltip({
          current: currentBand,
          reading,
          segment,
          target: shownTarget,
          value: measured,
        })
      : NO_TOOLTIP;
  }

  const partClass = (key: PartKey) =>
    `${styles.part} ${hovered === key ? styles.hot : hovered !== null ? styles.dimmed : ''}`;
  const hover = (key: PartKey) => ({
    'data-part': key,
    onMouseEnter: () => highlight(key),
    onMouseLeave: (event: MouseEvent<SVGElement>) => leave(key, event),
  });
  const partText = (key: PartKey) => ({
    ...hover(key),
    'data-mark': interactive && parts.includes(key) ? `0:${parts.indexOf(key)}` : undefined,
  });
  const groupProps = {
    ...marks.groupProps,
    onBlur: (event: FocusEvent<SVGElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        marks.groupProps.onBlur?.();
      }
    },
  };
  const button = (key: PartKey) => {
    if (!interactive) {
      return {};
    }

    return { ...marks.markProps({ column: parts.indexOf(key), row: 0 }, styles.mark), 'aria-label': partName(key) };
  };

  function drawing(svgWidth: number, layout: ReturnType<typeof bulletLayout>, svgHeight: number) {
    const { bar } = layout;
    const corner = Math.max(0, Math.min(trackRadius ?? tokenRadius, barThickness / 2));
    const px = (pixels: number) => pixels / (bar.length || 1);
    const rimFrom = rimPosition === 'start' ? -bar.rimGap - bar.rimWidth : barThickness + bar.rimGap;
    const rimTo = rimFrom + bar.rimWidth;
    const rimStart = rimSpace && rimPosition === 'start' ? bar.rimGap + bar.rimWidth : 0;
    const rimEnd = rimSpace && rimPosition === 'end' ? bar.rimGap + bar.rimWidth : 0;
    const inset = trackBands ? Math.round(barThickness * TRACK_INSET) : 0;
    const from = fraction(start);
    const to = fraction(tweened);
    const low = Math.min(from, to);
    const high = Math.max(from, to);
    const area = (a: number, b: number, p: number, q: number) => bulletRect(bar, a, b, p, q);
    const separator = (band: (typeof bands)[number], p: number, q: number) => (
      <rect
        className={styles.separator}
        key={band.index}
        {...area(fraction(band.from) - px(1), fraction(band.from) + px(1), p, q)}
      />
    );
    const nativeTitle = (key: PartKey) => (showTooltip ? null : <title>{partName(key)}</title>);

    const targetMark = shownTarget && (
      <g className={partClass('target')}>
        <rect
          className={styles.targetOutline}
          rx={2}
          {...area(
            fraction(shownTarget.value) - px(2.5),
            fraction(shownTarget.value) + px(2.5),
            -bar.markOverflow - rimStart,
            barThickness + rimEnd + bar.markOverflow,
          )}
        />
        <rect
          className={styles.targetLine}
          rx={1}
          {...area(
            fraction(shownTarget.value) - px(1),
            fraction(shownTarget.value) + px(1),
            -bar.markOverflow - rimStart,
            barThickness + rimEnd + bar.markOverflow,
          )}
        />
      </g>
    );

    const tickPath = (at: number, length: number, className: string, key: string) => {
      const outward = horizontal
        ? barThickness + rimEnd + bar.markOverflow + 1
        : -rimStart - bar.markOverflow - (needleSpace ? 9 : 0) - 1;
      const [x1, y1] = bulletPoint(bar, at, outward);
      const [x2, y2] = bulletPoint(bar, at, outward + (horizontal ? length : -length));

      return <path className={className} d={`M${x1},${y1}L${x2},${y2}`} key={key} />;
    };

    const needleMark = () => {
      const [x, y] = bulletPoint(bar, to, -rimStart - 1);

      return (
        <g className={partClass('value')}>
          <path
            className={styles.needle}
            d={horizontal ? `M${x - 6},${y - 9}h12l-6,9z` : `M${x - 9},${y - 6}v12l9,-6z`}
          />
          <rect className={styles.targetOutline} {...area(to - px(2), to + px(2), -rimStart - 2, barThickness + 2)} />
          <rect className={styles.needle} {...area(to - px(1), to + px(1), -rimStart - 2, barThickness + 2)} />
        </g>
      );
    };

    const text = ({ anchor, text: content, x, y }: BulletPlaced, className: string) => (
      <text className={className} dominantBaseline="central" textAnchor={anchor} x={x} y={y}>
        {content}
      </text>
    );

    return (
      <svg
        aria-busy={status === 'loading' || undefined}
        aria-label={
          interactive
            ? `${title}: ${valueText}`
            : status === 'loading'
              ? `${title}: carregando`
              : status === 'empty'
                ? `${title}: ${emptyMessage.toLocaleLowerCase('pt-BR')}`
                : title
        }
        aria-valuemax={interactive || measured === null ? undefined : domain.max}
        aria-valuemin={interactive || measured === null ? undefined : domain.min}
        aria-valuenow={interactive || measured === null ? undefined : reached}
        aria-valuetext={interactive ? undefined : valueText}
        className={`${styles.canvas} ${chartStyles.canvas}`}
        height={svgHeight}
        role={measured === null ? 'img' : interactive ? 'group' : 'meter'}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        width={svgWidth}
      >
        <defs>
          <clipPath id={`${clipId}-track`}>
            <rect rx={corner} {...area(0, 1, 0, barThickness)} />
          </clipPath>
          <clipPath id={`${clipId}-rim`}>
            <rect rx={2} {...area(0, 1, rimFrom, rimTo)} />
          </clipPath>
        </defs>

        <g transform={`translate(0 ${Math.max(0, (svgHeight - layout.height) / 2)})`}>
          <g className={styles.marks}>
            <rect
              className={`${styles.track} ${status === 'loading' ? styles.loading : ''}`}
              rx={corner}
              {...area(0, 1, 0, barThickness)}
            />

            {trackBands && (
              <g clipPath={`url(#${clipId}-track)`}>
                {bands.map((band) => (
                  <g className={partClass(band.index!)} key={band.index}>
                    <rect
                      className={styles.band}
                      fill={band.color}
                      opacity={status !== 'value' ? 0.5 : showFill ? 0.32 : 1}
                      {...area(fraction(band.from), fraction(band.to), 0, barThickness)}
                    />
                  </g>
                ))}
                {bands.slice(1).map((band) => separator(band, 0, barThickness))}
              </g>
            )}

            {rim && (
              <g>
                {bands.map((band, order) => (
                  <g className={partClass(band.index!)} key={band.index}>
                    <rect
                      clipPath={`url(#${clipId}-rim)`}
                      fill={band.color}
                      opacity={status === 'value' ? 1 : 0.5}
                      {...area(fraction(band.from), fraction(band.to), rimFrom, rimTo)}
                    />
                    <rect
                      className={styles.grow}
                      fill={band.color}
                      rx={2}
                      {...area(
                        fraction(band.from) + (order ? px(1) : 0),
                        fraction(band.to) - px(1),
                        rimPosition === 'start' ? rimFrom - 3 : rimFrom,
                        rimPosition === 'start' ? rimTo : rimTo + 3,
                      )}
                    />
                  </g>
                ))}
                {bands.slice(1).map((band) => separator(band, rimFrom, rimTo))}
              </g>
            )}

            {status === 'value' && start > domain.min && start < domain.max && (
              <rect className={styles.origin} {...area(from - px(0.75), from + px(0.75), -2, barThickness + 2)} />
            )}

            <g className={partClass('value')}>
              {showFill && high - low > 1e-4 && (
                <rect
                  className={styles.bar}
                  fill={barColor}
                  rx={Math.max(0, Math.min(corner, (barThickness - 2 * inset) / 2))}
                  {...area(low, high, inset, barThickness - inset)}
                />
              )}
            </g>

            {tickMode !== 'hidden' && (
              <g>
                {tickMode === 'majorAndMinor' &&
                  majors
                    .slice(1)
                    .flatMap((major, index) =>
                      [1, 2, 3, 4].map((step) =>
                        tickPath(
                          fraction(majors[index] + (step * (major - majors[index])) / 5),
                          3,
                          styles.tickMinor,
                          `${index}-${step}`,
                        ),
                      ),
                    )}
                {majors.map((major, index) => tickPath(fraction(major), 6, styles.tickMajor, `${index}`))}
              </g>
            )}

            {layout.scale.map((label) => (
              <g key={`${label.x}-${label.y}`}>{text(label, styles.scaleLabel)}</g>
            ))}

            {needle && needleMark()}
            {targetMark}
          </g>

          <g {...(interactive ? groupProps : {})}>
            {status === 'value' && (
              <g className={styles.hits}>
                {(rim || trackBands) &&
                  bands.map((band) => (
                    <g key={band.index} {...hover(band.index!)} {...button(band.index!)}>
                      {nativeTitle(band.index!)}
                      <rect
                        {...(rim
                          ? area(
                              fraction(band.from),
                              fraction(band.to),
                              rimPosition === 'start' ? rimFrom - 10 : barThickness,
                              rimPosition === 'start' ? 0 : rimTo + 10,
                            )
                          : area(fraction(band.from), fraction(band.to), -4, barThickness + 4))}
                      />
                    </g>
                  ))}

                <g {...hover('value')} {...button('value')}>
                  {nativeTitle('value')}
                  {!trackBands && <rect {...area(0, 1, 0, barThickness)} />}
                  {trackBands && showFill && (
                    <rect
                      {...area(
                        Math.min(low, (low + high) / 2 - px(4)),
                        Math.max(high, (low + high) / 2 + px(4)),
                        inset - 1,
                        barThickness - inset + 1,
                      )}
                    />
                  )}
                  {needle && <rect {...area(to - px(8), to + px(8), -rimStart - 11, barThickness + 2)} />}
                </g>

                {shownTarget && (
                  <g {...hover('target')} {...button('target')}>
                    {nativeTitle('target')}
                    <rect
                      {...area(
                        fraction(shownTarget.value) - px(7),
                        fraction(shownTarget.value) + px(7),
                        -bar.markOverflow - rimStart - 2,
                        barThickness + rimEnd + bar.markOverflow + 2,
                      )}
                    />
                  </g>
                )}
              </g>
            )}

            {layout.head.length > 0 && (
              <g className={partClass('value')} key={`${status}-value`} {...partText('value')}>
                {layout.head.map(({ anchor, line, x, y }) => (
                  <text
                    className={
                      line.kind === 'value'
                        ? `${styles.value} ${status === 'empty' ? styles.valueEmpty : ''}`
                        : line.kind === 'warn'
                          ? styles.warn
                          : styles.line
                    }
                    key={line.kind}
                    style={line.kind === 'value' ? { fontFamily: font.headingFamily, fontSize: valueSize } : undefined}
                    textAnchor={anchor}
                    x={x}
                    y={y}
                  >
                    {line.kind === 'value' || line.kind === 'text' ? (
                      line.text
                    ) : line.kind === 'warn' ? (
                      <>
                        <tspan className={styles.warnGlyph}>{`${line.glyph} `}</tspan>
                        {line.text}
                      </>
                    ) : (
                      <>
                        <tspan fill={INTENT_TOKENS[line.intent]}>{`${line.glyph} `}</tspan>
                        <tspan className={styles.deltaNumber}>{line.text}</tspan>
                        {line.label && <tspan className={styles.deltaLabel}>{` ${line.label}`}</tspan>}
                      </>
                    )}
                  </text>
                ))}
                {status === 'value' && (
                  <rect className={styles.headHit} height={layout.headHit.height} width={layout.headHit.width} />
                )}
              </g>
            )}

            {layout.names.map((label) => (
              <g className={partClass(label.index)} key={`${status}-${label.index}`} {...partText(label.index)}>
                {text(label, `${styles.segmentLabel} ${nameMode === 'onHover' ? styles.segmentLabelOnHover : ''}`)}
              </g>
            ))}

            {layout.target && (
              <g className={partClass('target')} key={`${status}-target`} {...partText('target')}>
                {text(layout.target, styles.targetLabel)}
              </g>
            )}
          </g>
        </g>
      </svg>
    );
  }

  const valueSize = font.centerSteps[compact ? 2 : 1].size;
  // Carregando, o desenho guarda o lugar do que vai chegar, para a altura e o trilho nao mudarem quando o valor chega.
  const settledLayout =
    width > 0
      ? bulletLayout({
          compact,
          fontSize: font.size,
          head,
          height: askedHeight,
          lineHeight: font.lineHeight,
          measure: (content, fontSize, weight) => measureLabel(content, { ...font, size: fontSize }, weight),
          names:
            nameMode === 'hidden'
              ? []
              : bands
                  .filter((band) => band.label)
                  .map((band) => ({
                    from: fraction(band.from),
                    index: band.index!,
                    text: band.label!,
                    to: fraction(band.to),
                  })),
          needle: needleSpace,
          orientation,
          rim: rimSpace ? rimPosition : null,
          scale: scaleValues.map((at) => ({ at: fraction(at), text: formatShown(reading, at) })),
          target:
            settledTarget && !compact
              ? {
                  at: fraction(settledTarget.value),
                  text: `${settledTarget.label || 'Meta'} ${formatValue(settledTarget.value)}`,
                }
              : null,
          thickness: barThickness,
          ticks: tickMode !== 'hidden',
          valueSize,
          width,
        })
      : null;
  const layout =
    settledLayout && loading
      ? {
          ...settledLayout,
          head: settledLayout.head
            .slice(0, measureLabel(LOADING_TEXT, font) <= width ? 1 : 0)
            .map((item) => ({ ...item, line: { kind: 'text' as const, text: LOADING_TEXT } })),
          names: [],
          target: null,
        }
      : settledLayout;
  const svgHeight = layout ? Math.max(layout.height, askedHeight) : askedHeight;

  const visibility = legend === 'none' ? 'hidden' : (showLegend ?? (legend ? 'visible' : 'hidden'));
  const side = legend && legend !== 'none' ? legend : 'bottom';
  const narrow = body.width > 0 && body.width < LATERAL_MIN_WIDTH;
  const position = narrow && (side === 'left' || side === 'right') ? 'bottom' : side;
  const lateral = position === 'left' || position === 'right';
  const openIndex = segmentIndexFor(segments, Number.POSITIVE_INFINITY, domain, unit);
  const legendView = visibility !== 'hidden' && bands.length > 0 && (
    <ChartLegend
      align={legendAlign}
      entries={bands.map((band, order) => ({
        active: hovered === band.index,
        color: band.color,
        label: segmentName(band),
        value: bandLegendText(reading, band, order === 0, band.index === openIndex),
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
  );
  const { figureProps, titleClassName } = chartRoot(root, {
    figure: [
      styles.figure,
      chartStyles.figure,
      fillHeight && chartStyles.figureFill,
      visibility === 'onHover' && styles.legendOnHover,
    ]
      .filter(Boolean)
      .join(' '),
    title: chartStyles.title,
  });

  return (
    <figure {...figureProps}>
      <figcaption className={titleClassName}>{title}</figcaption>

      <div className={`${chartStyles.body} ${lateral ? chartStyles.bodyRow : chartStyles.bodyColumn}`} ref={body.ref}>
        {(position === 'top' || position === 'left') && legendView}

        <div
          className={`${chartStyles.plot} ${fillHeight ? chartStyles.plotFill : ''}`}
          {...touch.props}
          ref={ref}
          style={fillHeight ? undefined : { minHeight: svgHeight }}
        >
          {!layout || svgHeight === 0 ? null : showTooltip ? (
            <ChartTooltip
              anchor={legendPointer ?? marks.tooltipAnchor}
              columns={[{ format: reading.formatExact }]}
              computed="none"
              {...tooltip()}
            >
              {drawing(width, layout, svgHeight)}
            </ChartTooltip>
          ) : (
            drawing(width, layout, svgHeight)
          )}
        </div>

        {(position === 'bottom' || position === 'right') && legendView}
      </div>
    </figure>
  );
}
