import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type FocusEvent,
  type PointerEvent,
} from 'react';
import type { ChartPlot, MarkVisibility } from './cartesianLayout';
import type { ChartLegendPosition } from './ChartLegend';
import { useTweenedNumbers } from './useTweenedNumbers';

/** Reserva dos tokens `--pl-speed-2` e `--pl-ease`, para quando o estilo computado não os traz. */
const DURATION = 180;
const EASE = [0.2, 0.6, 0.3, 1] as const;
const NO_HOVER = '(hover: none)';

export interface LegendRevealOptions {
  /** Altura imposta pelo contêiner: o desenho já ocupa o que sobra. */
  fillHeight: boolean;
  /** Há legenda a mostrar: entradas suficientes e não está na visão em tabela. */
  hasLegend: boolean;
  position: ChartLegendPosition;
  showLegend: MarkVisibility;
}

/** Medida natural da legenda, o vão do corpo e a largura dele. */
export interface LegendSize {
  bodyWidth: number;
  gap: number;
  height: number;
  width: number;
}

export interface LegendReveal {
  /** Largura do corpo com a legenda nele; 0 quando ela saiu, porque a última medida pode ser de outra largura. */
  bodyWidth: number;
  /** Altura, em px, a somar ao desenho de altura fixa: o lugar que a legenda de cima ou de baixo deixou. */
  extraHeight: number;
  /** Ponteiro e foco da figura; vazio fora do `onHover`. */
  figureProps: Pick<ComponentPropsWithRef<'figure'>, 'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur'>;
  /** O lado efetivo: `none` quando `showLegend="hidden"` ou `legend="none"`. */
  position: ChartLegendPosition;
  /** 0 escondida, 1 à vista. Fora do `onHover`, sempre 1. */
  progress: number;
  /** A legenda se revela: `onHover`, com lado e com entradas. */
  active: boolean;
  /** Lê a medida da legenda no contêiner dela; `null` quando ele sai. */
  measure: (content: HTMLElement | null) => void;
  /** O lugar que a legenda toma à vista: o medido, quando há; senão, a estimativa. */
  room: (estimate: ChartPlot, availableWidth?: number) => ChartPlot;
  size: LegendSize | null;
  /** Para onde a passagem vai. */
  target: 0 | 1;
}

interface Timing {
  duration: number;
  easing: (t: number) => number;
}

/** Curva de Bézier do CSS, resolvida por bisseção. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;

  return (x: number) => {
    let low = 0;
    let high = 1;

    for (let step = 0; step < 24; step += 1) {
      const middle = (low + high) / 2;

      if (at(x1, x2, middle) < x) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return at(y1, y2, (low + high) / 2);
  };
}

const KEYWORDS: Record<string, readonly [number, number, number, number]> = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
  'ease-out': [0, 0, 0.58, 1],
  linear: [0, 0, 1, 1],
};

function timingOf(node: Element): Timing {
  const style = getComputedStyle(node);
  const speed = style.getPropertyValue('--pl-speed-2').trim();
  const number = Number.parseFloat(speed);
  const duration = Number.isFinite(number) ? number * (speed.endsWith('ms') ? 1 : 1000) : DURATION;
  const ease = style.getPropertyValue('--pl-ease').trim();
  const points = /^cubic-bezier\(([^)]+)\)$/.exec(ease)?.[1].split(',').map(Number);
  const [x1, y1, x2, y2] = points?.length === 4 && points.every(Number.isFinite) ? points : (KEYWORDS[ease] ?? EASE);

  return { duration, easing: bezier(x1, y1, x2, y2) };
}

function noHoverQuery() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(NO_HOVER)
    : undefined;
}

function subscribeNoHover(notify: () => void) {
  const query = noHoverQuery();
  query?.addEventListener?.('change', notify);

  return () => query?.removeEventListener?.('change', notify);
}

const readNoHover = () => noHoverQuery()?.matches ?? false;

function focusVisible(element: Element) {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

function pixels(value: string) {
  return Number.parseFloat(value) || 0;
}

/**
 * Legenda `onHover`: ponteiro ou foco visível na figura a revelam, e `progress` caminha entre escondida e à vista nos
 * dois sentidos. Em tela sem ponteiro que paire, fica à vista.
 */
