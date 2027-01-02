import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import styles from './CategoryZoom.module.css';
import type { ChartVisibleRange, OverviewSeries } from './useCategoryZoom';

const HEIGHT = 40;
const PADDING = 3;

type Handle = 'end' | 'start' | 'window';

export interface ChartOverviewProps {
  categories: readonly string[];
  /** Fim da janela, índice incluído. */
  end: number;
  /** A escala parte do zero; `false` a ajusta ao dado, como no gráfico. */
  includeZero?: boolean;
  isHidden: (label: string) => boolean;
  minimum: number;
  /** Arraste em andamento, para a região viva esperar. */
  onBusy?: (busy: boolean) => void;
  onChange: (range: ChartVisibleRange | null) => void;
  series: readonly OverviewSeries[];
  start: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** As séries visíveis inteiras, uma escala por eixo de valor; o valor ausente interrompe a linha. */
function paths(series: readonly OverviewSeries[], count: number, includeZero: boolean) {
  const scales = new Map<string, { high: number; low: number }>();

  series.forEach((item) => {
    const key = item.axis ?? 'left';
    const scale = scales.get(key) ?? (includeZero ? { high: 0, low: 0 } : { high: -Infinity, low: Infinity });

    item.values.forEach((value) => {
      if (value !== null && Number.isFinite(value)) {
        scale.high = Math.max(scale.high, value);
        scale.low = Math.min(scale.low, value);
      }
    });
    scales.set(key, scale);
  });

  return series.map((item) => {
    const { high, low } = scales.get(item.axis ?? 'left')!;
    const span = high - low || 1;
    let open = false;

    return item.values
      .map((value, index) => {
        if (value === null || !Number.isFinite(value)) {
          open = false;
          return '';
        }

        const x = ((index + 0.5) / count) * 100;
        const y = HEIGHT - PADDING - ((value - low) / span) * (HEIGHT - PADDING * 2);
        const command = open ? `L${x} ${y}` : `M${x} ${y}h0.01`;

        open = true;
        return command;
      })
      .join('');
  });
}

/**
 * A série inteira em miniatura, com a janela visível e duas alças. Clique fora da janela a centraliza ali, caminho de
 * ponteiro único sem arraste.
 */
export function ChartOverview({
  categories,
  end,
  includeZero = true,
  isHidden,
  minimum,
  onBusy,
  onChange,
  series,
  start,
}: ChartOverviewProps) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ end: number; from: number; handle: Handle; id: number; start: number } | null>(null);
  const [moving, setMoving] = useState<Handle | null>(null);
  const [pointed, setPointed] = useState<Handle | null>(null);
  const busy = useRef(onBusy);
  const count = categories.length;
  const percent = (index: number) => (index / count) * 100;
  const size = end - start + 1;

  const apply = (first: number, last: number) => onChange({ end: last, start: first });

  useEffect(() => {
    busy.current = onBusy;
  });
  // Sair no meio do arraste não deixa a região viva à espera.
  useEffect(() => () => busy.current?.(false), []);

  function indexAt(clientX: number) {
    const bounds = box.current!.getBoundingClientRect();

    return clamp(((clientX - bounds.left) / (bounds.width || 1)) * count, 0, count);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button > 0) {
      return;
    }

    const target = (event.target as Element).closest<HTMLElement>('[data-handle]');
    const index = indexAt(event.clientX);
    let handle = target?.dataset.handle as Handle | undefined;
    let first = start;
    let last = end;

    if (!handle) {
      first = clamp(Math.round(index - size / 2), 0, count - size);
      last = first + size - 1;
      apply(first, last);
      handle = 'window';
    }

    drag.current = { end: last, from: index, handle, id: event.pointerId, start: first };
    setMoving(handle);
    onBusy?.(true);
    box.current?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    target?.focus();
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;

    if (!current || current.id !== event.pointerId) {
      return;
    }

    const index = indexAt(event.clientX);

    if (current.handle === 'start') {
      apply(clamp(Math.round(index), 0, current.end - minimum + 1), current.end);
    } else if (current.handle === 'end') {
      apply(current.start, clamp(Math.round(index) - 1, current.start + minimum - 1, count - 1));
    } else {
      const shift = clamp(Math.round(index - current.from), -current.start, count - 1 - current.end);
      apply(current.start + shift, current.end + shift);
    }
  }

  function release() {
    if (drag.current) {
      drag.current = null;
      setMoving(null);
      onBusy?.(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent, handle: Handle) {
    const page = Math.max(1, Math.round(count / 10));
    const shift = {
      ArrowDown: -1,
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      End: count,
      Home: -count,
      PageDown: -page,
      PageUp: page,
    }[event.key];

    if (shift === undefined) {
      return;
    }

    event.preventDefault();

    if (handle === 'start') {
      apply(clamp(start + shift, 0, end - minimum + 1), end);
    } else if (handle === 'end') {
      apply(start, clamp(end + shift, start + minimum - 1, count - 1));
    } else {
      const first = clamp(start + shift, 0, count - size);
      apply(first, first + size - 1);
    }
  }

  const visible = series.filter((item) => !isHidden(item.label));
  const active = moving ?? pointed;
  const center = active === 'start' ? percent(start) : active === 'end' ? percent(end + 1) : percent(start + size / 2);
  const focusable = (handle: Handle) => ({
    'data-handle': handle,
    onBlur: () => setPointed(null),
    onFocus: () => setPointed(handle),
    onKeyDown: (event: KeyboardEvent) => handleKeyDown(event, handle),
    onPointerEnter: (event: PointerEvent) => event.pointerType === 'mouse' && setPointed(handle),
    onPointerLeave: () => setPointed(null),
    role: 'slider',
    tabIndex: 0,
  });
  const edge = (handle: 'end' | 'start') => {
    const index = handle === 'start' ? start : end;
    const side = handle === 'start' ? styles.atStart : styles.atEnd;

    return (
      <Fragment>
        <div
          {...focusable(handle)}
          aria-label={handle === 'start' ? 'Início da faixa' : 'Fim da faixa'}
          aria-orientation="horizontal"
          aria-valuemax={handle === 'start' ? end - minimum + 2 : count}
          aria-valuemin={handle === 'start' ? 1 : start + minimum}
          aria-valuenow={index + 1}
          aria-valuetext={categories[index]}
          className={`${styles.handle} ${side}`}
        />
        <span aria-hidden="true" className={`${styles.grip} ${side}`} />
      </Fragment>
    );
  };

  return (
    <div
      aria-label="Visão geral"
      className={styles.overview}
      onLostPointerCapture={release}
      onPointerCancel={release}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      ref={box}
      role="group"
      style={{ '--from': `${percent(start)}%`, '--to': `${percent(end + 1)}%` } as CSSProperties}
    >
      <svg aria-hidden="true" className={styles.lines} preserveAspectRatio="none" viewBox={`0 0 100 ${HEIGHT}`}>
        {paths(visible, count, includeZero).map((d, index) => (
          <path className={styles.line} d={d} key={index} />
        ))}
      </svg>
      <div className={`${styles.outside} ${styles.before}`} />
      <div className={`${styles.outside} ${styles.after}`} />
      <div
        {...focusable('window')}
        aria-label="Posição da faixa"
        aria-valuemax={count - size + 1}
        aria-valuemin={1}
        aria-valuenow={start + 1}
        aria-valuetext={`${categories[start]} a ${categories[end]}`}
        className={styles.window}
      />
      <div aria-hidden="true" className={styles.frame} />
      {edge('start')}
      {edge('end')}
      <div aria-hidden="true" className={`${styles.veil} ${active ? styles.veilActive : ''}`} />
      {active && (
        <div
          aria-hidden="true"
          className={styles.balloon}
          style={{ left: `${center}%`, transform: `translateX(-${center}%)` }}
        >
          <span className={styles.balloonName}>{categories[start]}</span> a{' '}
          <span className={styles.balloonName}>{categories[end]}</span>
          <span className={styles.balloonCount}>
            {size} de {count}
          </span>
        </div>
      )}
    </div>
  );
}
