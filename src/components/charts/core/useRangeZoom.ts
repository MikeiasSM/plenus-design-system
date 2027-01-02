import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { clampRange, panRange, zoomRange, type NumericRange, type RangeLimits } from './rangeView';

/** Quanto o ponteiro pode andar e ainda valer como clique, e não como arraste; o dedo treme mais que o mouse. */
const DRAG_SLOP = 4;
const TOUCH_SLOP = 10;
const MIN_SELECTION = 8;
const ZOOM_STEP = 1.5;
const HINT_DURATION = 1500;
const WHEEL_SENSITIVITY = 0.0025;
const WHEEL_LINE = 16;
/** Pausa da rolagem a partir da qual o próximo passo é outro gesto. */
const WHEEL_IDLE = 250;

export interface RangeZoomOptions {
  /** Posição, na unidade do eixo, em que o zoom do teclado se ancora: a marca focada. */
  anchor?: () => number | undefined;
  /** Elemento cuja borda esquerda é o x = 0 do desenho (com `axis` `y`, o topo é o y = 0); recebe os gestos. */
  areaRef: RefObject<HTMLElement | null>;
  /** Eixo do zoom; `x` por padrão. */
  axis?: 'x' | 'y';
  /** Área de dados desenhada, em px, quando `plot` se estende além dela; sem ela, vale o `plot`. */
  bounds?: NumericRange;
  enabled: boolean;
  /**
   * Eixo de passos inteiros: as faixas entregues são inteiras, a rolagem, a pinça e o arraste acumulam fração, e a
   * seleção cobre os passos tocados.
   */
  integer?: boolean;
  /** O ponteiro está sobre o eixo. */
  isAxis: (clientX: number, clientY: number) => boolean;
  limits: RangeLimits;
  onChange: (range: NumericRange | null) => void;
  /** Início e fim da área de dados, em px do desenho. */
  plot: NumericRange;
  range: NumericRange | null;
  /** O contêiner rola de lado: no toque, um dedo na área fica com a rolagem. */
  scrollsAside?: boolean;
}

interface Gesture {
  active: boolean;
  id: number;
  mode: 'pan' | 'select';
  origin: number;
  start: NumericRange;
  touch: boolean;
  x: number;
  y: number;
}

interface Pinch {
  anchor: number;
  distance: number;
  span: number;
}

/** Faixa em passos inteiros, dentro do domínio. `null` é a vista inteira. */
function wholeRange(range: NumericRange | null, { domain, minSpan }: RangeLimits): NumericRange | null {
  if (!range) {
    return null;
  }

  const total = domain.end - domain.start;
  const span = Math.min(Math.max(Math.round(range.end - range.start), Math.ceil(minSpan)), total);

  if (span >= total) {
    return null;
  }

  const start = Math.min(Math.max(Math.round(range.start), domain.start), domain.end - span);

  return { end: start + span, start };
}

function sameRange(a: NumericRange | null, b: NumericRange | null, near: number) {
  return a === null || b === null ? a === b : Math.abs(a.start - b.start) <= near && Math.abs(a.end - b.end) <= near;
}

/** A rolagem sem a tecla rola a página; a dica diz como aproximar. */
export function zoomHint() {
  const key = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl';

  return `Use ${key} + rolagem para aproximar`;
}

/**
 * Zoom num eixo: arrasto seleciona, Shift desloca, Ctrl ou ⌘ com a rolagem e dois dedos aproximam, e o teclado faz o
 * mesmo. Não guarda a vista: devolve a nova por `onChange`.
 */