export function useLegendReveal({ fillHeight, hasLegend, position, showLegend }: LegendRevealOptions): LegendReveal {
  const side: ChartLegendPosition = showLegend === 'hidden' ? 'none' : position;
  const onHover = showLegend === 'onHover' && side !== 'none';
  const active = onHover && hasLegend;
  const lateral = side === 'left' || side === 'right';
  const noHover = useSyncExternalStore(subscribeNoHover, readNoHover, () => false);
  const [pointer, setPointer] = useState(false);
  const [focus, setFocus] = useState(false);
  // Sem tempo lido ainda não houve gesto: a primeira pintura não anima.
  const [timing, setTiming] = useState<Timing | null>(null);
  const [measured, setMeasured] = useState<{ beside: boolean; mounted: boolean; size: LegendSize | null }>({
    beside: false,
    mounted: false,
    size: null,
  });
  const figure = useRef<Element | null>(null);
  const focused = useRef<Element | null>(null);
  const requested = pointer || focus ? 1 : 0;
  const [tweened = 0] = useTweenedNumbers([requested], {
    duration: timing?.duration ?? 0,
    easing: timing?.easing,
  });
  const progress = active && !noHover ? Math.min(Math.max(tweened, 0), 1) : 1;

  const start = useCallback((node: Element | null) => {
    if (node) {
      figure.current = node;
      setTiming(timingOf(node));
    }
  }, []);

  useEffect(() => {
    if (!onHover || !pointer) {
      return;
    }

    const release = (event: Event) => {
      if (figure.current && !figure.current.contains(event.target as Node)) {
        start(figure.current);
        setPointer(false);
      }
    };

    document.addEventListener('pointerdown', release);
    return () => document.removeEventListener('pointerdown', release);
  }, [onHover, pointer, start]);

  const releaseRemoved = useCallback(() => {
    if (focused.current && !focused.current.isConnected) {
      focused.current = null;
      setFocus(false);
    }
  }, []);

  // O elemento em foco que sai do DOM não avisa `blur`.
  useEffect(() => {
    releaseRemoved();
  });

  const measure = useCallback((content: HTMLElement | null) => {
    const slot = content?.parentElement;
    const body = slot?.parentElement;

    if (!content || !body) {
      setMeasured((current) => (current.mounted ? { ...current, mounted: false } : current));
      return;
    }

    const style = getComputedStyle(content);
    const bodyStyle = getComputedStyle(body);
    const row = bodyStyle.flexDirection === 'row';
    const size: LegendSize = {
      bodyWidth: body.clientWidth,
      gap: pixels(row ? bodyStyle.columnGap : bodyStyle.rowGap),
      height: pixels(style.height) || content.offsetHeight,
      width: pixels(style.width) || content.offsetWidth,
    };

    setMeasured((current) =>
      current.mounted &&
      current.beside === row &&
      current.size &&
      (Object.keys(size) as (keyof LegendSize)[]).every((key) => Math.abs(current.size![key] - size[key]) < 0.5)
        ? current
        : { beside: row, mounted: true, size },
    );
  }, []);

  const { mounted } = measured;
  const size = measured.beside === lateral ? measured.size : null;
  const extraHeight =
    active && !fillHeight && !lateral && mounted && size ? (1 - progress) * (size.height + size.gap) : 0;

  const room = (estimate: ChartPlot, availableWidth?: number): ChartPlot => {
    // A medida de uma legenda que saiu só vale na largura em que foi tirada.
    const stale = !mounted && !lateral && availableWidth !== undefined && size?.bodyWidth !== availableWidth;

    if (!active || !size || size.height === 0 || stale) {
      return estimate;
    }

    return {
      height: !lateral && fillHeight ? size.height + size.gap : 0,
      width: lateral ? size.width + size.gap : 0,
    };
  };

  return {
    active,
    bodyWidth: active && mounted ? (size?.bodyWidth ?? 0) : 0,
    extraHeight,
    figureProps: onHover
      ? {
          onBlur: (event: FocusEvent<HTMLElement>) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              start(event.currentTarget);
              setFocus(false);
            }
          },
          onFocus: (event: FocusEvent<HTMLElement>) => {
            focused.current = event.target;

            if (focusVisible(event.target)) {
              start(event.currentTarget);
              setFocus(true);
            }
          },
          onPointerEnter: (event: PointerEvent<HTMLElement>) => {
            start(event.currentTarget);
            setPointer(true);
          },
          onPointerLeave: (event: PointerEvent<HTMLElement>) => {
            if (event.pointerType !== 'touch') {
              start(event.currentTarget);
              setPointer(false);
            }
          },
        }
      : {},
    measure,
    position: side,
    progress,
    room,
    size,
    target: active && !noHover ? requested : 1,
  };
}
