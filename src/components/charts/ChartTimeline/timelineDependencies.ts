import { bisectLeft, bisectRight, group, least, range as steps } from 'd3-array';
import { labelFontOf, measureLabel, type LabelFont } from '../core/measureText';
import type {
  ChartTimelineDependency,
  ChartTimelineDependencyHighlight,
  ChartTimelineDependencyType,
  ChartTimelineScale,
} from './ChartTimeline';
import { HOUR_MS } from './timelineTime';

export interface DependencyNode {
  end: number;
  key: string;
  label: string;
  milestone: boolean;
  row: string;
  start: number;
}

export interface ResolvedDependency {
  /** Quanto a sucessora está antes do permitido, na unidade do eixo; 0 quando não viola. */
  delay: number;
  from: DependencyNode;
  id: number;
  source: ChartTimelineDependency;
  to: DependencyNode;
  type: ChartTimelineDependencyType;
}

export type DependencyTarget = { kind: 'node'; key: string } | { kind: 'dependency'; id: number };

export interface Box {
  height: number;
  width: number;
  x: number;
  y: number;
}

/** `passable`: barra que a seta pode atravessar por trás, na vertical. */
export interface Obstacle extends Box {
  passable?: boolean;
}

/** Caixa de cada ponta no desenho; `group` quando o grupo está recolhido. */
export interface DependencyBox extends Box {
  group?: string;
  milestone: boolean;
}

export interface RouteOptions {
  boxes: ReadonlyMap<string, DependencyBox>;
  /** Fonte do aviso, para medir a etiqueta. */
  font?: LabelFont;
  /** Alturas livres entre as linhas. */
  lanes: readonly number[];
  /** Tudo de que a seta desvia: barras, marcos e nomes de marco. */
  obstacles: readonly Obstacle[];
  plot: { end: number; start: number };
  scale: ChartTimelineScale;
}

export interface DependencyPoint {
  x: number;
  y: number;
}

export interface DependencyRoute {
  dependency: ResolvedDependency;
  head: string;
  id: number;
  path: string;
  points: readonly DependencyPoint[];
}

/** Etiqueta da violação; `x` e `y` são o centro. */
export interface DependencyFlag {
  dependency: ResolvedDependency;
  height: number;
  id: number;
  label: string;
  width: number;
  x: number;
  y: number;
}

/** Folga do recorte além da área de dados: cabe a saída de uma barra encostada na borda. */
export const CLIP_MARGIN = 9;

const DAY_MS = 24 * HOUR_MS;
const EPSILON = 1e-6;

const TYPE_NAMES: Record<ChartTimelineDependencyType, string> = {
  'finish-to-finish': 'fim–fim',
  'finish-to-start': 'fim–início',
  'start-to-finish': 'início–fim',
  'start-to-start': 'início–início',
};

function sidesOf(type: ChartTimelineDependencyType) {
  return {
    from: type.startsWith('finish') ? 'end' : 'start',
    to: type.endsWith('finish') ? 'end' : 'start',
  } as const;
}

export function resolveDependencies(
  dependencies: readonly ChartTimelineDependency[],
  nodes: ReadonlyMap<string, DependencyNode>,
): ResolvedDependency[] {
  return dependencies.flatMap((source, id): ResolvedDependency[] => {
    const from = nodes.get(source.from);
    const to = nodes.get(source.to);

    if (!from || !to || source.from === source.to) {
      return [];
    }

    if (![from.start, from.end, to.start, to.end].every(Number.isFinite)) {
      return [];
    }

    const type = source.type ?? 'finish-to-start';
    const sides = sidesOf(type);
    const early = from[sides.from] - to[sides.to];

    return [{ delay: early > EPSILON ? early : 0, from, id, source, to, type }];
  });
}

