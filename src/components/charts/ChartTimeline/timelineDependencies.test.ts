import { describe, expect, it } from 'vitest';
import type { ChartTimelineDependency, ChartTimelineDependencyType } from './ChartTimeline';
import {
  dependencyPath,
  dependencyTypeName,
  describeDelay,
  formatDelay,
  resolveDependencies,
  routeDependencies,
  type DependencyBox,
  type DependencyNode,
  type DependencyRoute,
} from './timelineDependencies';

const DAY = 86_400_000;
const ROW = 36;

const node = (key: string, start: number, end: number): DependencyNode => ({
  end,
  key,
  label: key.toUpperCase(),
  milestone: start === end,
  row: key,
  start,
});

const nodesOf = (...nodes: DependencyNode[]) => new Map(nodes.map((item) => [item.key, item]));

const link = (from: string, to: string, type?: ChartTimelineDependencyType): ChartTimelineDependency => ({
  from,
  to,
  type,
});

const box = (x: number, row: number, width: number, extra?: Partial<DependencyBox>): DependencyBox => ({
  height: 20,
  milestone: false,
  width,
  x,
  y: row * ROW + 8,
  ...extra,
});

function route(boxes: Record<string, DependencyBox>, dependencies: ChartTimelineDependency[]) {
  const map = new Map(Object.entries(boxes));
  const nodes = nodesOf(...Object.entries(boxes).map(([key, item]) => node(key, item.x, item.x + item.width)));
  const lanes = Array.from({ length: 8 }, (_, row) => [row * ROW + 1, row * ROW + 6, row * ROW + 30]).flat();

  return routeDependencies(resolveDependencies(dependencies, nodes), {
    boxes: map,
    lanes,
    obstacles: [...map.values()],
    plot: { end: 600, start: 10 },
    scale: 'calendar',
  });
}

function crosses({ points }: DependencyRoute, target: DependencyBox) {
  return points.slice(1).some((to, index) => {
    const from = points[index];

    return (
      Math.max(from.x, to.x) > target.x &&
      Math.min(from.x, to.x) < target.x + target.width &&
      Math.max(from.y, to.y) > target.y &&
      Math.min(from.y, to.y) < target.y + target.height
    );
  });
}

describe('resolveDependencies', () => {
  const before = node('a', 2 * DAY, 5 * DAY);

  it.each<[ChartTimelineDependencyType, (delta: number) => DependencyNode]>([
    ['finish-to-start', (delta) => node('b', 5 * DAY + delta, 9 * DAY)],
    ['start-to-start', (delta) => node('b', 2 * DAY + delta, 9 * DAY)],
    ['finish-to-finish', (delta) => node('b', 0, 5 * DAY + delta)],
    ['start-to-finish', (delta) => node('b', 0, 2 * DAY + delta)],
  ])('mede a violação em %s antes, no limite e depois', (type, successor) => {
    const delays = [-DAY, 0, DAY].map(
      (delta) => resolveDependencies([link('a', 'b', type)], nodesOf(before, successor(delta)))[0].delay,
    );

    expect(delays).toEqual([DAY, 0, 0]);
  });

  it('usa fim–início por padrão e descarta pontas desconhecidas, repetidas ou inválidas', () => {
    const resolved = resolveDependencies(
      [link('a', 'x'), link('a', 'a'), link('a', 'c'), link('a', 'b')],
      nodesOf(before, node('b', 6 * DAY, 7 * DAY), node('c', Number.NaN, DAY)),
    );

    expect(resolved).toMatchObject([{ id: 3, type: 'finish-to-start' }]);
  });
});

