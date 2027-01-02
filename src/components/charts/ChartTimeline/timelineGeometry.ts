import type { CornerRadii } from '../core';
import type { ChartTimelineMilestone, ChartTimelineRow } from './ChartTimeline';
import type { DependencyNode } from './timelineDependencies';
import type { PlacedSegment, TimelineItem, TimelineSegment } from './timelineLayout';

export type TimelineRowItem = Extract<TimelineItem, { kind: 'row' }>;

export interface TimelineMilestonePoint {
  id: number;
  position: number;
  source: ChartTimelineMilestone;
}

export interface TimelineFrame {
  bar: number;
  laneStep: number;
  range: readonly [number, number];
  rowHeight: number;
  rowsTop: number;
  x: (position: number) => number;
  xEnd: number;
  xStart: number;
}

export interface SegmentShape {
  clippedEnd: boolean;
  clippedStart: boolean;
  height: number;
  row: ChartTimelineRow;
  segment: PlacedSegment;
  width: number;
  x: number;
  y: number;
}

export interface MilestoneShape {
  cx: number;
  cy: number;
  point: TimelineMilestonePoint;
  row: ChartTimelineRow;
}

export type TimelineMarkItem =
  | { id: string; kind: 'segment'; position: number; row: ChartTimelineRow; shape: SegmentShape }
  | { id: string; kind: 'milestone'; position: number; row: ChartTimelineRow; shape: MilestoneShape };

export const MILESTONE_REACH = 8;

export const segmentItemId = (id: number) => `s${id}`;
export const milestoneItemId = (id: number) => `m${id}`;

/** O canto da ponta cortada fica reto: arredondado, o intervalo pareceria terminar ali. */
export function cornersOf(clippedStart: boolean, clippedEnd: boolean, radius: number, closedEnd = true): CornerRadii {
  const start = clippedStart ? 0 : radius;
  const end = clippedEnd || !closedEnd ? 0 : radius;

  return [start, end, end, start];
}

export function segmentShape(
  segment: PlacedSegment,
  row: ChartTimelineRow,
  top: number,
  { bar, laneStep, rowHeight, x, xEnd, xStart }: TimelineFrame,
): SegmentShape | undefined {
  const rawStart = x(segment.start);
  const rawEnd = x(segment.end);
  const start = Math.max(rawStart, xStart);
  const end = Math.min(rawEnd, xEnd);

  if (end <= start) {
    return undefined;
  }

  // Um pixel de folga de cada lado separa intervalos encostados.
  const gap = end - start > 4 ? 1 : 0;

  return {
    clippedEnd: rawEnd > xEnd + 0.5,
    clippedStart: rawStart < xStart - 0.5,
    height: bar,
    row,
    segment,
    width: Math.max(end - start - gap * 2, 2),
    x: start + gap,
    y: top + (rowHeight - bar) / 2 + segment.lane * laneStep,
  };
}

export function milestoneShapes(
  points: readonly TimelineMilestonePoint[],
  { row, y }: TimelineRowItem,
  { range, rowHeight, rowsTop, x }: TimelineFrame,
): MilestoneShape[] {
  return points
    .filter(({ position }) => position >= range[0] && position <= range[1])
    .map((point) => ({ cx: x(point.position), cy: rowsTop + y + rowHeight / 2, point, row }));
}

export function markItems(
  segments: readonly SegmentShape[],
  milestones: readonly MilestoneShape[],
): TimelineMarkItem[] {
  return [
    ...segments.map((shape): TimelineMarkItem => ({
      id: segmentItemId(shape.segment.id),
      kind: 'segment',
      position: shape.segment.start,
      row: shape.row,
      shape,
    })),
    ...milestones.map((shape): TimelineMarkItem => ({
      id: milestoneItemId(shape.point.id),
      kind: 'milestone',
      position: shape.point.position,
      row: shape.row,
      shape,
    })),
  ].sort((a, b) => a.position - b.position);
}

export interface DependencyOwner {
  itemId: string;
  rowKey: string;
  segmentId?: number;
  series: string;
}

export function dependencyNodes(
  segments: readonly TimelineSegment[],
  milestones: readonly TimelineMilestonePoint[],
  rows: readonly ChartTimelineRow[],
) {
  const rowLabels = new Map(rows.map((row) => [row.key, row.label]));
  const keyedByRow = new Map<string, number>();

  for (const { row, source } of segments) {
    if (source.key !== undefined) {
      keyedByRow.set(row, (keyedByRow.get(row) ?? 0) + 1);
    }
  }

  const nodes = new Map<string, DependencyNode>();
  const owners = new Map<string, DependencyOwner>();

  for (const segment of segments) {
    const key = segment.source.key;

    const rowLabel = rowLabels.get(segment.row);

    if (key === undefined || rowLabel === undefined || nodes.has(key)) {
      continue;
    }

    const own = segment.label !== segment.series && segment.label !== rowLabel ? segment.label : undefined;
    const detail = own ?? ((keyedByRow.get(segment.row) ?? 0) > 1 ? segment.series : undefined);

    nodes.set(key, {
      end: segment.end,
      key,
      label: detail ? `${rowLabel} (${detail})` : rowLabel,
      milestone: false,
      row: segment.row,
      start: segment.start,
    });
    owners.set(key, {
      itemId: segmentItemId(segment.id),
      rowKey: segment.row,
      segmentId: segment.id,
      series: segment.series,
    });
  }

  for (const { id, position, source } of milestones) {
    const { key, label, row, series } = source;

    if (rowLabels.has(row) && !nodes.has(key)) {
      nodes.set(key, { end: position, key, label, milestone: true, row, start: position });
      owners.set(key, { itemId: milestoneItemId(id), rowKey: row, series });
    }
  }

  return { nodes, owners };
}
