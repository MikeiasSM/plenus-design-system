import type { CSSProperties, Ref, UIEventHandler } from 'react';
import { IconChevronDown } from '../../icons';
import type { ChartTimelineRow, ChartTimelineSummary } from './ChartTimeline';
import type { TimelineItem } from './timelineLayout';
import styles from './ChartTimeline.module.css';

function spaced(
  items: readonly TimelineItem[],
  mounted: readonly number[] | undefined,
  rowGap: number,
  render: (item: TimelineItem) => React.ReactNode,
) {
  if (!mounted) {
    return items.map(render);
  }

  const total = items.length ? items[items.length - 1].y + items[items.length - 1].height : 0;
  const spacer = (key: string, height: number) =>
    height > 0 && <div aria-hidden="true" className={styles.spacer} key={key} style={{ height }} />;
  let end: number | undefined;

  return [
    ...mounted.flatMap((index) => {
      const item = items[index];
      const gap = spacer(`spacer-${index}`, item.y - (end === undefined ? 0 : end + rowGap) - rowGap);
      end = item.y + item.height;

      return [gap, render(item)];
    }),
    spacer('spacer-end', total - (end ?? 0) - rowGap),
  ];
}

interface ColumnProps {
  columnRef: Ref<HTMLDivElement>;
  items: readonly TimelineItem[];
  mounted?: readonly number[];
  rowGap: number;
  style: CSSProperties;
}

interface TimelineLabelsProps extends ColumnProps {
  className: string;
  collapsibleGroups: boolean;
  onScroll?: UIEventHandler<HTMLDivElement>;
  onToggleGroup: (groupKey: string) => void;
  sizer?: readonly { child: boolean; row: ChartTimelineRow }[];
  /** Resumo abaixo do rotulo, na largura estreita. */
  summaries?: ReadonlyMap<string, ChartTimelineSummary | undefined>;
}

function RowText({ row, summary }: { row: ChartTimelineRow; summary: ChartTimelineSummary | undefined }) {
  return (
    <>
      <span className={styles.labelLine}>
        <span className={styles.labelText} title={row.label}>
          {row.label}
        </span>{' '}
        {row.description && <span className={styles.labelDescription}>{row.description}</span>}
      </span>
      {summary && (
        <span className={styles.labelSummary}>
          {summary.subtitle ? `${summary.title} · ${summary.subtitle}` : summary.title}
        </span>
      )}
    </>
  );
}

/** Coluna dos rotulos, em texto, cada item na altura da sua linha no desenho. O cabecalho do grupo recolhe o grupo. */
export function TimelineLabels({
  className,
  collapsibleGroups,
  columnRef,
  items,
  mounted,
  onScroll,
  onToggleGroup,
  rowGap,
  sizer,
  style,
  summaries,
}: TimelineLabelsProps) {
  return (
    <div className={`${styles.labels} ${className}`} onScroll={onScroll} ref={columnRef} style={style}>
      {spaced(items, mounted, rowGap, (item) => {
        if (item.kind === 'group') {
          const content = (
            <>
              {collapsibleGroups && (
                <IconChevronDown className={`${styles.chevron} ${item.collapsed ? styles.chevronCollapsed : ''}`} />
              )}
              <span className={styles.groupName}>{item.group.label}</span>
              <span className={styles.groupCount}>({item.rows.length})</span>
            </>
          );

          return (
            <div className={styles.groupLabel} key={`group-${item.group.key}`} style={{ height: item.height }}>
              {collapsibleGroups ? (
                <button
                  aria-expanded={!item.collapsed}
                  className={styles.groupButton}
                  onClick={() => onToggleGroup(item.group.key)}
                  type="button"
                >
                  {content}
                </button>
              ) : (
                <span className={styles.groupText}>{content}</span>
              )}
            </div>
          );
        }

        return (
          <div
            className={`${styles.rowLabel} ${item.child ? styles.childLabel : ''}`}
            key={item.row.key}
            style={{ height: item.height }}
          >
            <RowText row={item.row} summary={summaries?.get(item.row.key)} />
          </div>
        );
      })}
      {sizer && (
        <div aria-hidden="true" className={styles.sizer}>
          {sizer.map(({ child, row }) => (
            <div className={`${styles.rowLabel} ${child ? styles.childLabel : ''}`} key={row.key}>
              <RowText row={row} summary={summaries?.get(row.key)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface TimelineSummariesProps extends ColumnProps {
  /** Titulo e subtitulo na mesma linha, quando ela e baixa demais para empilhar os dois. */
  inline: boolean;
  sizer?: readonly ChartTimelineSummary[];
  summaries: ReadonlyMap<string, ChartTimelineSummary | undefined>;
}

function SummaryText({ summary }: { summary: ChartTimelineSummary }) {
  return (
    <>
      <span className={styles.summaryTitle}>{summary.title}</span>
      {summary.subtitle && <span className={styles.summarySubtitle}>{summary.subtitle}</span>}
    </>
  );
}

export function TimelineSummaries({
  columnRef,
  inline,
  items,
  mounted,
  rowGap,
  sizer,
  style,
  summaries,
}: TimelineSummariesProps) {
  const itemClass = `${styles.summaryItem} ${inline ? styles.summaryInline : ''}`;

  return (
    <div className={styles.summary} ref={columnRef} style={style}>
      {spaced(items, mounted, rowGap, (item) => {
        const summary = item.kind === 'row' ? summaries.get(item.row.key) : undefined;

        return (
          <div
            className={itemClass}
            key={item.kind === 'row' ? item.row.key : `group-${item.group.key}`}
            style={{ height: item.height }}
          >
            {summary && <SummaryText summary={summary} />}
          </div>
        );
      })}
      {sizer && (
        <div aria-hidden="true" className={styles.sizer}>
          {sizer.map((summary, index) => (
            <div className={itemClass} key={index}>
              <SummaryText summary={summary} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