describe('dependencyPath', () => {
  const nodes = nodesOf(...['a', 'b', 'c', 'd', 'e'].map((key) => node(key, 0, 1)));
  const dependencies = resolveDependencies([link('a', 'b'), link('b', 'c'), link('c', 'd'), link('e', 'c')], nodes);
  const keys = (set: ReadonlySet<unknown>) => [...set].sort();

  it('segue antecessoras e sucessoras na cadeia, sem o grafo inteiro', () => {
    const path = dependencyPath(dependencies, { key: 'b', kind: 'node' }, 'chain');

    expect(keys(path.nodes)).toEqual(['a', 'b', 'c', 'd']);
    expect(keys(path.dependencies)).toEqual([0, 1, 2]);
  });

  it('fica nas vizinhas, na seta ou em nada', () => {
    expect(keys(dependencyPath(dependencies, { key: 'b', kind: 'node' }, 'adjacent').nodes)).toEqual(['a', 'b', 'c']);
    expect(keys(dependencyPath(dependencies, { id: 2, kind: 'dependency' }, 'chain').nodes)).toEqual(['c', 'd']);
    expect(dependencyPath(dependencies, { key: 'b', kind: 'node' }, 'none').nodes.size).toBe(0);
    expect(dependencyPath(dependencies, undefined, 'chain').nodes.size).toBe(0);
  });

  it('segue uma cadeia longa sem repassar a lista a cada item', () => {
    const count = 20_000;
    const chain = resolveDependencies(
      Array.from({ length: count }, (_, index) => link(`n${index}`, `n${index + 1}`)),
      nodesOf(...Array.from({ length: count + 1 }, (_, index) => node(`n${index}`, index, index + 1))),
    );
    const started = performance.now();

    expect(dependencyPath(chain, { key: 'n0', kind: 'node' }, 'chain').dependencies.size).toBe(count);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it('não trava em ciclo', () => {
    const cycle = resolveDependencies([link('a', 'b'), link('b', 'a')], nodes);

    expect(keys(dependencyPath(cycle, { key: 'a', kind: 'node' }, 'chain').dependencies)).toEqual([0, 1]);
  });
});

describe('textos', () => {
  it('nomeia o tipo e a duração da violação', () => {
    expect(dependencyTypeName('start-to-finish')).toBe('início–fim');
    expect(formatDelay(10 * DAY, 'calendar')).toBe('10 d');
    expect(formatDelay(6, 'dayHours')).toBe('6 h');
    expect(formatDelay(0.5, 'dayHours')).toBe('30 min');
    expect(describeDelay(DAY, 'calendar')).toBe('1 dia');
    expect(describeDelay(6 * 3_600_000, 'calendar')).toBe('6 horas');
    expect(describeDelay(1.5, 'dayHours')).toBe('1 hora e 30 minutos');
  });
});

describe('routeDependencies', () => {
  it('não atravessa barra e chega na horizontal', () => {
    const boxes = { a: box(20, 0, 100), b: box(300, 2, 100), meio: box(100, 1, 120) };
    const { routes } = route(boxes, [link('a', 'b')]);
    const [from, to] = routes[0].points.slice(-2);

    Object.values(boxes).forEach((item) => expect(crosses(routes[0], item)).toBe(false));
    expect(from.y).toBe(to.y);
    expect(to.x).toBe(boxes.b.x);
  });

  it('dá a cada chegada no mesmo lado uma altura', () => {
    const { routes } = route({ a: box(20, 0, 80), b: box(40, 1, 80), c: box(300, 2, 100) }, [
      link('a', 'c'),
      link('b', 'c'),
    ]);

    expect(routes[0].points.at(-1)?.y).not.toBe(routes[1].points.at(-1)?.y);
  });

  it('encosta na barra do grupo recolhido e some dentro dele', () => {
    const boxes = {
      a: box(20, 0, 80, { group: 'g', height: 6 }),
      b: box(200, 0, 80, { group: 'g', height: 6 }),
      c: box(320, 2, 80),
    };
    const { routes } = route(boxes, [link('a', 'b'), link('a', 'c')]);

    expect(routes.map(({ id }) => id)).toEqual([1]);
    expect(routes[0].points[0]).toEqual({ x: 100, y: boxes.a.y + 3 });
  });

  it('não sobrepõe avisos nem os deixa sair da área', () => {
    const { flags } = route({ a: box(480, 0, 110), b: box(300, 1, 80), c: box(320, 2, 80), d: box(340, 3, 80) }, [
      link('a', 'b'),
      link('a', 'c'),
      link('a', 'd'),
    ]);

    expect(flags).toHaveLength(3);
    flags.forEach((flag, index) => {
      expect(flag.x - flag.width / 2).toBeGreaterThanOrEqual(10);
      expect(flag.x + flag.width / 2).toBeLessThanOrEqual(600);
      flags.slice(index + 1).forEach((other) => {
        expect(Math.abs(flag.x - other.x)).toBeGreaterThanOrEqual((flag.width + other.width) / 2);
      });
    });
  });

  it('põe o aviso do marco fora do nome e do losango dele', () => {
    const from = box(292, 0, 16, { height: 16, milestone: true });
    const name = { height: 14, width: 90, x: 314, y: from.y + 1 };
    const nodes = nodesOf(node('m', 5 * DAY, 5 * DAY), node('b', 2 * DAY, 9 * DAY));
    const { flags } = routeDependencies(resolveDependencies([link('m', 'b')], nodes), {
      boxes: new Map([
        ['m', from],
        ['b', box(200, 1, 200)],
      ]),
      lanes: [1, 37],
      obstacles: [from, name],
      plot: { end: 600, start: 10 },
      scale: 'calendar',
    });

    expect(flags).toHaveLength(1);
    const [left, right] = [flags[0].x - flags[0].width / 2, flags[0].x + flags[0].width / 2];
    for (const taken of [from, name]) {
      expect(right <= taken.x || left >= taken.x + taken.width).toBe(true);
    }
    expect(Math.abs(flags[0].x - 300)).toBeLessThan(40);
  });

  it('não põe um trecho de seta sobre o de outra', () => {
    const { routes } = route({ a: box(20, 0, 100), b: box(30, 1, 90), c: box(300, 3, 80), d: box(320, 4, 80) }, [
      link('a', 'c'),
      link('b', 'd'),
    ]);
    const segments = routes.map(({ points }) => points.slice(1).map((to, index) => [points[index], to] as const));

    for (const [p, q] of segments[0]) {
      for (const [r, s] of segments[1]) {
        const shared = (axis: 'x' | 'y', across: 'x' | 'y') =>
          p[across] === q[across] && r[across] === s[across] && p[across] === r[across]
            ? Math.min(Math.max(p[axis], q[axis]), Math.max(r[axis], s[axis])) -
              Math.max(Math.min(p[axis], q[axis]), Math.min(r[axis], s[axis]))
            : 0;

        expect(Math.max(shared('x', 'y'), shared('y', 'x'))).toBeLessThanOrEqual(0);
      }
    }
  });

  it('omite a seta com as duas pontas fora do mesmo lado e mantém a que entra na área', () => {
    const boxes = { a: box(-300, 0, 50), b: box(-200, 1, 50), c: box(200, 2, 50), d: box(700, 3, 50) };
    const { routes } = route(boxes, [link('a', 'b'), link('a', 'c'), link('c', 'd')]);

    expect(routes.map(({ id }) => id)).toEqual([1, 2]);
  });

  it('repete o mesmo desenho para a mesma entrada', () => {
    const boxes = { a: box(20, 0, 100), b: box(60, 3, 100), c: box(200, 1, 100) };
    const dependencies = [link('a', 'b'), link('c', 'b', 'finish-to-finish')];

    expect(route(boxes, dependencies)).toEqual(route(boxes, dependencies));
  });
});
