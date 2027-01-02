import type { Box } from './timelineDependencies';
import { MILESTONE_REACH, type MilestoneShape } from './timelineGeometry';

const GAP = 4;
const LINKED_GAP = 14;

export interface MilestoneLabel {
  anchor: 'start' | 'middle' | 'end';
  box: Box;
  x: number;
  y: number;
}

export interface MilestoneLabelOptions {
  bars: readonly Box[];
  /** Marco de onde sai uma dependência violada: o aviso fica à direita dele, e o nome, acima. */
  flagged?: (key: string) => boolean;
  lineHeight: number;
  linked?: boolean;
  /** O que o nome não pode cobrir, além dos marcos. */
  reserved?: readonly Box[];
  width: number;
  widthOf: (text: string) => number;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

export const diamondBox = ({ cx, cy }: { cx: number; cy: number }): Box => ({
  height: MILESTONE_REACH * 2,
  width: MILESTONE_REACH * 2,
  x: cx - MILESTONE_REACH,
  y: cy - MILESTONE_REACH,
});

export function placeMilestoneLabels(
  marks: readonly MilestoneShape[],
  { bars, flagged, lineHeight, linked = false, reserved = [], width, widthOf }: MilestoneLabelOptions,
) {
  const placed = new Map<number, MilestoneLabel>();
  const taken: Box[] = [...marks.map(diamondBox), ...reserved];
  const near = (box: Box) => (other: Box) => overlaps(box, other);

  for (const { cx, cy, point } of [...marks].sort((a, b) => a.cy - b.cy || a.cx - b.cx)) {
    const textWidth = widthOf(point.source.label);
    const offset = MILESTONE_REACH + (linked ? LINKED_GAP : GAP);
    const label = (anchor: MilestoneLabel['anchor'], x: number, y: number): MilestoneLabel => ({
      anchor,
      box: {
        height: lineHeight,
        width: textWidth,
        x: anchor === 'start' ? x : anchor === 'end' ? x - textWidth : x - textWidth / 2,
        y: y - lineHeight / 2,
      },
      x,
      y,
    });
    const half = textWidth / 2;
    const before = label('end', cx - offset, cy);
    const above = label(
      'middle',
      Math.max(Math.min(cx, width - half), half),
      cy - MILESTONE_REACH - lineHeight / 2 - 1,
    );
    const after = label('start', cx + offset, cy);
    const order = flagged?.(point.source.key)
      ? [above, after, before]
      : linked
        ? [after, above, before]
        : [after, before, above];
    const candidates = order.filter(({ box }) => box.x >= 0 && box.x + box.width <= width && !taken.some(near(box)));
    const chosen = candidates.find(({ box }) => !bars.some(near(box))) ?? candidates[0];

    if (chosen) {
      placed.set(point.id, chosen);
      taken.push(chosen.box);
    }
  }

  return placed;
}
