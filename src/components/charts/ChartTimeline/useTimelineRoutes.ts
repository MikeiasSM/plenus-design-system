import { useMemo } from 'react';
import { measureLabel, type LabelFont } from '../core/measureText';
import type { ChartTimelineScale } from './ChartTimeline';
import { diamondBox, placeMilestoneLabels, type MilestoneLabel } from './milestoneLabels';
import {
  routeDependencies,
  type DependencyBox,
  type DependencyFlag,
  type ResolvedDependency,
} from './timelineDependencies';
import { MILESTONE_REACH, type DependencyOwner, type MilestoneShape, type SegmentShape } from './timelineGeometry';
import type { TimelineItem } from './timelineLayout';

export const GROUP_BAR = 6;

const NO_NAMES: ReadonlyMap<number, MilestoneLabel> = new Map();

const barBoxes = (segments: readonly SegmentShape[]) =>
  segments.map(({ height, width, x, y }) => ({ height, width, x, y }));

export function milestoneNames(
  milestones: readonly MilestoneShape[],
  segments: readonly SegmentShape[],
  font: LabelFont,
  width: number,
  {
    flagged,
    flags = [],
    linked,
  }: { flagged?: (key: string) => boolean; flags?: readonly DependencyFlag[]; linked?: boolean } = {},
): ReadonlyMap<number, MilestoneLabel> {
  return placeMilestoneLabels(milestones, {
    bars: barBoxes(segments),
    flagged,
    lineHeight: font.lineHeight,
    linked,
    reserved: flags.map(({ height, width: across, x, y }) => ({
      height,
      width: across,
      x: x - across / 2,
      y: y - height / 2,
    })),
    width,
    widthOf: (text) => measureLabel(text, font),
  });
}

interface TimelineRoutesOptions {
  dependencies: readonly ResolvedDependency[];
  drawing: ReadonlyMap<string, { milestones: readonly MilestoneShape[]; segments: readonly SegmentShape[] }>;
  font: LabelFont;
  items: readonly TimelineItem[];
  laneStep: number;
  mountedItems: readonly TimelineItem[];
  owners: ReadonlyMap<string, DependencyOwner>;
  places: { collapsedIndex: ReadonlyMap<string, number>; rowIndex: ReadonlyMap<string, number> };
  rowGap: number;
  rowHeight: number;
  rowsTop: number;
  scale: ChartTimelineScale;
  showNames: boolean;
  size: { bar: number };
  svgWidth: number;
  visible: (series: string) => boolean;
  windowEnd: number | undefined;
  windowStart: number | undefined;
  x: (position: number) => number;
  xEnd: number;
  xStart: number;
}

export function useTimelineRoutes({
  dependencies,
  drawing,
  font,
  items,
  laneStep,
  mountedItems,
  owners,
  places,
  rowGap,
  rowHeight,
  rowsTop,
  scale,
  showNames,
  size,
  svgWidth,
  visible,
  windowEnd,
  windowStart,
  x,
  xEnd,
  xStart,
}: TimelineRoutesOptions) {
  const { bar } = size;

  return useMemo(() => {
    const segments = [...drawing.values()].flatMap((marks) => marks.segments);
    const milestones = [...drawing.values()].flatMap((marks) => marks.milestones);
    const linked = dependencies.length > 0;
    const violatedFrom = new Set(dependencies.flatMap(({ delay, from }) => (delay > 0 ? [from.key] : [])));
    const flagged = (key: string) => violatedFrom.has(key);
    const names = showNames ? milestoneNames(milestones, segments, font, svgWidth, { flagged, linked }) : NO_NAMES;
    const indexOf = (rowKey: string) => places.rowIndex.get(rowKey) ?? places.collapsedIndex.get(rowKey);
    const inWindow = dependencies.filter(({ from, to }) => {
      const a = indexOf(from.row);
      const b = indexOf(to.row);

      return (
        a !== undefined &&
        b !== undefined &&
        (windowStart === undefined ||
          windowEnd === undefined ||
          (Math.min(a, b) < windowEnd && Math.max(a, b) >= windowStart))
      );
    });

    if (inWindow.length === 0) {
      return { flags: [], names, routes: [] };
    }

    const boxes = new Map<string, DependencyBox>();
    const endRows = new Set<number>();
    const lanesOfRow = new Map<number, Map<number, number>>();

    for (const { from, to } of inWindow) {
      for (const node of [from, to]) {
        const owner = owners.get(node.key);
        const index = indexOf(node.row);

        if (!owner || index === undefined || boxes.has(node.key) || !visible(owner.series)) {
          continue;
        }

        const item = items[index];
        const left = x(node.start);
        const span = x(node.end) - left;
        const gap = span > 4 ? 1 : 0;
        const across = node.milestone
          ? { width: MILESTONE_REACH * 2, x: left - MILESTONE_REACH }
          : { width: Math.max(span - gap * 2, 2), x: left + gap };

        if (item.kind === 'group') {
          boxes.set(node.key, {
            ...across,
            group: item.group.key,
            height: GROUP_BAR,
            milestone: node.milestone,
            y: rowsTop + item.y + item.height / 2 - GROUP_BAR / 2,
          });
          continue;
        }

        let lanes = lanesOfRow.get(index);

        if (!lanes) {
          lanes = new Map(item.segments.map((segment) => [segment.id, segment.lane]));
          lanesOfRow.set(index, lanes);
        }

        const lane = lanes.get(owner.segmentId ?? -1) ?? 0;

        endRows.add(index);
        boxes.set(node.key, {
          ...across,
          height: node.milestone ? MILESTONE_REACH * 2 : bar,
          milestone: node.milestone,
          y: node.milestone
            ? rowsTop + item.y + rowHeight / 2 - MILESTONE_REACH
            : rowsTop + item.y + (rowHeight - bar) / 2 + lane * laneStep,
        });
      }
    }

    const corridors = new Set<number>();

    for (const item of new Set([...mountedItems, ...[...endRows].map((index) => items[index])])) {
      const top = rowsTop + item.y;
      const bottom = top + item.height;

      for (const y of [top - rowGap / 2, top + 3, bottom - 3, bottom + rowGap / 2]) {
        corridors.add(y);
      }
    }

    const { flags, routes } = routeDependencies(inWindow, {
      boxes,
      font,
      lanes: [...corridors].sort((a, b) => a - b),
      obstacles: [
        ...barBoxes(segments).map((box) => ({ ...box, passable: true })),
        ...milestones.map(diamondBox),
        ...[...names.values()].map((name) => name.box),
      ],
      plot: { end: xEnd, start: xStart },
      scale,
    });

    return { flags, names, routes };
  }, [
    bar,
    dependencies,
    drawing,
    font,
    items,
    laneStep,
    mountedItems,
    owners,
    places,
    rowGap,
    rowHeight,
    rowsTop,
    scale,
    showNames,
    svgWidth,
    visible,
    windowEnd,
    windowStart,
    x,
    xEnd,
    xStart,
  ]);
}
