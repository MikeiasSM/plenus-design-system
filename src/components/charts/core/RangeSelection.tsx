import { measureLabel, type LabelFont } from './measureText';
import type { NumericRange } from './rangeView';
import styles from './RangeZoom.module.css';

const PADDING_X = 8;
const PADDING_Y = 4;
const OFFSET = 8;
/** Quanto o véu do balão sobra em volta dele. */
const HALO = 6;

export interface RangeSelectionProps {
  bottom: number;
  font: LabelFont;
  /** Período selecionado, já formatado. */
  label: string;
  /** Início e fim, em px do desenho. */
  selection: NumericRange;
  top: number;
  width: number;
}

/** Seleção de um período em andamento: o resto coberto pelo véu e o balão com as datas. Vai dentro do SVG. */
export function RangeSelection({ bottom, font, label, selection, top, width }: RangeSelectionProps) {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const height = Math.max(bottom - top, 0);
  const boxWidth = measureLabel(label, font, font.labelWeight) + PADDING_X * 2;
  const boxHeight = font.lineHeight + PADDING_Y * 2;
  const boxX = Math.max(Math.min((start + end - boxWidth) / 2, width - boxWidth - HALO), HALO);
  const boxY = top + OFFSET;

  return (
    <g aria-hidden="true" className={styles.selectionLayer}>
      <rect className={styles.shade} height={height} width={Math.max(start, 0)} x={0} y={top} />
      <rect className={styles.shade} height={height} width={Math.max(width - end, 0)} x={end} y={top} />
      <rect className={styles.selection} height={height} width={end - start} x={start} y={top} />
      <rect
        className={styles.balloonVeil}
        height={boxHeight + HALO * 2}
        rx={HALO + 2}
        width={boxWidth + HALO * 2}
        x={boxX - HALO}
        y={boxY - HALO}
      />
      <rect className={styles.balloon} height={boxHeight} rx={4} width={boxWidth} x={boxX} y={boxY} />
      <text
        className={styles.balloonText}
        dominantBaseline="central"
        textAnchor="middle"
        x={boxX + boxWidth / 2}
        y={boxY + boxHeight / 2}
      >
        {label}
      </text>
    </g>
  );
}
