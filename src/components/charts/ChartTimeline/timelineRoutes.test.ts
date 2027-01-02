import { describe, expect, it } from 'vitest';
import { formatPeriod } from './timelineTime';
import {
  resolveDependencies,
  routeDependencies,
  type DependencyBox,
  type DependencyNode,
} from './timelineDependencies';

const node = (key: string, start: number, end: number): DependencyNode => ({
  end,
  key,
  label: key,
  milestone: false,
  row: key,
  start,
});
const nodes = new Map([
  ['a', node('a', 0, 100)],
  ['b', node('b', 200, 300)],
]);
const box = (x: number, y: number, width: number): DependencyBox => ({ height: 20, milestone: false, width, x, y });
const boxes = new Map([
  ['a', box(900, 10, 100)],
  ['b', box(1100, 90, 100)],
]);
const wall = { height: 20, width: 2400, x: 0, y: 50 };
const route = (passable: boolean) =>
  routeDependencies(resolveDependencies([{ from: 'a', to: 'b' }], nodes), {
    boxes,
    lanes: [0, 40, 80, 120],
    obstacles: [...boxes.values(), { ...wall, passable }],
    plot: { end: 2400, start: 0 },
    scale: 'calendar',
  }).routes[0].points;
const lengthOf = (points: readonly { x: number; y: number }[]) =>
  points
    .slice(1)
    .reduce((total, point, i) => total + Math.abs(point.x - points[i].x) + Math.abs(point.y - points[i].y), 0);

describe('rota diante de uma barra de largura total', () => {
  it('passa por trás dela em vez de dar a volta no gráfico', () => {
    expect(lengthOf(route(true))).toBe(180);
  });
});

describe('formatPeriod', () => {
  const at = (day: number, hour = 0) => new Date(2027, 3, day, hour, 30).getTime();

  it('escreve só os dias no período longo e a hora no curto', () => {
    expect(formatPeriod(at(1), at(20), 'calendar')).toBe('01/04 a 20/04');
    expect(formatPeriod(at(1, 8), at(2, 9), 'calendar')).toBe('01/04 08:30 a 02/04 09:30');
    expect(formatPeriod(8, 9.5, 'dayHours')).toBe('08:00 a 09:30');
    expect(formatPeriod(22, 27, 'dayHours')).toBe('22:00 a 03:00');
  });
});
