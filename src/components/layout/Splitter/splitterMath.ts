export type PanelSize = number | `${number}%`;

export interface ParsedSize {
  pct: boolean;
  value: number;
}

export interface SizeSpec {
  collapsedSize?: PanelSize;
  collapsible: boolean;
  maxSize?: PanelSize;
  minSize?: PanelSize;
}

export interface Limits {
  collapsed: number;
  collapsible: boolean;
  max: number;
  min: number;
}

/** Folga de arredondamento, em px, na comparação com o tamanho recolhido. */
const SLACK = 0.5;

export function parseSize(size: unknown): ParsedSize | null {
  if (typeof size === 'number') {
    return Number.isFinite(size) && size >= 0 ? { pct: false, value: size } : null;
  }

  if (typeof size !== 'string' || !/^\s*\d+(\.\d+)?%\s*$/.test(size)) {
    return null;
  }

  return { pct: true, value: Number.parseFloat(size) };
}

function toPixels(size: unknown, total: number, fallback: number) {
  const parsed = parseSize(size);

  if (!parsed) {
    return fallback;
  }

  return parsed.pct ? (parsed.value / 100) * total : parsed.value;
}

export function limitsOf(spec: SizeSpec, total: number): Limits {
  const collapsed = spec.collapsible ? toPixels(spec.collapsedSize, total, 0) : 0;
  const min = Math.max(toPixels(spec.minSize, total, 0), collapsed);

  return {
    collapsed,
    collapsible: spec.collapsible,
    max: Math.max(min, toPixels(spec.maxSize, total, total)),
    min,
  };
}

export function isCollapsed(limits: Limits, size: number) {
  return limits.collapsible && size <= limits.collapsed + SLACK;
}

/** Tamanho declarado de cada painel; quem não declara divide o percentual que falta. */
export function declaredSizes(defaults: readonly unknown[]): PanelSize[] {
  const parsed = defaults.map(parseSize);
  const missing = parsed.filter((size) => !size).length;
  const rest = 100 - parsed.reduce((sum, size) => sum + (size?.pct ? size.value : 0), 0);
  const share = (rest > 0 ? rest : 100) / (missing || 1);

  return parsed.map((size, index): PanelSize => (size ? (defaults[index] as PanelSize) : `${share}%`));
}

