import { formatPercent } from '../../../utils/formatters';
import type { ChartTimelineRow, ChartTimelineSummary } from './ChartTimeline';
import type { TimelineTableEntry, TimelineTableSource } from './ChartTimelineTable';
import { dependencyTypeName, describeDelay, type ResolvedDependency } from './timelineDependencies';
import { milestoneItemId, segmentItemId, type DependencyOwner, type TimelineMilestonePoint } from './timelineGeometry';
import type { TimelineRange, TimelineSegment } from './timelineLayout';
import type { TimelineMarker, TimelineRowBand } from './timelineTooltip';
import type { ChartTimelineScale } from './ChartTimeline';

export interface TimelineTableRowsOptions {
  bandsByRow: ReadonlyMap<string, readonly TimelineRowBand[]>;
  colorOf: (series: string) => string | undefined;
  dependencies: readonly ResolvedDependency[];
  duration: (range: TimelineRange) => string;
  formatInstant: (position: number) => string;
  markersByRow: ReadonlyMap<string, readonly TimelineMarker[]>;
  milestonesByRow: ReadonlyMap<string, readonly TimelineMilestonePoint[]>;
  owners: ReadonlyMap<string, DependencyOwner>;
  rows: readonly ChartTimelineRow[];
  scale: ChartTimelineScale;
  segmentsByRow: ReadonlyMap<string, readonly TimelineSegment[]>;
  summaries: ReadonlyMap<string, ChartTimelineSummary | undefined>;
  view: TimelineRange | null;
}

export function timelineTableRows({
  bandsByRow,
  colorOf,
  dependencies,
  duration,
  formatInstant,
  markersByRow,
  milestonesByRow,
  owners,
  rows,
  scale,
  segmentsByRow,
  summaries,
  view,
}: TimelineTableRowsOptions): TimelineTableSource[] {
  const crosses = (range: TimelineRange) => !view || (range.end > view.start && range.start < view.end);
  const within = (position: number) => !view || (position >= view.start && position <= view.end);
  const incoming = new Map<string, ResolvedDependency[]>();

  for (const dependency of dependencies) {
    const owner = owners.get(dependency.to.key)?.itemId;

    if (owner) {
      incoming.set(owner, [...(incoming.get(owner) ?? []), dependency]);
    }
  }

  const dependsOn = (itemId: string) =>
    incoming
      .get(itemId)
      ?.map(({ delay, from, type }) => {
        const violation = delay > 0 ? `, violada em ${describeDelay(delay, scale)}` : '';

        return `${from.label} (${dependencyTypeName(type)}${violation})`;
      })
      .join('; ');
  const color = (series: string) => colorOf(series) ?? 'transparent';

  return rows.map((row) => {
    const allBands = bandsByRow.get(row.key) ?? [];
    const allSegments = segmentsByRow.get(row.key) ?? [];
    const allMarkers = markersByRow.get(row.key) ?? [];
    const allMilestones = milestonesByRow.get(row.key) ?? [];
    const bands = view ? allBands.filter(crosses) : allBands;
    const segments = view ? allSegments.filter(crosses) : allSegments;
    const markers = view ? allMarkers.filter(({ position }) => within(position)) : allMarkers;
    const milestones = view ? allMilestones.filter(({ position }) => within(position)) : allMilestones;
    const entryCount = bands.length + segments.length + markers.length + milestones.length;
    const hasData = allBands.length + allSegments.length + allMarkers.length + allMilestones.length > 0;

    const entry = (series: string, name: string, range: TimelineRange): TimelineTableEntry => ({
      color: color(series),
      duration: duration(range),
      end: formatInstant(range.end),
      name,
      start: formatInstant(range.start),
    });
    const instant = (series: string, name: string, position: number): TimelineTableEntry => ({
      color: color(series),
      duration: 'instante',
      end: '—',
      name,
      start: formatInstant(position),
    });

    return {
      entryCount,
      key: row.key,
      read: () => ({
        description: row.description,
        entries: [
          ...bands.map((band) => entry(band.series, `${band.series} (referência)`, band)),
          ...segments.map((segment) => ({
            ...entry(
              segment.series,
              segment.label && segment.label !== segment.series
                ? `${segment.series}: ${segment.label}`
                : segment.series,
              segment,
            ),
            dependsOn: dependsOn(segmentItemId(segment.id)),
            progress: segment.progress === undefined ? undefined : formatPercent(segment.progress),
          })),
          ...markers.map((marker) =>
            instant(marker.series, marker.label ? `${marker.series}: ${marker.label}` : marker.series, marker.position),
          ),
          ...milestones.map(({ id, position, source }) => ({
            ...instant(source.series, `${source.series}: ${source.label}`, position),
            dependsOn: dependsOn(milestoneItemId(id)),
          })),
        ],
        key: row.key,
        label: row.label,
        outOfRange: view !== null && entryCount === 0 && hasData,
        summary: summaries.get(row.key),
      }),
    };
  });
}
