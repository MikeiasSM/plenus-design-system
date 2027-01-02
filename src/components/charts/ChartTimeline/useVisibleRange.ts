import { useMemo, useState } from 'react';
import { clampRange, type NumericRange, type RangeLimits } from '../core/rangeView';
import type { ChartTimelineScale, ChartTimelineVisibleRange } from './ChartTimeline';
import { HOUR_MS, toPosition } from './timelineTime';

const DAY_MS = 24 * HOUR_MS;

interface VisibleRangeOptions {
  defaultVisibleRange: ChartTimelineVisibleRange | null | undefined;
  domain: readonly [number, number];
  minVisibleRange: number | undefined;
  onVisibleRangeChange: ((range: ChartTimelineVisibleRange | null) => void) | undefined;
  scale: ChartTimelineScale;
  visibleRange: ChartTimelineVisibleRange | null | undefined;
}

export function useVisibleRange({
  defaultVisibleRange,
  domain,
  minVisibleRange,
  onVisibleRangeChange,
  scale,
  visibleRange,
}: VisibleRangeOptions) {
  const [own, setOwn] = useState(defaultVisibleRange ?? null);
  const given = visibleRange === undefined ? own : visibleRange;
  const start = given ? toPosition(given.start, scale) : Number.NaN;
  const [min, max] = domain;
  const givenEnd = given ? toPosition(given.end, scale) : Number.NaN;
  // Em horas do dia, o fim antes do início cruza a meia-noite, como nos intervalos.
  const end = scale === 'dayHours' && givenEnd < start ? Math.min(givenEnd + 24, max) : givenEnd;
  const minSpan = minVisibleRange ?? (scale === 'calendar' ? DAY_MS : 1);
  const limits = useMemo<RangeLimits>(() => ({ domain: { end: max, start: min }, minSpan }), [max, min, minSpan]);
  const view = useMemo(() => clampRange({ end, start }, limits), [end, limits, start]);

  function change(range: NumericRange | null) {
    const next =
      range && scale === 'calendar' ? { end: new Date(range.end), start: new Date(range.start) } : (range ?? null);

    if (visibleRange === undefined) {
      setOwn(next);
    }

    onVisibleRangeChange?.(next);
  }

  return { change, limits, view };
}
