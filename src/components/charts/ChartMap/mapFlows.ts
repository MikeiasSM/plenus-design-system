import type { SeriesAppearance } from '../palette';
import type { Point } from './polylabel';

/** Rota entre dois marcadores, pelos `id` deles. */
export interface ChartMapFlow {
  source: string;
  target: string;
  /** Medida da rota. Nula, não finita ou negativa é "sem dado". */
  value?: number | null;
}

/** Série de rotas: o nome na legenda, a cor e as ligações. */
export interface ChartMapFlowSeries extends SeriesAppearance {
  /** Aceito por `hidden`, `defaultHidden` e `onHiddenChange`. */
  id: string;
  label: string;
  links: readonly ChartMapFlow[];
}

/** Rota sob o ponteiro ou clicada. */
export interface ChartMapFlowEvent extends ChartMapFlow {
  /** `id` da série. */
  series: string;
}

export interface FlowRoute {
  key: string;
  seriesIndex: number;
  source: string;
  target: string;
  value: number | null;
}

export interface FlowScale {
  hasValues: boolean;
  maximum: number;
  minimum: number;
}

export interface FlowGeometry {
  /** Triângulo da seta, quando há. */
  arrow: string | null;
  /** A curva inteira, de um marcador ao outro, para o ponteiro e o foco: a linha para na base da seta. */
  hit: string;
  /** O meio visível da curva. */
  middle: Point;
  path: string;
}

export interface FlowEnd {
  radius: number;
  x: number;
  y: number;
}

export interface FlowShape {
  arrow: 'end' | 'middle' | 'none';
  /** 0 é reta. */
  curvature: number;
  /** Deslocamento lateral, em px, à esquerda do sentido do percurso. */
  offset: number;
  width: number;
}

/** Traço das rotas sem medida e de `flowWidth="uniform"`, em px. */
const UNIFORM_WIDTH = 2.5;
/** Quanto a curvatura cresce a cada rota repetida no mesmo par e sentido. */
const LANE_BEND = 0.18;
const LANE_GAP = 2;
const REVERSE_GAP = 3;
/** Folga entre o marcador e a ponta da rota. */
const MARKER_GAP = 2;
const MIN_LENGTH = 2;

/** Rotas entre ids existentes e distintos. Os ids citados sem marcador voltam em `missing`. */
export function flowRoutes(series: readonly ChartMapFlowSeries[], ids: ReadonlySet<string>) {
  const missing = new Set<string>();
  const routes: FlowRoute[] = [];

  series.forEach(({ links }, seriesIndex) =>
    links.forEach(({ source, target, value }, linkIndex) => {
      const unknown = [source, target].filter((id) => !ids.has(id));
      unknown.forEach((id) => missing.add(id));

      if (unknown.length === 0 && source !== target) {
        routes.push({
          key: `flow:${seriesIndex}:${linkIndex}`,
          seriesIndex,
          source,
          target,
          value: typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null,
        });
      }
    }),
  );

  return { missing: [...missing], routes };
}

export function flowScale(routes: readonly FlowRoute[]): FlowScale {
  const values = routes.flatMap((route) => route.value ?? []);
  const maximum = values.reduce((most, value) => Math.max(most, value), 0);

  return {
    hasValues: values.length > 0,
    maximum,
    minimum: values.reduce((least, value) => Math.min(least, value), maximum),
  };
}

/** Espessura linear a partir de zero até `widest` no maior valor, com `narrowest` de piso. */
export function flowStrokeWidth(
  value: number | null,
  { maximum }: FlowScale,
  mode: 'value' | 'uniform',
  narrowest: number,
  widest: number,
) {
  if (mode === 'uniform' || value === null) {
    return Math.max(narrowest, Math.min(UNIFORM_WIDTH, widest));
  }

  return maximum > 0 ? Math.max(narrowest, (value / maximum) * widest) : narrowest;
}

/** Posição do valor entre o menor e o maior, de 0 a 1, para a rampa de cor. */
export function flowPosition(value: number, { maximum, minimum }: FlowScale) {
  return maximum === minimum ? 1 : (value - minimum) / (maximum - minimum);
}

/**
 * Curvatura e deslocamento de cada rota. A volta curva para o outro lado porque a normal acompanha o sentido; rotas
 * repetidas no mesmo par e sentido abrem curvas próprias e, em linha reta, ficam paralelas.
 */
