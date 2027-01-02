import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useMergedRefs } from '../../../hooks/useMergedRefs';
import { useScrollFocusable } from '../../../hooks/useScrollFocusable';
import { isDevelopment } from '../../../utils/isDevelopment';
import { thinScrollbar } from '../../../utils/scrollbar/scrollbar';
import {
  declaredSizes,
  distribute,
  fit,
  isCollapsed,
  isCollapsedValue,
  limitsOf,
  moveSeparator,
  parseSize,
  stepSeparator,
  toDeclaredUnits,
  type PanelSize,
} from './splitterMath';
import styles from './Splitter.module.css';

export type { PanelSize } from './splitterMath';

export interface SplitterPanelProps extends ComponentPropsWithRef<'div'> {
  /** Tamanho do painel recolhido. Padrão: 0, com o conteúdo `inert`. */
  collapsedSize?: PanelSize;
  /** Permite recolher, por Enter na divisória ou arrastando além de metade do caminho até o mínimo. Padrão: `false`. */
  collapsible?: boolean;
  /** Tamanho inicial: número em px, fixo, ou porcentagem do que sobra dos painéis em px. Padrão: partes iguais. */
  defaultSize?: PanelSize;
  /** Nome do painel, usado no nome da divisória: "Redimensionar navegação". */
  label: string;
  /** Maior tamanho, em px ou em porcentagem do espaço total. Padrão: `'100%'`. */
  maxSize?: PanelSize;
  /** Menor tamanho, em px ou em porcentagem do espaço total. Padrão: 0. */
  minSize?: PanelSize;
  /** Ao recolher e ao restaurar por ação da pessoa. */
  onCollapsedChange?: (collapsed: boolean) => void;
}

export interface SplitterProps extends ComponentPropsWithRef<'div'> {
  /** Dois ou mais `Splitter.Panel`; as divisórias são desenhadas entre eles. */
  children: ReactNode;
  /** Tamanhos iniciais, não controlados. Posição ausente usa o `defaultSize` do painel. */
  defaultSizes?: readonly PanelSize[];
  /** Divisórias fora do Tab e sem arrasto. Padrão: `false`. */
  disabled?: boolean;
  /** Ao soltar o ponteiro, a cada tecla e no duplo clique: é onde o produto grava. */
  onSizesCommit?: (sizes: PanelSize[]) => void;
  /**
   * Durante o arrasto e a cada tecla, com cada painel na unidade em que foi declarado. O recolhido sai com o
   * próprio `collapsedSize`, para continuar recolhido noutra largura.
   */
  onSizesChange?: (sizes: PanelSize[]) => void;
  /** Direção em que os painéis se enfileiram. Na vertical, o pai precisa de altura definida. Padrão: `'horizontal'`. */
  orientation?: 'horizontal' | 'vertical';
  /** O duplo clique volta o par vizinho à proporção declarada. Padrão: `true`. */
  resetOnDoubleClick?: boolean;
  /** Tamanhos controlados. Posição ausente usa o `defaultSize` do painel. */
  sizes?: readonly PanelSize[];
  /** Largura do contêiner, em px, abaixo da qual os painéis se empilham sem divisórias. Padrão: não empilha. */
  stackBelow?: number;
  /** px por seta; com Shift, cinco vezes. Padrão: 16. */
  step?: number;
  /** Pega visível na divisória. Padrão: `true`. */
  withHandle?: boolean;
}

interface Panel {
  key: string;
  props: SplitterPanelProps;
}

/** Só descreve o painel: quem desenha é o `Splitter`, a partir das propriedades. */
function SplitterPanel(_props: SplitterPanelProps): ReactNode {
  return null;
}

/** Achata fragmentos guardando a posição na chave, para o conteúdo não remontar quando um painel entra ou sai. */
function collectPanels(children: ReactNode, prefix: string, panels: Panel[], others: unknown[]) {
  for (const child of Children.toArray(children)) {
    if (isValidElement<SplitterPanelProps>(child) && child.type === SplitterPanel) {
      panels.push({ key: `${prefix}${child.key}`, props: child.props });
    } else if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      collectPanels(child.props.children, `${prefix}${child.key}/`, panels, others);
    } else {
      others.push(child);
    }
  }
}

const cssSize = (size: PanelSize) => (typeof size === 'number' ? `${size}px` : size);