export function dependencyPath(
  dependencies: readonly ResolvedDependency[],
  target: DependencyTarget | undefined,
  highlight: ChartTimelineDependencyHighlight,
): { dependencies: ReadonlySet<number>; nodes: ReadonlySet<string> } {
  const ids = new Set<number>();
  const nodes = new Set<string>();
  const path = { dependencies: ids, nodes };

  if (!target || highlight === 'none') {
    return path;
  }

  if (target.kind === 'dependency') {
    const found = dependencies.find((dependency) => dependency.id === target.id);

    if (found) {
      ids.add(found.id);
      nodes.add(found.from.key).add(found.to.key);
    }

    return path;
  }

  nodes.add(target.key);

  for (const [near, far] of [
    ['from', 'to'],
    ['to', 'from'],
  ] as const) {
    const queue = [target.key];
    const visited = new Set(queue);
    const linked = group(dependencies, (dependency) => dependency[near].key);

    for (let index = 0; index < queue.length; index += 1) {
      for (const dependency of linked.get(queue[index]) ?? []) {
        const next = dependency[far].key;
        ids.add(dependency.id);
        nodes.add(next);

        if (highlight === 'chain' && !visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
  }

  return path;
}

export function dependencyTypeName(type: ChartTimelineDependencyType) {
  return TYPE_NAMES[type];
}

function delayParts(delay: number, scale: ChartTimelineScale) {
  const ms = delay * (scale === 'dayHours' ? HOUR_MS : 1);

  if (scale === 'calendar' && ms >= DAY_MS) {
    return { days: Math.round(ms / DAY_MS), hours: 0, minutes: 0 };
  }

  const total = Math.max(Math.round(ms / 60_000), 1);

  return { days: 0, hours: Math.floor(total / 60), minutes: total % 60 };
}

export function formatDelay(delay: number, scale: ChartTimelineScale) {
  const { days, hours, minutes } = delayParts(delay, scale);

  if (days) {
    return `${days} d`;
  }

  return [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(' ');
}

const counted = (value: number, unit: string) => (value ? `${value} ${unit}${value === 1 ? '' : 's'}` : '');

export function describeDelay(delay: number, scale: ChartTimelineScale) {
  const { days, hours, minutes } = delayParts(delay, scale);

  if (days) {
    return counted(days, 'dia');
  }

  return [counted(hours, 'hora'), counted(minutes, 'minuto')].filter(Boolean).join(' e ');
}

const STUB = 8;
const ARRIVAL_STEP = 6;
const ARRIVAL_STEPS = 6;
const PORT_STEP = 8;
const HEAD = 6;
const COLUMN_OFFSETS = [7, 15];
const COLUMN_LIMIT = 10;
const COLUMN_REACH = 60;
const LANE_REACH = 40;
const NEAR_LANES = 6;
const DOUBLE_LANES = 3;
/** Pontos do maior caminho com um só corredor. */
const SIMPLE_POINTS = 6;
const SEGMENT_COST = 12;
const OBSTACLE_COST = 2000;
/** Passar por trás de uma barra, na vertical, sai mais barato que dar a volta no gráfico. */
const CROSSING_COST = 320;
const REVERSE_COST = 500;
const OVERLAP_COST = 260;
const OVERLAP_NEAR = 4;
const OVERLAP_MIN = 3;
const BUCKET = 64;
const FLAG_HEIGHT = 16;
const FLAG_PADDING = 12;
const FLAG_GAP = 2;
const FLAG_OFFSET = 4;
const FLAG_STEP = 6;

interface Segment {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

function fill<T>(buckets: Map<number, T[]>, from: number, to: number, value: T) {
  for (let bucket = from; bucket <= to; bucket += 1) {
    const list = buckets.get(bucket);

    if (list) {
      list.push(value);
    } else {
      buckets.set(bucket, [value]);
    }
  }
}

const bucketOf = (value: number) => Math.floor(value / BUCKET);

/** Obstáculos por faixa: o trecho vertical consulta a coluna dele, e o horizontal, a linha. */
function obstacleIndex(obstacles: readonly Obstacle[]) {
  const columns = new Map<number, Obstacle[]>();
  const bands = new Map<number, Obstacle[]>();

  for (const box of obstacles) {
    fill(columns, bucketOf(box.x), bucketOf(box.x + box.width), box);
    fill(bands, bucketOf(box.y), bucketOf(box.y + box.height), box);
  }

  return { bands, columns };
}

function hits({ x0, x1, y0, y1 }: Segment, box: Box) {
  return x1 > box.x && x0 < box.x + box.width && y1 > box.y && y0 < box.y + box.height;
}

/** As setas já traçadas, para a seguinte não correr por cima delas. */
function usedIndex() {
  const vertical = new Map<number, Segment[]>();
  const horizontal = new Map<number, Segment[]>();
  const slot = (value: number) => Math.floor(value / OVERLAP_NEAR);

  return {
    add(segment: Segment) {
      if (segment.x0 === segment.x1) {
        fill(vertical, slot(segment.x0), slot(segment.x0), segment);
      } else {
        fill(horizontal, slot(segment.y0), slot(segment.y0), segment);
      }
    },
    overlaps(segment: Segment) {
      const upright = segment.x0 === segment.x1;
      const buckets = upright ? vertical : horizontal;
      const across = upright ? segment.x0 : segment.y0;
      let count = 0;

      for (let bucket = slot(across) - 1; bucket <= slot(across) + 1; bucket += 1) {
        for (const other of buckets.get(bucket) ?? []) {
          const apart = Math.abs(across - (upright ? other.x0 : other.y0));
          const shared = upright
            ? Math.min(segment.y1, other.y1) - Math.max(segment.y0, other.y0)
            : Math.min(segment.x1, other.x1) - Math.max(segment.x0, other.x0);

          if (apart < OVERLAP_NEAR && shared > OVERLAP_MIN) {
            count += 1;
          }
        }
      }

      return count;
    },
  };
}

const segmentOf = (from: DependencyPoint, to: DependencyPoint): Segment => ({
  x0: Math.min(from.x, to.x),
  x1: Math.max(from.x, to.x),
  y0: Math.min(from.y, to.y),
  y1: Math.max(from.y, to.y),
});

/** Sem pontos repetidos nem quebras no meio de um trecho reto; o retorno sobre si mesmo fica, e custa caro. */
function simplify(points: readonly DependencyPoint[]) {
  const kept: DependencyPoint[] = [];

  for (const point of points) {
    const last = kept.at(-1);
    const before = kept.at(-2);

    if (last && last.x === point.x && last.y === point.y) {
      continue;
    }

    const straight =
      last &&
      before &&
      ((before.y === last.y && last.y === point.y && (last.x - before.x) * (point.x - last.x) > 0) ||
        (before.x === last.x && last.x === point.x && (last.y - before.y) * (point.y - last.y) > 0));

    if (straight) {
      kept.pop();
    }

    kept.push(point);
  }

  return kept;
}

interface Ends {
  a: DependencyPoint;
  b: DependencyPoint;
  /** Direção de saída e de chegada: 1 para a direita, -1 para a esquerda. */
  da: number;
  db: number;
  /** Fim do primeiro trecho e início do último. */
  exit: DependencyPoint;
  entry: DependencyPoint;
}

interface Scene {
  index: ReturnType<typeof obstacleIndex>;
  lanes: readonly number[];
  obstacles: readonly Obstacle[];
  plot: { end: number; start: number };
  used: ReturnType<typeof usedIndex>;
}

/** Colunas junto das pontas e das bordas dos obstáculos vizinhos, as mais livres e curtas primeiro. */
function columnsFor({ a, b, entry, exit }: Ends, { obstacles, plot }: Scene) {
  const top = Math.min(a.y, b.y);
  const bottom = Math.max(a.y, b.y);
  const left = Math.min(exit.x, entry.x);
  const right = Math.max(exit.x, entry.x);
  const between = obstacles.filter((box) => box.y > top && box.y + box.height < bottom);
  const starts = between.map((box) => box.x).sort((m, n) => m - n);
  const ends = between.map((box) => box.x + box.width).sort((m, n) => m - n);
  const candidates = new Set<number>();

  for (const offset of COLUMN_OFFSETS) {
    candidates
      .add(exit.x - offset)
      .add(exit.x + offset)
      .add(entry.x - offset)
      .add(entry.x + offset);
  }

  for (const box of obstacles) {
    if (
      box.y < bottom + LANE_REACH &&
      box.y + box.height > top - LANE_REACH &&
      box.x < right + COLUMN_REACH &&
      box.x + box.width > left - COLUMN_REACH
    ) {
      for (const offset of COLUMN_OFFSETS) {
        candidates.add(box.x - offset).add(box.x + box.width + offset);
      }
    }
  }

  const score = (x: number) =>
    (bisectLeft(starts, x) - bisectRight(ends, x)) * CROSSING_COST + Math.abs(x - exit.x) + Math.abs(x - entry.x);
  const ranked = [...candidates]
    .filter((x) => x >= plot.start - CLIP_MARGIN && x <= plot.end + CLIP_MARGIN)
    .map((x) => ({ score: score(x), x }))
    .sort((m, n) => m.score - n.score || m.x - n.x)
    .slice(0, COLUMN_LIMIT);

  return [exit.x, entry.x, ...ranked.map(({ x }) => x)];
}

function nearest(lanes: readonly number[], y: number, count: number) {
  return [...lanes].sort((m, n) => Math.abs(m - y) - Math.abs(n - y) || m - n).slice(0, count);
}

function* candidatesFor(ends: Ends, scene: Scene): Generator<DependencyPoint[]> {
  const { a, b, da, db, entry, exit } = ends;
  const columns = columnsFor(ends, scene);
  const low = Math.min(a.y, b.y) - LANE_REACH;
  const high = Math.max(a.y, b.y) + LANE_REACH;
  const lanes = scene.lanes.filter((y) => y > low && y < high);
  const near = new Set([...nearest(lanes, a.y, NEAR_LANES), ...nearest(lanes, b.y, NEAR_LANES)]);

  for (const x of columns) {
    if ((x - exit.x) * da >= 0 && (entry.x - x) * db >= 0) {
      yield [a, { x, y: a.y }, { x, y: b.y }, b];
    }
  }

  for (const y of near) {
    yield [a, exit, { x: exit.x, y }, { x: entry.x, y }, entry, b];
  }

  for (const first of nearest(lanes, a.y, DOUBLE_LANES)) {
    for (const second of nearest(lanes, b.y, DOUBLE_LANES)) {
      if (first === second) {
        continue;
      }

      for (const x of columns) {
        yield [
          a,
          exit,
          { x: exit.x, y: first },
          { x, y: first },
          { x, y: second },
          { x: entry.x, y: second },
          entry,
          b,
        ];
      }
    }
  }
}

function lengthOf(points: readonly DependencyPoint[]) {
  let length = 0;

  for (let i = 1; i < points.length; i += 1) {
    length += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
  }

  return length;
}

function costOf(points: readonly DependencyPoint[], { index, used }: Scene, limit: number) {
  let cost = lengthOf(points) + (points.length - 1) * SEGMENT_COST;

  for (let i = 1; i < points.length && cost < limit; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    const segment = segmentOf(from, to);
    const upright = segment.x0 === segment.x1;
    const buckets = upright ? index.columns : index.bands;
    const bucket = bucketOf(upright ? segment.x0 : segment.y0);

    for (const box of buckets.get(bucket) ?? []) {
      if (hits(segment, box)) {
        cost += upright && box.passable ? CROSSING_COST : OBSTACLE_COST;
      }
    }

    cost += used.overlaps(segment) * OVERLAP_COST;

    const before = points[i - 2];

    if (
      before &&
      ((before.y === from.y && from.y === to.y && (from.x - before.x) * (to.x - from.x) < 0) ||
        (before.x === from.x && from.x === to.x && (from.y - before.y) * (to.y - from.y) < 0))
    ) {
      cost += REVERSE_COST;
    }
  }

  return cost;
}

function routeOne(ends: Ends, scene: Scene) {
  const { a, b, entry, exit } = ends;
  let best: DependencyPoint[] | undefined;
  let bestCost = Infinity;
  let clean = false;

  for (const candidate of candidatesFor(ends, scene)) {
    // Achado um caminho sem cruzar nem sobrepor nada, o desvio duplo só o alongaria.
    if (clean && candidate.length > SIMPLE_POINTS) {
      break;
    }

    // O custo nunca é menor que o comprimento: o que já passa do melhor nem é montado.
    if (lengthOf(candidate) >= bestCost) {
      continue;
    }

    const points = simplify(candidate);
    const cost = costOf(points, scene, bestCost);

    if (cost < bestCost) {
      best = points;
      bestCost = cost;
      clean = cost === lengthOf(points) + (points.length - 1) * SEGMENT_COST;
    }
  }

  const middle = (a.y + b.y) / 2;

  return best ?? simplify([a, exit, { x: exit.x, y: middle }, { x: entry.x, y: middle }, entry, b]);
}

interface Drawable {
  dependency: ResolvedDependency;
  from: DependencyBox;
  to: DependencyBox;
}

/** Cada ponta que usa o mesmo lado da mesma barra ganha a própria altura e o próprio ponto de virada. */
function portsOf(drawable: readonly Drawable[]) {
  const groups = new Map<string, { box: DependencyBox; id: string; otherY: number }[]>();

  for (const { dependency, from, to } of drawable) {
    const sides = sidesOf(dependency.type);

    for (const [end, box, other] of [
      ['from', from, to],
      ['to', to, from],
    ] as const) {
      if (box.group !== undefined) {
        continue;
      }

      const key = JSON.stringify([dependency[end].key, sides[end]]);
      const ports = groups.get(key) ?? [];
      ports.push({ box, id: `${dependency.id}:${end}`, otherY: other.y + other.height / 2 });
      groups.set(key, ports);
    }
  }

  const ports = new Map<string, { offset: number; setback: number }>();

  for (const list of groups.values()) {
    list.sort((m, n) => m.otherY - n.otherY);
    list.forEach(({ box, id }, index) => {
      const step = Math.min(PORT_STEP, Math.max(box.height - HEAD, 0) / list.length);

      ports.set(id, {
        offset: box.milestone ? 0 : (index - (list.length - 1) / 2) * step,
        setback: (index % ARRIVAL_STEPS) * ARRIVAL_STEP,
      });
    });
  }

  return ports;
}

function placeFlag(
  dependency: ResolvedDependency,
  anchor: DependencyPoint,
  direction: number,
  width: number,
  label: string,
  plot: { end: number; start: number },
  taken: readonly Box[],
): DependencyFlag | undefined {
  const origin = Math.min(Math.max(anchor.x, plot.start), plot.end);
  const neighbours = taken.filter(
    (box) => box.y < anchor.y + FLAG_HEIGHT / 2 && box.y + box.height > anchor.y - FLAG_HEIGHT / 2,
  );
  const free = [direction, -direction].flatMap((side) => {
    for (const step of steps(Math.ceil((plot.end - plot.start) / FLAG_STEP))) {
      const x = origin + side * (FLAG_OFFSET + width / 2 + step * FLAG_STEP);

      if (x - width / 2 < plot.start || x + width / 2 > plot.end) {
        break;
      }

      if (
        neighbours.every((box) => box.x >= x + width / 2 + FLAG_GAP || box.x + box.width <= x - width / 2 - FLAG_GAP)
      ) {
        return [{ dependency, height: FLAG_HEIGHT, id: dependency.id, label, width, x, y: anchor.y }];
      }
    }

    return [];
  });

  // Junto do marco, o lado mais perto: o nome dele ocupa um dos dois.
  return dependency.from.milestone ? least(free, (flag) => Math.abs(flag.x - origin)) : free[0];
}

export function routeDependencies(
  dependencies: readonly ResolvedDependency[],
  { boxes, font = labelFontOf(null), lanes, obstacles, plot, scale }: RouteOptions,
): { flags: DependencyFlag[]; routes: DependencyRoute[] } {
  const flags: DependencyFlag[] = [];
  const routes: DependencyRoute[] = [];
  const scene: Scene = { index: obstacleIndex(obstacles), lanes, obstacles, plot, used: usedIndex() };
  const drawable = dependencies.flatMap((dependency): Drawable[] => {
    const from = boxes.get(dependency.from.key);
    const to = boxes.get(dependency.to.key);

    return !from || !to || (from.group !== undefined && from.group === to.group) ? [] : [{ dependency, from, to }];
  });
  const ports = portsOf(drawable);
  const taken: Box[] = obstacles.filter(({ passable }) => !passable);

  for (const { dependency, from, to } of drawable) {
    const sides = sidesOf(dependency.type);
    const da = sides.from === 'end' ? 1 : -1;
    const db = sides.to === 'start' ? 1 : -1;
    const out = ports.get(`${dependency.id}:from`);
    const into = ports.get(`${dependency.id}:to`);
    const a = { x: da > 0 ? from.x + from.width : from.x, y: from.y + from.height / 2 + (out?.offset ?? 0) };
    const b = { x: db > 0 ? to.x : to.x + to.width, y: to.y + to.height / 2 + (into?.offset ?? 0) };

    if ((a.x < plot.start && b.x < plot.start) || (a.x > plot.end && b.x > plot.end)) {
      continue;
    }

    // Junto da borda, o recuo da chegada encolhe para a virada não cair fora do recorte.
    const room = db > 0 ? b.x - (plot.start - CLIP_MARGIN) : plot.end + CLIP_MARGIN - b.x;
    const arrival = Math.max(Math.min(STUB + (into?.setback ?? 0), room), STUB);
    const points = routeOne(
      { a, b, da, db, entry: { x: b.x - arrival * db, y: b.y }, exit: { x: a.x + STUB * da, y: a.y } },
      scene,
    );

    for (let i = 1; i < points.length; i += 1) {
      scene.used.add(segmentOf(points[i - 1], points[i]));
    }

    routes.push({
      dependency,
      head: `M${b.x},${b.y}l${-HEAD * db},-4v8z`,
      id: dependency.id,
      path: points.map(({ x, y }, index) => `${index ? 'L' : 'M'}${x},${y}`).join(''),
      points,
    });

    if (dependency.delay > 0) {
      const label = `! ${formatDelay(dependency.delay, scale)}`;
      const width = Math.ceil(measureLabel(label, font, font.labelWeight)) + FLAG_PADDING;
      const anchor = { x: a.x, y: from.y + from.height / 2 };
      const flag = placeFlag(dependency, anchor, da, width, label, plot, taken);

      if (flag) {
        flags.push(flag);
        taken.push({ height: FLAG_HEIGHT, width, x: flag.x - width / 2, y: flag.y - FLAG_HEIGHT / 2 });
      }
    }
  }

  return { flags, routes };
}
