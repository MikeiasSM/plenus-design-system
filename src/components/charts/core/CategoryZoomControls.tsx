import { useState } from 'react';
import { Button } from '../../actions/Button';
import { ButtonIcon } from '../../actions/ButtonIcon';
import { Select } from '../../forms/Select';
import { IconZoomIn, IconZoomOut } from '../../icons/icons';
import styles from './CategoryZoom.module.css';
import type { ChartVisibleRange } from './useCategoryZoom';

export interface CategoryZoomControlsProps {
  canReset: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  categories: readonly string[];
  /** Fim da faixa, índice incluído. */
  end: number;
  minimum: number;
  onRange: (range: ChartVisibleRange) => void;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  /** A faixa escrita, como "abr a jul". */
  rangeText: string;
  start: number;
}

/** A linha abaixo do gráfico: a faixa escrita, os botões e a escolha por dois campos. */
export function CategoryZoomControls({
  canReset,
  canZoomIn,
  canZoomOut,
  categories,
  end,
  minimum,
  onRange,
  onReset,
  onZoomIn,
  onZoomOut,
  rangeText,
  start,
}: CategoryZoomControlsProps) {
  const [picking, setPicking] = useState(false);
  const total = categories.length;
  const inert = total <= minimum;
  const full = 'a vista já é a inteira';
  // O valor é o índice: rótulos repetidos continuam distintos.
  const options = categories.map((label, index) => ({ label, value: String(index) }));

  return (
    <div aria-label="Faixa visível" className={styles.controls} role="group">
      <div className={styles.bar} data-zoom-bar="">
        <span className={styles.range}>
          {rangeText}
          <span className={styles.count}>
            {end - start + 1} de {total}
          </span>
        </span>
        <ButtonIcon
          disabled={!canZoomIn}
          disabledReason={canZoomIn ? undefined : 'a faixa já é a menor possível'}
          icon={<IconZoomIn size={14} />}
          label="Aproximar"
          onClick={onZoomIn}
          size="sm"
        />
        <ButtonIcon
          disabled={!canZoomOut}
          disabledReason={canZoomOut ? undefined : full}
          icon={<IconZoomOut size={14} />}
          label="Afastar"
          onClick={onZoomOut}
          size="sm"
        />
        <Button
          disabled={!canReset}
          disabledReason={canReset ? undefined : full}
          onClick={onReset}
          size="sm"
          variant="secondary"
        >
          Vista inteira
        </Button>
        <Button
          aria-expanded={picking}
          disabled={inert}
          disabledReason={inert ? 'não há faixa menor a escolher' : undefined}
          onClick={() => setPicking((open) => !open)}
          size="sm"
          variant="ghost"
        >
          Escolher faixa
        </Button>
      </div>
      {picking && !inert && (
        <div aria-label="Escolher faixa" className={styles.picker} role="group">
          <Select
            label="De"
            onValueChange={(value) =>
              onRange({ end: Math.max(end, Number(value) + minimum - 1), start: Number(value) })
            }
            options={options.slice(0, total - minimum + 1)}
            size="sm"
            value={String(start)}
          />
          <Select
            label="Até"
            onValueChange={(value) =>
              onRange({ end: Number(value), start: Math.min(start, Number(value) - minimum + 1) })
            }
            options={options.slice(minimum - 1)}
            size="sm"
            value={String(end)}
          />
        </div>
      )}
    </div>
  );
}
