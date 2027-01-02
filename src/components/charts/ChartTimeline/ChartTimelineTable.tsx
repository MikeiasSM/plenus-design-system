import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ChartTimelineSummary } from './ChartTimeline';
import styles from './ChartTimeline.module.css';
import tableStyles from './ChartTimelineTable.module.css';
import { rowWindow } from './rowWindow';
import { useMergedRefs } from '../../../hooks/useMergedRefs';
import { useScrollFocusable } from '../../../hooks/useScrollFocusable';
import { thinScrollbar } from '../../../utils/scrollbar/scrollbar';

export interface TimelineTableEntry {
  color: string;
  dependsOn?: string;
  duration: string;
  end: string;
  name: string;
  progress?: string;
  start: string;
}

export interface TimelineTableRow {
  description?: string;
  entries: readonly TimelineTableEntry[];
  key: string;
  label: string;
  /** A linha tem registros, mas nenhum no período à vista. */
  outOfRange?: boolean;
  summary?: ChartTimelineSummary;
}

/** Linha ainda por ler: `read` só é chamada para o que a tabela desenha. */
export interface TimelineTableSource {
  entryCount: number;
  key: string;
  read: () => TimelineTableRow;
}

interface ChartTimelineTableProps {
  emptyRowLabel: string;
  height?: number;
  overscan: number;
  period?: string;
  rows: readonly TimelineTableSource[];
  showDependencies: boolean;
  showProgress: boolean;
  title: string;
  virtualized: boolean;
}

/** Linhas de tabela de uma linha do gráfico: o cabeçalho dela e uma por registro, ou a do aviso de vazio. */
const rowsOf = (source: TimelineTableSource) => 1 + Math.max(source.entryCount, 1);

