import { useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import type { ChartMargins, ChartPlot } from './cartesianLayout';
import { CategoryZoomControls } from './CategoryZoomControls';
import styles from './CategoryZoom.module.css';
import { ChartOverview } from './ChartOverview';
import { labelFontOf, measureLabel, truncateToWidth, type LabelFont } from './measureText';
import { RangeSelection } from './RangeSelection';
import zoomStyles from './RangeZoom.module.css';
import type { CategoryZoomState } from './useCategoryZoom';
import { useRangeZoom, zoomHint } from './useRangeZoom';
import { useViewAnnouncement } from './useViewAnnouncement';
import { ZoomFooter } from './ZoomFooter';

/** O zoom que o gráfico entrega à moldura cartesiana. */
export interface CartesianZoom {
  /** Categorias nos pontos das bordas (linha, área) ou em faixas (barras, combo). */
  scale: 'band' | 'point';
  /** O eixo de valor inclui o zero; a visão geral o acompanha. */
  includeZero?: boolean;
  isHidden: (label: string) => boolean;
  /** `horizontal` tem as categorias no eixo Y. */
  orientation?: 'horizontal' | 'vertical';
  state: CategoryZoomState;
}

export interface CategoryZoomFrameOptions {
  /** O eixo das categorias está escondido: sem ele, não há duplo clique nele. */
  axisHidden: boolean;
  fillHeight: boolean;
  font?: LabelFont;
  height: number;
  interactive: boolean;
  margins: ChartMargins;
  plot: ChartPlot;
  title: string;
  zoom?: CartesianZoom;
}

const NO_ZOOM: Pick<CategoryZoomState, 'allCategories' | 'end' | 'minimum' | 'start' | 'zoomable' | 'ranged'> = {
  allCategories: [],
  end: 0,
  minimum: 1,
  ranged: false,
  start: 0,
  zoomable: false,
};

/** Folga lateral do balão da seleção: o recuo do texto e o véu em volta. */
const BALLOON_ROOM = 28;

/** Os dois nomes cortados por igual quando não cabem; o que sobra do mais curto vai para o outro. */
function fitRange(from: string, to: string, suffix: string, font: LabelFont, width: number) {
  const size = (text: string) => measureLabel(text, font, font.labelWeight);
  const join = (a: string, b: string) => (from === to ? `${a}${suffix}` : `${a} a ${b}${suffix}`);

  if (size(join(from, to)) <= width) {
    return join(from, to);
  }

  const room = width - size(join('', ''));
  const cut = (text: string, other: string) =>
    truncateToWidth(text, font, from === to ? room : Math.max(room / 2, room - size(other)), font.labelWeight);

  return join(cut(from, to), cut(to, from));
}

/** A marca da série mais perto da coluna. */
function nearestMark(root: HTMLElement, row: number, column: number) {
  const distance = (mark: Element) => Math.abs(Number(mark.getAttribute('data-mark')!.split(':')[1]) - column);

  return [...root.querySelectorAll<SVGElement>(`[data-mark^="${row}:"]`)].sort((a, b) => distance(a) - distance(b))[0];
}

/** Gesto, controles, visão geral, seleção e anúncio do zoom, a partir da geometria já calculada pela moldura. */
export function useCategoryZoomFrame({
  axisHidden,
  fillHeight,
  font,
  height,
  interactive,
  margins,
  plot,
  title,
  zoom,
}: CategoryZoomFrameOptions) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [overviewBusy, setOverviewBusy] = useState(false);
  const state = zoom?.state;
  const { allCategories, end, minimum, ranged, start, zoomable } = state ?? NO_ZOOM;
  const total = allCategories.length;
  const count = total > 0 ? end - start + 1 : 0;
  const vertical = zoom?.orientation === 'horizontal';
  const length = vertical ? plot.height : plot.width;
  const origin = vertical ? margins.top : margins.left;
  const points = zoom?.scale === 'point';
  const step = points ? length / Math.max(count - 1, 1) : 0;
  const inert = total <= minimum;

  const engine = useRangeZoom({
    anchor: () => {
      const mark = document.activeElement?.closest('[data-mark]');
      const column = areaRef.current?.contains(mark ?? null)
        ? mark?.getAttribute('data-mark')?.split(':')[1]
        : undefined;

      return column === undefined ? undefined : start + Number(column) + 0.5;
    },
    areaRef,
    axis: vertical ? 'y' : 'x',
    bounds: { end: origin + length, start: origin },
    enabled: zoomable && total > 0,
    integer: true,
    isAxis: (clientX, clientY) => {
      const box = areaRef.current?.getBoundingClientRect();

      if (!box || axisHidden) {
        return false;
      }

      return vertical ? clientX - box.left <= margins.left : clientY - box.top >= margins.top + plot.height;
    },
    limits: { domain: { end: Math.max(total, 1), start: 0 }, minSpan: minimum },
    onChange: (range) => state?.setRange(range && { end: range.end - 1, start: range.start }),
    plot: { end: origin + length + step / 2, start: origin - step / 2 },
    range: total > 0 && count < total ? { end: end + 1, start } : null,
  });

  const textOf = (from: number, to: number) =>
    from === to ? allCategories[from] : `${allCategories[from]} a ${allCategories[to]}`;
  const announcement = useViewAnnouncement(
    count < total
      ? `Faixa de ${textOf(start, end)}: ${count} de ${total} categorias`
      : `Vista inteira: ${total} categorias`,
    engine.dragging || overviewBusy,
  );

  // A marca é a posição no recorte: quando ele muda, o foco vai com a categoria, ou para a mais próxima à vista.
  const focused = useRef<{ index: number; row: number } | null>(null);
  useLayoutEffect(() => {
    const node = areaRef.current;
    const kept = focused.current;

    if (!node || !kept) {
      return;
    }

    const target = nearestMark(node, kept.row, kept.index - start) ?? node;

    // Foco que não muda de elemento não avisa o gráfico, que soltou o realce com a troca.
    if (target === document.activeElement) {
      target.blur();
    }

    target.focus({ preventScroll: true });
  }, [start, end]);
  // A marca que saiu do desenho, como numa recarga, não avisa `blur`: sem isto, a volta dos dados puxaria o foco.
  useLayoutEffect(() => {
    if (!areaRef.current?.contains(document.activeElement)) {
      focused.current = null;
    }
  });

  if (!zoom || !state) {
    return {};
  }

  const wrapDrawing = zoomable
    ? (drawing: ReactNode) => (
        <div
          aria-label={`Zoom de ${title}: as teclas mais e menos aproximam e afastam, zero volta à vista inteira, Shift com as setas desloca`}
          className={styles.area}
          onBlurCapture={() => {
            focused.current = null;
          }}
          onFocusCapture={(event: FocusEvent<HTMLDivElement>) => {
            const mark = event.target.closest('[data-mark]')?.getAttribute('data-mark')?.split(':').map(Number);

            focused.current = mark ? { index: start + mark[1], row: mark[0] } : null;
          }}
          // Na captura: Shift com as setas é do zoom, e não do percurso das marcas.
          onKeyDownCapture={(event: KeyboardEvent<HTMLDivElement>) => {
            if (engine.onKeyDown(event)) {
              event.stopPropagation();
            }
          }}
          ref={areaRef}
          role="group"
          tabIndex={inert ? undefined : interactive ? -1 : 0}
          {...engine.props}
        >
          {drawing}
          {engine.hint && (
            <span aria-hidden="true" className={zoomStyles.hint}>
              {zoomHint()}
            </span>
          )}
        </div>
      )
    : undefined;

  const selected = engine.selected;
  const overlay = engine.selection && selected && (
    <RangeSelection
      axis={vertical ? 'y' : 'x'}
      bottom={margins.top + plot.height}
      font={font ?? labelFontOf(null)}
      label={fitRange(
        allCategories[selected.start],
        allCategories[selected.end - 1],
        ` (${selected.end - selected.start})`,
        font ?? labelFontOf(null),
        margins.left + plot.width - BALLOON_ROOM,
      )}
      left={margins.left}
      selection={engine.selection}
      top={margins.top}
      width={margins.left + plot.width}
    />
  );

  const footer = (state.showControls || state.overview) && total > 0 && (
    <ZoomFooter
      controls={
        state.showControls && (
          <CategoryZoomControls
            canReset={engine.canReset}
            canZoomIn={engine.canZoomIn}
            canZoomOut={engine.canZoomOut}
            categories={allCategories}
            end={end}
            minimum={minimum}
            onRange={state.setRange}
            onReset={engine.reset}
            onZoomIn={engine.zoomIn}
            onZoomOut={engine.zoomOut}
            rangeText={textOf(start, end)}
            start={start}
          />
        )
      }
      drawingHeight={height}
      fillHeight={fillHeight}
      overview={
        state.overview && (
          <ChartOverview
            categories={allCategories}
            end={end}
            includeZero={zoom.includeZero}
            isHidden={zoom.isHidden}
            minimum={minimum}
            onBusy={setOverviewBusy}
            onChange={state.setRange}
            series={vertical ? state.allSeries.map(({ label, values }) => ({ label, values })) : state.allSeries}
            start={start}
          />
        )
      }
    />
  );

  return {
    dragging: engine.dragging,
    footer: footer || undefined,
    overlay: overlay || undefined,
    resetKey: count < total ? `${start}:${end}` : '',
    status: ranged ? (
      <span className={styles.srOnly} role="status">
        {announcement}
      </span>
    ) : undefined,
    wrapDrawing,
  };
}
