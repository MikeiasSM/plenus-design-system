import { describe, expect, it } from 'vitest';
import { placeMilestoneLabels } from './milestoneLabels';
import type { MilestoneShape } from './timelineGeometry';

const shape = (id: number, cx: number, cy = 20): MilestoneShape => ({
  cx,
  cy,
  point: { id, position: cx, source: { key: `m${id}`, label: 'Nome', row: 'r', series: 'S', time: cx } },
  row: { key: 'r', label: 'R' },
});
const options = { bars: [], lineHeight: 14, width: 400, widthOf: () => 60 };
const apart = (a: { height: number; width: number; x: number; y: number }, b: typeof a) =>
  a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height;

describe('placeMilestoneLabels', () => {
  it('não sobrepõe nomes de marcos próximos e omite o que não cabe', () => {
    const boxes = [
      ...placeMilestoneLabels(
        [20, 50, 90, 120].map((x, id) => shape(id, x)),
        options,
      ).values(),
    ].map(({ box }) => box);

    expect(boxes.length).toBeGreaterThan(0);
    boxes.forEach((box, index) => boxes.slice(index + 1).forEach((other) => expect(apart(box, other)).toBe(true)));
  });

  it('deixa a direita livre para o aviso do marco que viola', () => {
    const placed = placeMilestoneLabels([shape(0, 200)], { ...options, flagged: () => true }).get(0)!;

    expect(placed.box.y + placed.box.height).toBeLessThan(20);
  });

  it('desvia do que já ocupa o lugar', () => {
    const free = placeMilestoneLabels([shape(0, 200)], options).get(0)!;
    const moved = placeMilestoneLabels([shape(0, 200)], { ...options, reserved: [free.box] }).get(0)!;

    expect(free.anchor).toBe('start');
    expect(moved.anchor).not.toBe('start');
  });
});