export function flowLanes(
  routes: readonly { source: string; target: string; width: number }[],
  curvature: number,
  widest: number,
) {
  const pairOf = (source: string, target: string) => JSON.stringify([source, target]);
  const pairs = new Set(routes.map((route) => pairOf(route.source, route.target)));
  const taken = new Map<string, number>();
  const bend = Math.min(Math.max(curvature, 0), 1);

  return routes.map(({ source, target, width }) => {
    const pair = pairOf(source, target);
    const lane = taken.get(pair) ?? 0;
    taken.set(pair, lane + 1);

    if (bend > 0) {
      return { curvature: bend + lane * LANE_BEND, offset: 0 };
    }

    const reverse = pairs.has(pairOf(target, source)) ? width / 2 + REVERSE_GAP : 0;

    return { curvature: 0, offset: reverse + lane * (widest + LANE_GAP) };
  });
}

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Limite, em `t`, onde `inside` deixa de valer, entre `from` (dentro) e `to` (fora). */
function boundary(inside: (t: number) => boolean, from: number, to: number) {
  let [near, far] = [from, to];

  for (let step = 0; step < 24; step += 1) {
    const middle = (near + far) / 2;

    if (inside(middle)) {
      near = middle;
    } else {
      far = middle;
    }
  }

  return far;
}

const format = ([x, y]: Point) => `${Math.round(x * 100) / 100},${Math.round(y * 100) / 100}`;

/**
 * Curva quadrática entre dois marcadores, cortada na borda de cada um e encurtada para a ponta da seta. `null` quando os
 * marcadores se sobrepõem e não sobra traço.
 */
export function flowGeometry(from: FlowEnd, to: FlowEnd, shape: FlowShape): FlowGeometry | null {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy);

  if (!Number.isFinite(length) || length === 0) {
    return null;
  }

  const [nx, ny] = [dy / length, -dx / length];
  const p0: Point = [from.x + nx * shape.offset, from.y + ny * shape.offset];
  const p2: Point = [to.x + nx * shape.offset, to.y + ny * shape.offset];
  const bulge = length * shape.curvature * 0.5;
  const p1: Point = [(p0[0] + p2[0]) / 2 + nx * bulge, (p0[1] + p2[1]) / 2 + ny * bulge];
  const at = (t: number) => between(between(p0, p1, t), between(p1, p2, t), t);
  /** Controle do trecho entre `a` e `b` da mesma curva. */
  const control = (a: number, b: number) => between(between(p0, p1, a), between(p1, p2, a), b);

  const inStart = (t: number) => distance(at(t), [from.x, from.y]) <= from.radius + MARKER_GAP;
  const inEnd = (t: number) => distance(at(t), [to.x, to.y]) <= to.radius + MARKER_GAP;

  if (inStart(1) || inEnd(0)) {
    return null;
  }

  const start = inStart(0) ? boundary(inStart, 0, 1) : 0;
  const end = inEnd(1) ? boundary(inEnd, 1, 0) : 1;

  if (end <= start || distance(at(start), at(end)) < MIN_LENGTH) {
    return null;
  }

  const middle = at((start + end) / 2);
  let lineEnd = end;
  let arrow: string | null = null;

  if (shape.arrow !== 'none') {
    const size = Math.max(8, shape.width * 1.4 + 5);
    const tipAt = shape.arrow === 'end' ? end : (start + end) / 2;
    const tip = at(tipAt);
    const close = (t: number) => distance(at(t), tip) < size;
    const baseAt = close(start) ? start : boundary(close, tipAt, start);
    const [bx, by] = at(baseAt);
    const span = Math.hypot(tip[0] - bx, tip[1] - by) || 1;
    const [ux, uy] = [(tip[0] - bx) / span, (tip[1] - by) / span];
    const base: Point = [tip[0] - ux * size, tip[1] - uy * size];
    const half = size * 0.55;

    arrow = `M${format(tip)}L${format([base[0] - uy * half, base[1] + ux * half])}L${format([
      base[0] + uy * half,
      base[1] - ux * half,
    ])}Z`;

    if (shape.arrow === 'end') {
      lineEnd = baseAt;
    }
  }

  return {
    arrow,
    hit: `M${format(at(start))}Q${format(control(start, end))} ${format(at(end))}`,
    middle,
    path: `M${format(at(start))}Q${format(control(start, lineEnd))} ${format(at(lineEnd))}`,
  };
}
