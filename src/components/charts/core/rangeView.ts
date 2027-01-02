/** Intervalo na unidade do eixo. */
export interface NumericRange {
  end: number;
  start: number;
}

export interface RangeLimits {
  domain: NumericRange;
  /** Menor período; maior que o domínio, não há zoom. */
  minSpan: number;
}

/** Ordena, respeita o mínimo e o domínio. `null` é a vista inteira, também para valor não finito. */
export function clampRange(range: NumericRange, { domain, minSpan }: RangeLimits): NumericRange | null {
  const total = domain.end - domain.start;

  if (![range.start, range.end, total, minSpan, domain.start].every(Number.isFinite) || minSpan >= total) {
    return null;
  }

  const low = Math.min(range.start, range.end);
  const high = Math.max(range.start, range.end);
  const span = Math.max(high - low, minSpan);

  if (span <= 0 || span >= total) {
    return null;
  }

  const wanted = span === high - low ? low : (low + high - span) / 2;
  const start = Math.min(Math.max(wanted, domain.start), domain.end - span);

  return { end: start + span, start };
}

/** `factor` menor que 1 aproxima. A âncora fica no mesmo ponto do desenho. */
export function zoomRange(
  range: NumericRange,
  factor: number,
  anchor: number,
  limits: RangeLimits,
): NumericRange | null {
  const span = range.end - range.start;

  if (!(factor > 0) || !Number.isFinite(factor) || !(span > 0)) {
    return clampRange(range, limits);
  }

  const total = limits.domain.end - limits.domain.start;
  const next = Math.min(Math.max(span * factor, limits.minSpan), total);
  const at = Number.isFinite(anchor)
    ? Math.min(Math.max(anchor, range.start), range.end)
    : (range.start + range.end) / 2;
  const start = at - (at - range.start) * (next / span);

  return clampRange({ end: start + next, start }, limits);
}

export function panRange(range: NumericRange, delta: number, limits: RangeLimits): NumericRange | null {
  const shift = Number.isFinite(delta) ? delta : 0;

  return clampRange({ end: range.end + shift, start: range.start + shift }, limits);
}