/** px é fixo; % divide o que sobra dos fixos, na proporção declarada. */
export function distribute(sizes: readonly PanelSize[], total: number) {
  const parsed = sizes.map((size) => parseSize(size) ?? { pct: false, value: 0 });
  const fixed = parsed.reduce((sum, size) => sum + (size.pct ? 0 : size.value), 0);
  const weights = parsed.reduce((sum, size) => sum + (size.pct ? size.value : 0), 0);
  const rest = Math.max(0, total - fixed);

  return parsed.map((size) => {
    if (size.pct) {
      return weights ? (size.value / weights) * rest : 0;
    }

    return weights ? size.value : fixed ? (size.value / fixed) * total : 0;
  });
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Acomoda os tamanhos no espaço: limites respeitados enquanto cabem, sem negativo nem estouro. */
export function fit(
  wanted: readonly number[],
  limits: readonly Limits[],
  percent: readonly boolean[],
  total: number,
  held: readonly boolean[] = [],
) {
  const collapsed = wanted.map((size, index) => held[index] || isCollapsed(limits[index], size));
  const low = limits.map((limit, index) => (collapsed[index] ? limit.collapsed : limit.min));
  const high = limits.map((limit, index) => (collapsed[index] ? limit.collapsed : limit.max));
  const floor = sum(low);

  if (floor >= total) {
    return low.map((size) => (floor ? (size * total) / floor : 0));
  }

  const sizes = wanted.map((size, index) => clamp(size, low[index], high[index]));

  for (const group of [true, false]) {
    for (let pass = 0; pass < sizes.length; pass += 1) {
      const diff = total - sum(sizes);
      const open = sizes
        .map((_, index) => index)
        .filter(
          (index) => percent[index] === group && (diff > 0 ? sizes[index] < high[index] : sizes[index] > low[index]),
        );

      if (Math.abs(diff) < 0.01 || !open.length) {
        break;
      }

      const weight = sum(open.map((index) => sizes[index]));

      for (const index of open) {
        const share = weight ? sizes[index] / weight : 1 / open.length;
        sizes[index] = clamp(sizes[index] + diff * share, low[index], high[index]);
      }
    }
  }

  const left = total - sum(sizes);

  // Os máximos não preenchem o espaço: o que sobra vai ao último painel aberto.
  if (left > 0.01) {
    const last = collapsed.lastIndexOf(false);
    sizes[last < 0 ? sizes.length - 1 : last] += left;
  }

  return sizes;
}

/** Move a divisória `index` para que o painel anterior meça `target`; só os dois vizinhos mudam. */
export function moveSeparator(origin: readonly number[], limits: readonly Limits[], index: number, target: number) {
  const pair = origin[index] + origin[index + 1];
  const before = limits[index];
  const after = limits[index + 1];
  const low = Math.max(before.min, pair - after.max);
  const high = Math.min(before.max, pair - after.min);
  let size: number;

  // Passou da metade do caminho até o mínimo: recolhe.
  if (before.collapsible && target < (before.collapsed + before.min) / 2) {
    size = before.collapsed;
  } else if (after.collapsible && pair - target < (after.collapsed + after.min) / 2) {
    size = pair - after.collapsed;
  } else if (low > high) {
    return [...origin];
  } else {
    size = clamp(target, low, high);
  }

  const next = [...origin];
  next[index] = size;
  next[index + 1] = pair - size;

  return next;
}

/** A divisória `index` depois de uma seta: para no mínimo e no máximo, e sai do recolhido direto para o mínimo. */
export function stepSeparator(sizes: readonly number[], limits: readonly Limits[], index: number, delta: number) {
  const pair = sizes[index] + sizes[index + 1];
  const before = limits[index];
  const after = limits[index + 1];
  const beforeCollapsed = isCollapsed(before, sizes[index]);
  const afterCollapsed = isCollapsed(after, sizes[index + 1]);

  if ((beforeCollapsed && delta < 0) || (afterCollapsed && delta > 0)) {
    return [...sizes];
  }

  let target = sizes[index] + delta;

  if (beforeCollapsed) {
    target = Math.max(before.min, target);
  } else if (afterCollapsed) {
    target = pair - Math.max(after.min, sizes[index + 1] - delta);
  }

  const low = Math.max(before.min, pair - after.max);
  const high = Math.min(before.max, pair - after.min);

  if (low > high) {
    return [...sizes];
  }

  const next = [...sizes];
  next[index] = clamp(target, low, high);
  next[index + 1] = pair - next[index];

  // Já no limite ou fora dele, a seta não anda para o lado contrário.
  return (next[index] - sizes[index]) * delta > 0 ? next : [...sizes];
}

const round = (value: number) => Math.round(value * 100) / 100;

/** O valor de um painel recolhido: o próprio `collapsedSize`, que vale o recolhido em qualquer largura, ou zero. */
export function isCollapsedValue(spec: SizeSpec, value: PanelSize) {
  const size = parseSize(value);
  const rest = parseSize(spec.collapsedSize);

  return (
    spec.collapsible && !!size && (size.value === 0 || (!!rest && rest.pct === size.pct && rest.value === size.value))
  );
}

/** Cada painel volta na unidade em que foi declarado; o recolhido, no próprio `collapsedSize`. */
export function toDeclaredUnits(
  sizes: readonly number[],
  declared: readonly PanelSize[],
  limits: readonly Limits[] = [],
  specs: readonly Pick<SizeSpec, 'collapsedSize'>[] = [],
): PanelSize[] {
  const resting = sizes.map((size, index) => {
    const rest = specs[index]?.collapsedSize;
    return rest !== undefined && parseSize(rest)?.value && isCollapsed(limits[index], size) ? rest : null;
  });
  const percent = declared.map((size, index) => resting[index] === null && (parseSize(size)?.pct ?? false));
  const pool = sum(sizes.filter((_, index) => percent[index]));

  return sizes.map(
    (size, index): PanelSize =>
      resting[index] ?? (percent[index] ? `${round(pool ? (size / pool) * 100 : 0)}%` : round(Math.max(0, size))),
  );
}
