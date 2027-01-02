import { useMemo, useRef, useState } from 'react';
import type { ChartCategoryHover } from './useHoveredBand';
import type { ChartMarkClick } from './useMarkNavigation';

/** Faixa visível das categorias: índices de `categories`, com as duas pontas incluídas. */
export interface ChartVisibleRange {
  start: number;
  end: number;
}

/** Propriedades de zoom comuns a `ChartLine`, `ChartArea`, `ChartBar` e `ChartCombo`. */
export interface ChartZoomProps {
  /**
   * Liga a seleção de faixa por arrasto, o deslocamento com Shift, a rolagem com Ctrl ou ⌘, a pinça, o duplo clique no
   * eixo das categorias, o teclado (+, -, 0, Shift com as setas e Esc) e os controles abaixo do gráfico.
   */
  zoomable?: boolean;
  /**
   * Faixa visível controlada; `null` é a vista inteira. Vale também sem `zoomable`. A faixa é ajustada ao mínimo e ao
   * tamanho de `categories`.
   */
  visibleRange?: ChartVisibleRange | null;
  /** Faixa inicial enquanto o produto não controla `visibleRange`. Vale também sem `zoomable`. */
  defaultVisibleRange?: ChartVisibleRange | null;
  /** Faixa nova pedida por um gesto, um botão, o teclado ou a visão geral; `null` é a vista inteira. */
  onVisibleRangeChange?: (range: ChartVisibleRange | null) => void;
  /** Visão geral abaixo do gráfico, com as séries inteiras, a janela e duas alças. Só com `zoomable`. */
  overview?: boolean;
  /** Linha com a faixa escrita e os botões de zoom; ligada por padrão. Só com `zoomable`. */
  showZoomControls?: boolean;
  /** Menor número de categorias à vista; 2 por padrão. */
  minVisibleCategories?: number;
}

/** Faixa de índices inteiros, dentro de `total` e com ao menos `min`. `null` é a vista inteira, também se inválida. */
export function normalizeVisibleRange(
  range: ChartVisibleRange | null | undefined,
  total: number,
  min: number,
): ChartVisibleRange | null {
  if (!range || total <= 0 || !Number.isFinite(range.start) || !Number.isFinite(range.end)) {
    return null;
  }

  const clamp = (value: number, high: number) => Math.min(Math.max(value, 0), high);
  let start = clamp(Math.round(Math.min(range.start, range.end)), total - 1);
  let end = clamp(Math.round(Math.max(range.start, range.end)), total - 1);

  if (end - start + 1 < min) {
    start = clamp(start, total - min);
    end = start + min - 1;
  }

  return start === 0 && end === total - 1 ? null : { end, start };
}

export function minVisible(value: number, total: number) {
  const wanted = Number.isFinite(value) ? Math.round(value) : 2;

  return Math.min(Math.max(wanted, 1), Math.max(total, 1));
}

export interface CategoryZoomOptions<Series> extends ChartZoomProps {
  categories: readonly string[];
  onHover?: (category: ChartCategoryHover | null) => void;
  onMarkClick?: (mark: ChartMarkClick) => void;
  series: readonly Series[];
}

/** O que a moldura precisa para os controles, o gesto e a visão geral. */
export interface CategoryZoomState {
  allCategories: readonly string[];
  allSeries: readonly OverviewSeries[];
  end: number;
  minimum: number;
  overview: boolean;
  ranged: boolean;
  setRange: (range: ChartVisibleRange | null) => void;
  showControls: boolean;
  start: number;
  zoomable: boolean;
}

export interface OverviewSeries {
  axis?: 'left' | 'right';
  label: string;
  values: readonly (number | null)[];
}

/**
 * Recorta `categories` e `series` na faixa visível. Sem faixa, devolve as mesmas referências. `onHover` e
 * `onMarkClick` voltam embrulhados, com o `index` do array completo.
 */
export function useCategoryZoom<Series extends OverviewSeries>({
  categories,
  defaultVisibleRange = null,
  minVisibleCategories = 2,
  onHover,
  onMarkClick,
  onVisibleRangeChange,
  overview = false,
  series,
  showZoomControls = true,
  visibleRange,
  zoomable = false,
}: CategoryZoomOptions<Series>) {
  const [internal, setInternal] = useState(defaultVisibleRange);
  const total = categories.length;
  const minimum = minVisible(minVisibleCategories, total);
  const controlled = visibleRange !== undefined;
  const view = normalizeVisibleRange(controlled ? visibleRange : internal, total, minimum);
  const start = view?.start ?? 0;
  const end = view ? view.end : Math.max(total - 1, 0);

  const sliced = view !== null;
  const ranged = zoomable || visibleRange !== undefined || defaultVisibleRange !== null;

  const shownCategories = useMemo(
    () => (sliced ? categories.slice(start, end + 1) : categories),
    [categories, end, sliced, start],
  );
  const shownSeries = useMemo(
    () => (sliced ? series.map((item) => ({ ...item, values: item.values.slice(start, end + 1) })) : series),
    [end, series, sliced, start],
  );

  // No zoom a posição no eixo é a do índice: meses de anos seguidos repetem o rótulo.
  const keys = useMemo(
    () => (ranged ? shownCategories.map((_, index) => String(index)) : shownCategories),
    [ranged, shownCategories],
  );

  /** A faixa mais nova: a visão geral e o gesto pedem outra antes de o produto renderizar. */
  const latest = useRef(view);
  latest.current = view;

  function setRange(next: ChartVisibleRange | null) {
    const normalized = normalizeVisibleRange(next, total, minimum);
    const now = latest.current;

    if (normalized?.start === now?.start && normalized?.end === now?.end) {
      return;
    }

    if (!controlled) {
      latest.current = normalized;
      setInternal(normalized);
    }

    onVisibleRangeChange?.(normalized);
  }

  const state: CategoryZoomState = {
    allCategories: categories,
    allSeries: series,
    end,
    minimum,
    overview: zoomable && overview,
    ranged,
    setRange,
    showControls: zoomable && showZoomControls,
    start,
    zoomable,
  };

  return {
    categories: shownCategories,
    /** O domínio da escala das categorias, na ordem delas. */
    keys,
    onHover:
      onHover && ((hover: ChartCategoryHover | null) => onHover(hover && { ...hover, index: hover.index + start })),
    onMarkClick: onMarkClick && ((mark: ChartMarkClick) => onMarkClick({ ...mark, index: mark.index + start })),
    // Sem faixa, a chave não muda com os dados: o realce segue como antes do zoom.
    rangeKey: view ? `${start}:${end}` : '',
    series: shownSeries,
    state,
  };
}