/** Antes de medir, o flex reparte px e % como o cálculo fará. */
function unmeasuredStyle(
  panel: SplitterPanelProps,
  size: PanelSize,
  sizes: readonly PanelSize[],
  vertical: boolean,
  collapsed: boolean,
): CSSProperties {
  if (collapsed) {
    return { flex: `0 0 ${cssSize(parseSize(panel.collapsedSize) ? panel.collapsedSize! : 0)}` };
  }

  const parsed = parseSize(size)!;
  const weights = sizes.reduce<number>((total, item) => {
    const other = parseSize(item)!;
    return total + (other.pct ? other.value : 0);
  }, 0);
  const style: CSSProperties = {
    flex: parsed.pct
      ? `${weights ? (parsed.value / weights) * 100 : 0} 1 0px`
      : weights
        ? `0 1 ${parsed.value}px`
        : `${parsed.value} 1 0px`,
  };

  if (parseSize(panel.minSize)) {
    style[vertical ? 'minHeight' : 'minWidth'] = cssSize(panel.minSize!);
  }

  if (parseSize(panel.maxSize)) {
    style[vertical ? 'maxHeight' : 'maxWidth'] = cssSize(panel.maxSize!);
  }

  return style;
}

interface PanelViewProps {
  collapsed: boolean;
  elementId: string;
  inert: boolean;
  layout: CSSProperties | undefined;
  elements: RefObject<Map<string, HTMLDivElement>>;
  panel: SplitterPanelProps;
  panelKey: string;
}

function PanelView({ collapsed, elementId, elements, inert, layout, panel, panelKey }: PanelViewProps) {
  const {
    className,
    collapsedSize: _collapsedSize,
    collapsible: _collapsible,
    defaultSize: _defaultSize,
    id,
    label,
    maxSize: _maxSize,
    minSize: _minSize,
    onCollapsedChange: _onCollapsedChange,
    ref,
    style,
    ...props
  } = panel;
  const scroll = useScrollFocusable();
  const register = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) {
        elements.current.set(panelKey, element);
      }

      return () => {
        elements.current.delete(panelKey);
      };
    },
    [elements, panelKey],
  );
  const mergedRef = useMergedRefs(register, scroll.ref, ref);
  const focusable = scroll.focusable && !collapsed;

  return (
    <div
      aria-label={focusable ? label : undefined}
      role={focusable ? 'region' : undefined}
      tabIndex={focusable ? 0 : undefined}
      {...props}
      className={[styles.panel, thinScrollbar, className].filter(Boolean).join(' ')}
      data-collapsed={collapsed || undefined}
      id={id ?? elementId}
      inert={inert || props.inert}
      ref={mergedRef}
      style={{ ...style, ...layout }}
    />
  );
}

interface Drag {
  emitted: PanelSize[] | null;
  index: number;
  internal: Record<string, PanelSize>;
  last: number[];
  origin: number[];
  pointerId: number;
  start: number;
}

/** A última vez que um painel esteve aberto, para o Enter voltar a ela. */
interface OpenLayout {
  /** Os tamanhos logo depois de recolher; se nada mudou desde então, todos os painéis voltam. */
  after?: readonly number[];
  before: readonly number[];
  panels: string;
  size: number;
  total: number;
}

const same = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((size, index) => Math.abs(size - b[index]) < 0.5);

