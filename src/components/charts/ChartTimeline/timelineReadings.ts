import { group as groupBy } from 'd3-array';
import { formatNumber } from '../../../utils/formatters/formatNumber';
import type { ChartGaugeSegment } from '../ChartGauge';
import { isNumber, segmentIndexFor } from '../ChartGauge/gaugeScale';
import type {
  ChartTimelineReading,
  ChartTimelineScale,
  ChartTimelineSegment,
  ChartTimelineSeries,
  ChartTimelineTime,
} from './ChartTimeline';
import { toPosition } from './timelineTime';

const UNBOUNDED = { max: Number.POSITIVE_INFINITY, min: Number.NEGATIVE_INFINITY };

const formatReadingValue = (value: number) => formatNumber(value);

interface ThresholdNameOptions {
  format?: (value: number) => string;
  ranges?: boolean;
}

/** Faixas que avançam sobre a anterior, com os limites de cada uma: a regra do `ChartGauge`. */
function validThresholds(thresholds: readonly ChartGaugeSegment[]) {
  let from = Number.NEGATIVE_INFINITY;

  return thresholds.flatMap((threshold, index) => {
    const to = threshold.to ?? Number.POSITIVE_INFINITY;

    if (!(to > from)) {
      return [];
    }

    const valid = { from, index, threshold, to };
    from = to;

    return [valid];
  });
}

/** A última faixa com `to` inclui o próprio limite, por não haver faixa acima dele. */
function rangeName(from: number, to: number, last: boolean, format: (value: number) => string) {
  const hasFrom = Number.isFinite(from);

  if (!Number.isFinite(to)) {
    return hasFrom ? `${format(from)} ou mais` : undefined;
  }

  if (!hasFrom) {
    return `${last ? 'até' : 'abaixo de'} ${format(to)}`;
  }

  return `${format(from)} ${last ? 'até' : 'até antes de'} ${format(to)}`;
}

/** Nome de cada faixa, na ordem de `thresholds`. */
export function thresholdNames(
  thresholds: readonly ChartGaugeSegment[],
  { format = formatReadingValue, ranges = true }: ThresholdNameOptions = {},
) {
  const names = thresholds.map((threshold) => threshold.label ?? '');
  const valid = validThresholds(thresholds);
  const labels = valid.map(({ threshold }) => threshold.label);

  valid.forEach(({ from, index, threshold, to }, position) => {
    const { label } = threshold;
    const repeated = labels.indexOf(label) !== labels.lastIndexOf(label);

    if (label && !ranges && !repeated) {
      return;
    }

    const range = rangeName(from, to, position === valid.length - 1, format);

    names[index] = [label, range].filter(Boolean).join(' · ') || 'Todos os valores';
  });

  return names;
}

/** As séries que saem das faixas, quando `series` não vem. */
export function thresholdSeries(
  thresholds: readonly ChartGaugeSegment[],
  options: ThresholdNameOptions = {},
): ChartTimelineSeries[] {
  const names = thresholdNames(thresholds, options);

  return validThresholds(thresholds).map(({ index, threshold: { color, intent } }) => ({
    label: names[index],
    ...(color !== undefined && { color }),
    ...(intent !== undefined && { intent }),
  }));
}

interface ReadingRun {
  band: number;
  end: ChartTimelineTime;
  high: number;
  low: number;
  start: ChartTimelineTime;
}

interface ReadingOptions {
  format?: (value: number) => string;
  merge: boolean;
  /** Nomes das faixas, na ordem de `thresholds`. */
  names: readonly string[];
  scale: ChartTimelineScale;
}

/**
 * Cada leitura vale até a seguinte da linha, e a última até `end`. Valor nulo, não finito ou sem faixa é lacuna.
 * Com `merge`, leituras seguidas da mesma faixa viram um intervalo.
 */
export function readingsToSegments(
  readings: readonly ChartTimelineReading[],
  end: ChartTimelineTime,
  thresholds: readonly ChartGaugeSegment[],
  { format = formatReadingValue, merge, names, scale }: ReadingOptions,
) {
  const timed = readings
    .map((reading) => ({ position: toPosition(reading.time, scale), reading }))
    .filter(({ position }) => Number.isFinite(position));
  const endPosition = toPosition(end, scale);
  const formatted = new Map<number, string>();
  const segments: ChartTimelineSegment[] = [];

  const text = (value: number) => {
    let result = formatted.get(value);

    if (result === undefined) {
      result = format(value);
      formatted.set(value, result);
    }

    return result;
  };

  for (const [row, rowReadings] of groupBy(timed, ({ reading }) => reading.row)) {
    // A ordenação é estável: no mesmo instante, a que veio depois fica por último e vale.
    rowReadings.sort((a, b) => a.position - b.position);

    let run: ReadingRun | undefined;

    const close = () => {
      if (run) {
        const { band, high, low } = run;

        segments.push({
          end: run.end,
          label: low === high ? `leitura ${text(low)}` : `leituras de ${text(low)} a ${text(high)}`,
          row,
          series: names[band],
          start: run.start,
        });
        run = undefined;
      }
    };

    for (let index = 0; index < rowReadings.length; index += 1) {
      const { position, reading } = rowReadings[index];
      const next = rowReadings[index + 1];

      if (next?.position === position) {
        continue;
      }

      const { value } = reading;
      const band = isNumber(value) ? segmentIndexFor(thresholds, value, UNBOUNDED, 1) : undefined;

      if (value === null || band === undefined || !((next ? next.position : endPosition) > position)) {
        close();
        continue;
      }

      const until = next ? next.reading.time : end;

      if (merge && run?.band === band) {
        run.end = until;
        run.low = Math.min(run.low, value);
        run.high = Math.max(run.high, value);
      } else {
        close();
        run = { band, end: until, high: value, low: value, start: reading.time };
      }
    }

    close();
  }

  return segments;
}