/** Leitura medida a medida do grafico: uma secao por linha, com o rotulo, a descricao e o resumo no cabecalho dela. */
export function ChartTimelineTable({
  emptyRowLabel,
  height,
  overscan,
  period,
  rows,
  showDependencies,
  showProgress,
  title,
  virtualized,
}: ChartTimelineTableProps) {
  const columns = 4 + Number(showProgress) + Number(showDependencies);
  const rolagem = useScrollFocusable();
  const region = virtualized || rolagem.focusable;
  const scroller = useRef<HTMLDivElement | null>(null);
  const ref = useMergedRefs<HTMLDivElement>(rolagem.ref, scroller);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewHeight, setViewHeight] = useState(0);
  const [rowHeight, setRowHeight] = useState(0);
  const measuredFont = useRef('');

  // Posição de cada seção, em linhas de tabela.
  const sections = useMemo(() => {
    let total = 0;

    return {
      items: rows.map((source) => {
        const item = { height: rowsOf(source), y: total };
        total += item.height;
        return item;
      }),
      total,
    };
  }, [rows]);

  const measure = useCallback(() => {
    const element = scroller.current;

    if (!element) {
      return;
    }

    setViewHeight(element.clientHeight);

    const section = element.querySelector<HTMLTableSectionElement>('tbody[data-section]');

    if (section) {
      const measured = section.getBoundingClientRect().height / section.rows.length;
      const { fontFamily, fontSize, lineHeight } = getComputedStyle(section);
      const font = `${fontFamily} ${fontSize} ${lineHeight}`;

      if (measured && font !== measuredFont.current) {
        measuredFont.current = font;
        setRowHeight(measured);
      }
    }
  }, []);

  useLayoutEffect(() => {
    if (!virtualized) {
      return;
    }

    measure();

    if (typeof ResizeObserver === 'undefined' || !scroller.current) {
      return;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(scroller.current);

    const head = scroller.current.querySelector('thead');

    if (head) {
      observer.observe(head);
    }

    return () => observer.disconnect();
  }, [measure, rows, virtualized]);

  const visible = !virtualized
    ? { end: rows.length, start: 0 }
    : rowHeight
      ? rowWindow(sections.items, { overscan, scrollTop: scrollTop / rowHeight, viewHeight: viewHeight / rowHeight })
      : { end: Math.min(1 + Math.max(overscan, 0), rows.length), start: 0 };

  const spacer = (count: number) =>
    rowHeight > 0 &&
    count > 0 && (
      <tbody aria-hidden="true" className={tableStyles.spacer}>
        <tr style={{ height: count * rowHeight }}>
          <td className={tableStyles.spacerCell} colSpan={columns} />
        </tr>
      </tbody>
    );

  const clipped = (text: string | undefined) => (virtualized ? text : undefined);

  /** Posição na tabela inteira, contando o cabeçalho das colunas. */
  const rowIndex = (section: number, line: number) => (virtualized ? sections.items[section].y + line + 2 : undefined);

  return (
    <div
      aria-label={region ? `Tabela: ${title}` : undefined}
      className={[styles.tableScroll, thinScrollbar, virtualized && tableStyles.virtual].filter(Boolean).join(' ')}
      onScroll={virtualized ? (event) => setScrollTop(event.currentTarget.scrollTop) : undefined}
      ref={ref}
      role={region ? 'region' : undefined}
      style={virtualized && height !== undefined ? { height, maxHeight: height } : undefined}
      tabIndex={region ? 0 : undefined}
    >
      <table
        aria-rowcount={virtualized ? sections.total + 1 : undefined}
        className={virtualized ? `${styles.table} ${tableStyles.fixed}` : styles.table}
      >
        <caption className={styles.visuallyHidden}>{period ? `${title}, ${period}` : title}</caption>
        {virtualized && (
          <colgroup>
            <col />
            <col className={tableStyles.measure} span={3 + Number(showProgress)} />
            {showDependencies && <col className={tableStyles.dependsOn} />}
          </colgroup>
        )}
        <thead>
          <tr aria-rowindex={virtualized ? 1 : undefined}>
            <th scope="col">Série</th>
            <th className={styles.numeric} scope="col">
              Início
            </th>
            <th className={styles.numeric} scope="col">
              Fim
            </th>
            <th className={styles.numeric} scope="col">
              Duração
            </th>
            {showProgress && (
              <th className={styles.numeric} scope="col">
                Progresso
              </th>
            )}
            {showDependencies && <th scope="col">Depende de</th>}
          </tr>
        </thead>
        {spacer(sections.items[visible.start]?.y ?? 0)}
        {rows.slice(visible.start, visible.end).map((source, offset) => {
          const section = visible.start + offset;
          const row = source.read();
          const summary = row.summary && [row.summary.title, row.summary.subtitle].filter(Boolean).join(', ');
          const extra = [row.description, summary].filter(Boolean).join(' · ');

          return (
            <tbody data-section={virtualized ? '' : undefined} key={source.key}>
              <tr aria-rowindex={rowIndex(section, 0)}>
                <th
                  className={styles.tableRowHeader}
                  colSpan={columns}
                  scope="rowgroup"
                  title={clipped([row.label, extra].filter(Boolean).join(' '))}
                >
                  {row.label}
                  {extra && (
                    <>
                      {' '}
                      <span className={styles.tableRowExtra}>{extra}</span>
                    </>
                  )}
                </th>
              </tr>
              {row.entries.map((entry, index) => (
                <tr aria-rowindex={rowIndex(section, index + 1)} key={index}>
                  <td title={clipped(entry.name)}>
                    <span aria-hidden="true" className={styles.tableSwatch} style={{ background: entry.color }} />
                    {entry.name}
                  </td>
                  <td className={styles.numeric}>{entry.start}</td>
                  <td className={styles.numeric}>{entry.end}</td>
                  <td className={styles.numeric}>{entry.duration}</td>
                  {showProgress && <td className={styles.numeric}>{entry.progress}</td>}
                  {showDependencies && <td title={clipped(entry.dependsOn)}>{entry.dependsOn}</td>}
                </tr>
              ))}
              {row.entries.length === 0 && (
                <tr aria-rowindex={rowIndex(section, 1)}>
                  <td className={styles.tableEmpty} colSpan={columns}>
                    {row.outOfRange ? 'Fora da faixa' : emptyRowLabel}
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}
        {spacer(sections.total - (sections.items[visible.end]?.y ?? sections.total))}
      </table>
    </div>
  );
}
