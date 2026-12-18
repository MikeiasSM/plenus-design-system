import styles from './Chart.module.css';
import { useScrollFocusable } from '../../../hooks/useScrollFocusable';
import { thinScrollbar } from '../../../utils/scrollbar/scrollbar';

export interface ChartTableRow {
  cells: readonly string[];
  header: string;
  key: string;
}

export interface ChartTableProps {
  columns: readonly string[];
  /** Rotulo da coluna de cabecalhos de linha. Sem ele, o canto fica vazio, como numa matriz. */
  corner?: string;
  rows: readonly ChartTableRow[];
  title: string;
}

/** Leitura medida a medida de um grafico: um cabecalho por linha e um valor escrito em cada coluna. */
export function ChartTable({ columns, corner, rows, title }: ChartTableProps) {
  const rolagem = useScrollFocusable();

  return (
    <div
      aria-label={rolagem.focusable ? `Tabela: ${title}` : undefined}
      className={[styles.tableScroll, thinScrollbar].join(' ')}
      ref={rolagem.ref}
      role={rolagem.focusable ? 'region' : undefined}
      tabIndex={rolagem.focusable ? 0 : undefined}
    >
      <table className={styles.table}>
        <caption className={styles.visuallyHidden}>{title}</caption>
        <thead>
          <tr>
            {corner ? <th scope="col">{corner}</th> : <td />}
            {columns.map((column) => (
              <th className={styles.numeric} key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.header}</th>
              {row.cells.map((cell, index) => (
                <td className={styles.numeric} key={columns[index] ?? index}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