export function useRangeZoom(options: RangeZoomOptions) {
  const { areaRef, limits, range, scrollsAside = false } = options;
  const vertical = options.axis === 'y';
  const integer = options.integer === true;
  const total = limits.domain.end - limits.domain.start;
  const enabled = options.enabled && limits.minSpan < total;
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState(false);
  const [selection, setSelection] = useState<{ pixels: NumericRange; values?: NumericRange } | null>(null);
  /** A vista fracionária por trás da inteira entregue, enquanto a faixa for a que saiu dela. */
  const fraction = useRef<{ domain: NumericRange; rounded: NumericRange | null; view: NumericRange } | null>(null);
  const latest = useRef(options);
  /** O valor mais novo: o do gesto em curso, mesmo antes de o produto renderizar. */
  const pending = useRef(range);
  const gesture = useRef<Gesture | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<Pinch | null>(null);
  const suppressClick = useRef(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wheelAt = useRef(-Infinity);
  const rangeStart = range?.start;
  const rangeEnd = range?.end;

  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    pending.current = latest.current.range;
  }, [rangeStart, rangeEnd]);
  useEffect(() => () => clearTimeout(hintTimer.current), []);

  const begin = () => {
    pending.current = latest.current.range;
  };
  const clamped = () => pending.current && clampRange(pending.current, latest.current.limits);
  const shown = () => clamped() ?? latest.current.limits.domain;
  const current = () => {
    const kept = fraction.current;

    if (kept && sameRange(kept.domain, latest.current.limits.domain, 0) && sameRange(kept.rounded, clamped(), 1e-9)) {
      return kept.view;
    }

    fraction.current = null;
    return shown();
  };

  function emit(next: NumericRange | null) {
    const before = clamped();
    const { domain } = latest.current.limits;
    const delivered = integer ? wholeRange(next, latest.current.limits) : next;

    if (integer) {
      fraction.current = next && { domain, rounded: delivered, view: next };
    }

    if (!sameRange(before, delivered, (domain.end - domain.start) * 1e-9)) {
      pending.current = delivered;
      latest.current.onChange(delivered);
    }
  }

  function positionAt(px: number, view: NumericRange) {
    const { plot } = latest.current;

    return view.start + ((px - plot.start) / Math.max(plot.end - plot.start, 1)) * (view.end - view.start);
  }

  const zoom = (factor: number, anchor?: number) => {
    const view = current();
    emit(zoomRange(view, factor, anchor ?? (view.start + view.end) / 2, latest.current.limits));
  };

  /** Um aperto de botão ou tecla: em passos inteiros, muda ao menos um passo até o limite. */
  function stepBy(factor: number, anchor?: number) {
    if (!integer) {
      zoom(factor, anchor);
      return;
    }

    const view = shown();
    const count = view.end - view.start;
    const wanted = Math.round(count * factor);
    const changed = factor < 1 ? Math.min(wanted, count - 1) : Math.max(wanted, count + 1);
    const { domain, minSpan } = latest.current.limits;
    const target = Math.min(Math.max(changed, minSpan), domain.end - domain.start);
    emit(zoomRange(view, target / count, anchor ?? (view.start + view.end) / 2, latest.current.limits));
  }

  function cancelSelection() {
    if (gesture.current?.mode !== 'select' || !gesture.current.active) {
      return false;
    }

    gesture.current = null;
    suppressClick.current = true;
    setSelection(null);
    setDragging(false);
    return true;
  }

  // Reatado a cada render: o elemento pode sair e voltar, como na visão em tabela. `wheel` e `touchmove` precisam de
  // `preventDefault`, que o React registra como passivo.
  useEffect(() => {
    const node = areaRef.current;

    if (!enabled || !node) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      const unit = event.deltaMode === 1 ? WHEEL_LINE : 1;
      const zooming = event.ctrlKey || event.metaKey;
      const aside = !vertical && !zooming && Math.abs(event.deltaX) > Math.abs(event.deltaY);

      if (event.timeStamp - wheelAt.current > WHEEL_IDLE) {
        begin();
      }

      if (!zooming && !aside) {
        setHint(true);
        clearTimeout(hintTimer.current);
        hintTimer.current = setTimeout(() => setHint(false), HINT_DURATION);
        return;
      }

      if (aside && !clamped()) {
        return;
      }

      event.preventDefault();
      wheelAt.current = event.timeStamp;
      const view = current();

      if (zooming) {
        const anchor = positionAt(along(event), integer ? shown() : view);
        zoom(Math.exp(event.deltaY * unit * WHEEL_SENSITIVITY), anchor);
      } else {
        const { plot } = latest.current;
        const delta = ((event.deltaX * unit) / Math.max(plot.end - plot.start, 1)) * (view.end - view.start);
        emit(panRange(view, delta, latest.current.limits));
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      const touched = gesture.current;
      const finger = event.touches[0];
      const horizontal =
        !vertical &&
        touched?.touch === true &&
        finger !== undefined &&
        (touched.active || Math.abs(finger.clientX - touched.x) > Math.abs(finger.clientY - touched.y));

      if (event.cancelable && (event.touches.length > 1 || horizontal)) {
        event.preventDefault();
      }
    };
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && cancelSelection()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    node.style.touchAction = scrollsAside || vertical ? 'pan-x pan-y' : 'pan-y';
    node.style.userSelect = 'none';
    node.style.cursor = dragging && !selection ? 'grabbing' : 'crosshair';
    node.addEventListener('wheel', onWheel, { passive: false });
    node.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onEscape, true);

    return () => {
      node.style.touchAction = '';
      node.style.userSelect = '';
      node.style.cursor = '';
      node.removeEventListener('wheel', onWheel);
      node.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onEscape, true);
    };
  });

  function along({ clientX, clientY }: { clientX: number; clientY: number }) {
    const box = areaRef.current?.getBoundingClientRect();

    return vertical ? clientY - (box?.top ?? 0) : clientX - (box?.left ?? 0);
  }

  const inPlot = (px: number) => {
    const { bounds, plot } = latest.current;
    const limit = bounds ?? plot;

    return Math.min(Math.max(px, limit.start), limit.end);
  };

  /** Os passos inteiros sob o trecho, e o realce que os cobre. */
  function snap(a: number, b: number) {
    const view = shown();
    const stepAt = (px: number) => Math.min(Math.max(Math.floor(positionAt(px, view)), view.start), view.end - 1);
    const touched = { end: stepAt(Math.max(a, b)) + 1, start: stepAt(Math.min(a, b)) };
    const { limits: bound, plot } = latest.current;
    // Menos que o mínimo cresce já no arraste: o realce e o balão mostram a faixa que será entregue.
    const values = wholeRange(clampRange(touched, bound), bound) ?? bound.domain;
    const pixelAt = (value: number) =>
      inPlot(plot.start + ((value - view.start) / (view.end - view.start)) * (plot.end - plot.start));

    return { pixels: { end: pixelAt(values.end), start: pixelAt(values.start) }, values };
  }

  function spread() {
    const [a, b] = [...fingers.current.values()];

    return {
      distance: Math.hypot(b.x - a.x, b.y - a.y) || 1,
      middle: along({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }),
    };
  }

  function finish() {
    gesture.current = null;
    setSelection(null);
    setDragging(false);
  }

  function release(event: PointerEvent<Element>, apply: boolean) {
    if (event.pointerType === 'touch') {
      fingers.current.delete(event.pointerId);

      // O dedo que sobra de uma pinça não é toque nas marcas.
      if (pinch.current) {
        event.stopPropagation();

        if (fingers.current.size === 0) {
          pinch.current = null;
        }
        return;
      }
    }

    const ended = gesture.current;

    if (!ended || ended.id !== event.pointerId) {
      return;
    }

    finish();

    if (!ended.active) {
      return;
    }

    suppressClick.current = true;
    event.currentTarget.releasePointerCapture?.(event.pointerId);

    if (apply && ended.mode === 'select') {
      const a = inPlot(ended.origin);
      const b = inPlot(along(event));

      if (Math.abs(b - a) > MIN_SELECTION) {
        const view = current();
        const chosen = integer ? snap(a, b).values : { end: positionAt(b, view), start: positionAt(a, view) };
        emit(clampRange(chosen, latest.current.limits));
      }
    }
  }

  const props = {
    onClickCapture: (event: MouseEvent) => {
      if (suppressClick.current) {
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }
    },
    onDoubleClick: (event: MouseEvent) => {
      if (enabled && options.isAxis(event.clientX, event.clientY)) {
        begin();
        emit(null);
      }
    },
    onPointerCancel: (event: PointerEvent<Element>) => release(event, false),
    onPointerDown: (event: PointerEvent<Element>) => {
      suppressClick.current = false;
      const touch = event.pointerType === 'touch';

      if (!enabled || (!touch && event.button !== 0)) {
        return;
      }

      if (touch) {
        if (event.isPrimary) {
          fingers.current.clear();
          pinch.current = null;
        }
        fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (fingers.current.size === 2) {
          finish();
          begin();
          const view = current();
          const { distance, middle } = spread();
          pinch.current = { anchor: positionAt(middle, view), distance, span: view.end - view.start };
          suppressClick.current = true;
          return;
        }

        if (fingers.current.size > 2) {
          return;
        }
      }

      begin();
      // No eixo vertical, um dedo é da rolagem da página.
      if (touch && vertical) {
        gesture.current = null;
        return;
      }

      const mode = touch
        ? options.isAxis(event.clientX, event.clientY)
          ? 'select'
          : clamped() && !scrollsAside
            ? 'pan'
            : null
        : event.shiftKey
          ? 'pan'
          : 'select';

      gesture.current = mode && {
        active: false,
        id: event.pointerId,
        mode,
        origin: along(event),
        start: current(),
        touch,
        x: event.clientX,
        y: event.clientY,
      };
    },
    onPointerMove: (event: PointerEvent<Element>) => {
      if (event.pointerType === 'touch' && fingers.current.has(event.pointerId)) {
        fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (pinch.current) {
          if (fingers.current.size === 2) {
            event.stopPropagation();
            const { anchor, distance: from, span } = pinch.current;
            const { distance, middle } = spread();
            const next = Math.min(Math.max((span * from) / distance, latest.current.limits.minSpan), total);
            const { plot } = latest.current;
            const start = anchor - ((middle - plot.start) / Math.max(plot.end - plot.start, 1)) * next;
            emit(clampRange({ end: start + next, start }, latest.current.limits));
          }
          return;
        }
      }

      const moving = gesture.current;

      if (!moving || moving.id !== event.pointerId) {
        return;
      }

      // O botão solto fora não chega como `pointerup`: sem esta saída, o arraste seguiria o ponteiro solto.
      if (!moving.touch && (event.buttons & 1) === 0) {
        release(event, false);
        return;
      }

      const dx = event.clientX - moving.x;
      const dy = event.clientY - moving.y;

      if (!moving.active) {
        if (Math.hypot(dx, dy) <= (moving.touch ? TOUCH_SLOP : DRAG_SLOP)) {
          return;
        }

        if (moving.touch && Math.abs(dy) >= Math.abs(dx)) {
          gesture.current = null;
          return;
        }

        moving.active = true;
        setDragging(true);
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }

      if (moving.mode === 'pan') {
        const { plot } = latest.current;
        const span = moving.start.end - moving.start.start;
        const moved = along(event) - moving.origin;
        emit(panRange(moving.start, (-moved / Math.max(plot.end - plot.start, 1)) * span, latest.current.limits));
        return;
      }

      const a = inPlot(moving.origin);
      const b = inPlot(along(event));
      setSelection(integer ? snap(a, b) : { pixels: { end: Math.max(a, b), start: Math.min(a, b) } });
    },
    onPointerUp: (event: PointerEvent<Element>) => release(event, true),
  };

  const view = range && clampRange(range, limits);
  const span = view ? view.end - view.start : total;
  const canReset = enabled && view !== null;

  function step(factor: number, anchor?: number) {
    begin();
    stepBy(factor, anchor);
  }

  function reset() {
    begin();
    emit(null);
  }

  return {
    canReset,
    canZoomIn: enabled && span > limits.minSpan * (1 + 1e-9),
    canZoomOut: canReset,
    dragging,
    hint,
    /** Trata `+`, `-`, `0`, Shift com as setas e Esc; `true` quando a tecla era do zoom. */
    onKeyDown: (event: KeyboardEvent<Element>) => {
      if (!enabled || event.ctrlKey || event.metaKey || event.altKey) {
        return false;
      }

      if (event.key === 'Escape') {
        if (!cancelSelection()) {
          return false;
        }
        event.preventDefault();
        return true;
      }

      const zoomIn = event.key === '+' || event.key === '=';
      const zoomOut = event.key === '-' || event.key === '_';
      const sides: Record<string, number> = vertical ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowLeft: -1, ArrowRight: 1 };
      const side = event.shiftKey ? sides[event.key] : undefined;

      if (!zoomIn && !zoomOut && event.key !== '0' && side === undefined) {
        return false;
      }

      event.preventDefault();

      // A tecla segurada continua o mesmo gesto.
      if (!event.repeat) {
        begin();
      }

      if (zoomIn || zoomOut) {
        stepBy(zoomIn ? 1 / ZOOM_STEP : ZOOM_STEP, options.anchor?.());
      } else if (side !== undefined) {
        const view = integer ? shown() : current();
        const quarter = (view.end - view.start) / 4;
        emit(panRange(view, side * (integer ? Math.max(1, Math.round(quarter)) : quarter), limits));
      } else {
        emit(null);
      }

      return true;
    },
    props,
    reset,
    /** Os passos cobertos pela seleção em andamento; só no eixo inteiro. */
    selected: selection?.values,
    /** Seleção em andamento, em px do desenho. */
    selection: selection?.pixels ?? null,
    zoomIn: () => step(1 / ZOOM_STEP),
    zoomOut: () => step(ZOOM_STEP),
  };
}