/** Painéis repartidos por divisórias arrastáveis, no padrão WAI-ARIA Window Splitter. */
export function Splitter({
  children,
  className,
  defaultSizes,
  disabled = false,
  onSizesChange,
  onSizesCommit,
  orientation = 'horizontal',
  ref,
  resetOnDoubleClick = true,
  sizes,
  stackBelow,
  step = 16,
  style,
  withHandle = true,
  ...props
}: SplitterProps) {
  const panels: Panel[] = [];
  const others: unknown[] = [];
  collectPanels(children, '', panels, others);

  const baseId = useId();
  const vertical = orientation === 'vertical';
  const root = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(root, ref);
  const panelElements = useRef(new Map<string, HTMLDivElement>());
  const separatorElements = useRef(new Map<number, HTMLDivElement>());
  const inertBefore = useRef(new Set<string>());
  const lastOpen = useRef(new Map<string, OpenLayout>());
  const drag = useRef<Drag | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [measure, setMeasure] = useState({ height: 0, width: 0 });
  const [internal, setInternal] = useState<Record<string, PanelSize>>(() =>
    Object.fromEntries(
      panels.flatMap((panel, index) => (defaultSizes?.[index] === undefined ? [] : [[panel.key, defaultSizes[index]]])),
    ),
  );

  const stacked = !!stackBelow && measure.width > 0 && measure.width < stackBelow;
  const total = Math.max(0, (vertical ? measure.height : measure.width) - Math.max(0, panels.length - 1));
  const measured = total > 0 && !stacked;

  const declared = declaredSizes(panels.map((panel) => panel.props.defaultSize));
  const known = panels.map((panel, index) => {
    const value = sizes ? sizes[index] : internal[panel.key];
    return parseSize(value) ? value : panel.props.defaultSize;
  });
  const spare = known.reduce<number>((rest, size) => {
    const parsed = parseSize(size);
    return parsed?.pct ? rest - parsed.value : rest;
  }, 100);
  // Quem não tem tamanho guardado nem declarado fica com o que falta para 100%.
  const filled = declaredSizes(known);
  const values = panels.map((_, index) => (spare > 0 || parseSize(known[index]) ? filled[index] : declared[index]));
  const held = panels.map((panel, index) =>
    isCollapsedValue({ ...panel.props, collapsible: !!panel.props.collapsible }, values[index]),
  );
  const limits = panels.map((panel) => limitsOf({ ...panel.props, collapsible: !!panel.props.collapsible }, total));
  const percent = declared.map((size) => parseSize(size)!.pct);
  const settle = (wanted: readonly number[], holding?: readonly boolean[]) =>
    fit(wanted, limits, percent, total, holding);
  const pixels = measured ? settle(distribute(values, total), held) : [];
  const collapsedNow = panels.map((panel, index) => {
    if (stacked || !panel.props.collapsible) {
      return false;
    }

    if (measured) {
      return isCollapsed(limits[index], pixels[index]);
    }

    return held[index];
  });
  const inert = panels.map(
    (panel, index) => collapsedNow[index] && !(parseSize(panel.props.collapsedSize)?.value ?? 0),
  );
  const toUnits = (sizes: readonly number[]) =>
    toDeclaredUnits(
      sizes,
      declared,
      limits,
      panels.map((panel) => panel.props),
    );
  const primary = (index: number) =>
    !panels[index].props.collapsible && panels[index + 1].props.collapsible ? index + 1 : index;

  const ignored = others.length > 0;

  useEffect(() => {
    if (ignored && isDevelopment()) {
      console.warn('Splitter: o filho que não é um `Splitter.Panel` é ignorado.');
    }
  }, [ignored]);

  useLayoutEffect(() => {
    const element = root.current!;
    const read = () => {
      const space = getComputedStyle(element);
      const inner = (size: number, ...sides: string[]) =>
        Math.max(0, size - sides.reduce((sum, side) => sum + (Number.parseFloat(side) || 0), 0));
      const width = inner(element.clientWidth, space.paddingLeft, space.paddingRight);
      const height = inner(element.clientHeight, space.paddingTop, space.paddingBottom);

      setMeasure((current) => (current.width === width && current.height === height ? current : { height, width }));
    };

    read();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(read);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // O foco que estava num painel que virou `inert` vai para a divisória dele.
  useLayoutEffect(() => {
    const now = new Set<string>();

    panels.forEach((panel, index) => {
      if (!inert[index]) {
        return;
      }

      now.add(panel.key);

      if (
        !inertBefore.current.has(panel.key) &&
        panelElements.current.get(panel.key)?.contains(document.activeElement)
      ) {
        const own = index < panels.length - 1 && primary(index) === index ? index : index - 1;
        separatorElements.current.get(Math.max(0, own))?.focus({ preventScroll: true });
      }
    });

    inertBefore.current = now;
  });

  const panelKeys = panels.map((panel) => panel.key).join(' ');

  // No arrasto, o tamanho anterior é o de antes dele, e não o último passo.
  useEffect(() => {
    if (!measured || drag.current) {
      return;
    }

    panels.forEach((panel, index) => {
      const saved = lastOpen.current.get(panel.key);

      if (!collapsedNow[index]) {
        lastOpen.current.set(panel.key, { before: pixels, panels: panelKeys, size: pixels[index], total });
      } else if (saved && !saved.after) {
        saved.after = pixels;
      }
    });
  });

  // A divisória arrastada saiu do documento: o `lostpointercapture` não chega a ela, e o gesto acaba aqui.
  useLayoutEffect(() => {
    const current = drag.current;

    if (!current) {
      return;
    }

    drag.current = null;
    setDraggingKey(null);

    // Com outra lista de painéis, os tamanhos emitidos já não correspondem a ela.
    if (current.emitted && stacked) {
      onSizesCommit?.(current.emitted);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelKeys, stacked]);

  function announceCollapse(before: readonly number[], after: readonly number[]) {
    panels.forEach((panel, index) => {
      const was = isCollapsed(limits[index], before[index]);
      const is = isCollapsed(limits[index], after[index]);

      if (was === is) {
        return;
      }

      panel.props.onCollapsedChange?.(is);
    });
  }

  function apply(before: readonly number[], wanted: readonly number[]) {
    if (before.every((size, index) => Math.abs(size - wanted[index]) < 0.01)) {
      return null;
    }

    const next = settle(wanted);
    const out = toUnits(next);

    announceCollapse(before, next);
    setInternal((current) => ({
      ...current,
      ...Object.fromEntries(panels.map((panel, index) => [panel.key, out[index]])),
    }));
    onSizesChange?.(out);

    return out;
  }

  function change(wanted: readonly number[]) {
    const out = apply(pixels, wanted);

    if (out) {
      onSizesCommit?.(out);
    }
  }

  /** O par vizinho da divisória com o painel `panel` medindo `size`. */
  function withSize(index: number, panel: number, size: number) {
    const pair = pixels[index] + pixels[index + 1];
    const next = [...pixels];
    next[index] = panel === index ? size : pair - size;
    next[index + 1] = pair - next[index];

    return next;
  }

  /** Alcance do painel principal sem sair dos limites dele nem dos do vizinho. */
  function reach(index: number) {
    const panel = primary(index);
    const other = panel === index ? index + 1 : index;
    const pair = pixels[index] + pixels[index + 1];
    const min = Math.max(limits[panel].min, pair - limits[other].max);
    const max = Math.min(limits[panel].max, pair - limits[other].min);

    return { max: Math.max(min, max), min, pair, panel };
  }

  function toggle(index: number) {
    const { max, min, pair, panel } = reach(index);
    const limit = limits[panel];

    if (!limit.collapsible) {
      return;
    }

    if (!isCollapsed(limit, pixels[panel])) {
      change(withSize(index, panel, limit.collapsed));
      return;
    }

    const saved = lastOpen.current.get(panels[panel].key);

    if (saved?.after && saved.total === total && saved.panels === panelKeys && same(saved.after, pixels)) {
      change(saved.before);
      return;
    }

    const wanted = saved
      ? percent[panel]
        ? (saved.size / saved.total) * total
        : saved.size
      : distribute(declared, total)[panel];
    const size = Math.min(Math.max(wanted, min), max);

    change(withSize(index, panel, isCollapsed(limit, size) ? Math.min(pair / 2, max) : size));
  }

  function direction() {
    return !vertical && getComputedStyle(root.current!).direction === 'rtl' ? -1 : 1;
  }

  /** Com `transform: scale` num ancestral, o ponteiro anda na medida da tela, e o painel na do layout. */
  function scale() {
    const element = root.current!;
    const box = element.getBoundingClientRect();
    const ratio = vertical ? box.height / element.offsetHeight : box.width / element.offsetWidth;

    return Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
  }

  function endDrag(cancelled: boolean, pointerId?: number) {
    const current = drag.current;

    if (!current || (pointerId !== undefined && current.pointerId !== pointerId)) {
      return;
    }

    drag.current = null;
    setDraggingKey(null);

    if (!current.emitted) {
      return;
    }

    if (!cancelled) {
      onSizesCommit?.(current.emitted);
      return;
    }

    announceCollapse(current.last, current.origin);
    setInternal(current.internal);
    onSizesChange?.(toUnits(current.origin));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>, index: number) {
    if (event.key === 'Escape' && drag.current) {
      event.preventDefault();
      event.stopPropagation();
      endDrag(true);
      return;
    }

    if (disabled || !measured || drag.current || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const less = vertical ? 'ArrowUp' : 'ArrowLeft';
    const more = vertical ? 'ArrowDown' : 'ArrowRight';

    if (event.key === less || event.key === more) {
      event.preventDefault();
      const size = (Number.isFinite(step) && step > 0 ? step : 16) * (event.shiftKey ? 5 : 1);
      const delta = (event.key === more ? size : -size) * direction();
      change(stepSeparator(pixels, limits, index, delta));
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const { max, min, panel } = reach(index);
      change(withSize(index, panel, event.key === 'Home' ? min : max));
    } else if (event.key === 'Enter' && limits[primary(index)].collapsible) {
      event.preventDefault();

      if (!event.repeat) {
        toggle(index);
      }
    }
  }

  function handleDoubleClick(index: number) {
    if (disabled || !resetOnDoubleClick || !measured) {
      return;
    }

    const target = settle(distribute(declared, total));
    const pair = pixels[index] + pixels[index + 1];
    const both = target[index] + target[index + 1];
    const size = !percent[index]
      ? target[index]
      : !percent[index + 1]
        ? pair - target[index + 1]
        : pair * (both ? target[index] / both : 0.5);

    change(moveSeparator(pixels, limits, index, size));
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>, index: number) {
    if (disabled || !measured || event.button !== 0 || drag.current) {
      return;
    }

    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = {
      emitted: null,
      index,
      internal,
      last: pixels,
      origin: pixels,
      pointerId: event.pointerId,
      start: vertical ? event.clientY : event.clientX,
    };
    setDraggingKey(panels[index].key);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;

    if (!current || current.pointerId !== event.pointerId || disabled || !measured) {
      return;
    }

    const delta = (((vertical ? event.clientY : event.clientX) - current.start) / scale()) * direction();
    const next = moveSeparator(current.origin, limits, current.index, current.origin[current.index] + delta);
    const out = apply(current.last, next);

    if (out) {
      current.last = next;
      current.emitted = out;
    }
  }

  const percentOf = (size: number) => (total ? Math.round((size / total) * 100) : 0);

  function separator(index: number) {
    const panel = primary(index);
    const { label, id } = panels[panel].props;
    const range = measured ? reach(index) : null;
    const collapsed = collapsedNow[panel];
    const parsed = parseSize(values[panel])!;
    const min = range ? percentOf(limits[panel].collapsible ? limits[panel].collapsed : range.min) : 0;
    const max = range ? Math.max(min, percentOf(range.max)) : 100;
    const now = range ? percentOf(pixels[panel]) : collapsed ? 0 : parsed.pct ? Math.round(parsed.value) : 50;

    return (
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- o separator focável é um widget no WAI-ARIA
      <div
        aria-controls={id ?? `${baseId}panel-${panel}`}
        aria-disabled={disabled || undefined}
        aria-label={`Redimensionar ${label}`}
        aria-orientation={vertical ? 'horizontal' : 'vertical'}
        aria-valuemax={max}
        aria-valuemin={min}
        aria-valuenow={Math.min(Math.max(now, min), max)}
        aria-valuetext={
          collapsed ? `${label} recolhido` : range ? `${Math.round(pixels[panel])} pixels, ${now}%` : undefined
        }
        className={styles.separator}
        data-dragging={draggingKey === panels[index].key || undefined}
        key={`separator:${panels[index].key}`}
        ref={(element) => {
          if (element) {
            separatorElements.current.set(index, element);
          }

          return () => {
            separatorElements.current.delete(index);
          };
        }}
        role="separator"
        tabIndex={disabled ? -1 : 0}
        onDoubleClick={() => handleDoubleClick(index)}
        onKeyDown={(event) => handleKeyDown(event, index)}
        onLostPointerCapture={(event) => endDrag(false, event.pointerId)}
        onPointerCancel={(event) => endDrag(true, event.pointerId)}
        onPointerDown={(event) => handlePointerDown(event, index)}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => endDrag(false, event.pointerId)}
      >
        {withHandle && <span aria-hidden="true" className={styles.handle} />}
      </div>
    );
  }

  return (
    <div
      {...props}
      className={[styles.root, className].filter(Boolean).join(' ')}
      data-disabled={disabled || undefined}
      data-dragging={draggingKey !== null || undefined}
      data-orientation={stacked ? 'stacked' : orientation}
      ref={mergedRef}
      style={stacked ? { ...style, height: 'auto' } : style}
    >
      {panels.flatMap((panel, index) => {
        const view = (
          <PanelView
            collapsed={collapsedNow[index]}
            elementId={`${baseId}panel-${index}`}
            inert={inert[index]}
            key={`panel:${panel.key}`}
            layout={
              stacked
                ? undefined
                : measured
                  ? { flex: `0 1 ${pixels[index]}px` }
                  : unmeasuredStyle(panel.props, values[index], values, vertical, collapsedNow[index])
            }
            elements={panelElements}
            panel={panel.props}
            panelKey={panel.key}
          />
        );

        return stacked || index === panels.length - 1 ? [view] : [view, separator(index)];
      })}
    </div>
  );
}

Splitter.Panel = SplitterPanel;
