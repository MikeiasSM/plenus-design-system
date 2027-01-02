import {
  cloneElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { FocusScope } from '@react-aria/focus';
import { MenuList, type MenuItem, type MenuSection } from '../Menu/Menu';
import { openMenus } from '../Menu/openMenus';
import { usePortalContainer } from '../Portal/PortalContext';
import styles from './ContextMenu.module.css';

/** Onde o menu do navegador continua valendo; `link` inclui imagem e vídeo. */
export type ContextMenuNative = 'editable' | 'selection' | 'link';

export interface ContextMenuOpenDetails {
  /** O que abriu o menu. */
  source: 'pointer' | 'keyboard' | 'touch';
  /** O elemento clicado, tocado ou em foco. */
  target: HTMLElement;
}

type Entries = readonly (MenuItem | MenuSection)[];

export interface ContextMenuProps {
  /** Componente de link da aplicação, como no `Menu`. O padrão é `'a'`. */
  as?: ElementType;
  /** O alvo: um único elemento, que aceite eventos e `className`. */
  children: ReactElement<Record<string, unknown>>;
  /** Não intercepta nada: vale o menu do navegador. O padrão é `false`. */
  disabled?: boolean;
  /** Bloco no topo do painel, como no `Menu`. Sem ele, não há cabeçalho. */
  header?: ReactNode;
  /**
   * Os itens, ou uma função chamada a cada abertura com o elemento clicado. `null` ou lista vazia deixa o menu do
   * navegador.
   */
  items: Entries | ((target: HTMLElement) => Entries | null | undefined);
  /** Nome acessível do menu. */
  label: string;
  /** Abre com o toque longo em telas de toque e com caneta. O padrão é `true`. */
  longPress?: boolean;
  /** Duração do toque longo, em ms. O padrão é `500`. */
  longPressDelay?: number;
  /**
   * Onde o menu do navegador continua valendo. O padrão é `['editable', 'selection', 'link']`. Pelo teclado, só
   * `editable` conta: um link em foco dentro do alvo abre o menu de contexto.
   */
  native?: readonly ContextMenuNative[];
  /** Avisa cada abertura, com `details`, e cada fechamento, sem ele. */
  onOpenChange?: (open: boolean, details?: ContextMenuOpenDetails) => void;
  /** Elemento que recebe o overlay. Sem ele vale o `PortalProvider` mais próximo e, sem este, o `document.body`. */
  portalContainer?: HTMLElement | null;
}

const DEFAULT_NATIVE: readonly ContextMenuNative[] = ['editable', 'selection', 'link'];
const EDITABLE =
  'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]), textarea, [contenteditable]:not([contenteditable="false"])';
const LINK = 'a[href], img, video';
const FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled, [type=hidden]), select:not(:disabled), textarea:not(:disabled), summary, [tabindex], [contenteditable]:not([contenteditable="false"])';
const ROW = 'tr, li, [role="row"], [role="treeitem"]';
const MOVE_TOLERANCE = 10;
const RELEASE_MS = 50;

/** Eventos já tratados por um `ContextMenu` de dentro: com alvos aninhados, vale o mais interno. */
const claimed = new WeakSet<Event>();

function claim(event: Event) {
  if (claimed.has(event)) {
    return false;
  }

  claimed.add(event);
  return true;
}

function closestWithin(target: Element, selector: string, root: Element) {
  const found = target.closest<HTMLElement>(selector);
  return found && root.contains(found) ? found : null;
}

/** O canto do elemento, trazido para a parte dele que está à vista. */
function visibleCorner(target: HTMLElement) {
  const view = target.ownerDocument.defaultView ?? window;
  const corner = target.getBoundingClientRect();
  const area = { bottom: view.innerHeight, left: 0, right: view.innerWidth, top: 0 };

  const { body, documentElement } = target.ownerDocument;

  // A rolagem da página recorta na janela, e o elemento fixo não é recortado por quem o contém.
  for (let node = target; view.getComputedStyle(node).position !== 'fixed';) {
    const parent = node.parentElement;

    if (!parent || parent === body || parent === documentElement) {
      break;
    }

    node = parent;
    const { overflowX, overflowY } = view.getComputedStyle(parent);

    if (/auto|scroll|hidden|clip/.test(`${overflowX}${overflowY}`)) {
      const box = parent.getBoundingClientRect();
      area.bottom = Math.min(area.bottom, box.bottom);
      area.left = Math.max(area.left, box.left);
      area.right = Math.min(area.right, box.right);
      area.top = Math.max(area.top, box.top);
    }
  }

  return {
    x: Math.max(area.left, Math.min(corner.left, area.right)),
    y: Math.max(area.top, Math.min(corner.bottom, area.bottom)),
  };
}

const ownerOf = (element: Element | null) => element?.closest<HTMLElement>('[data-menu-owner]')?.dataset.menuOwner;

/** O foco de antes do menu de contexto que fecha neste mesmo evento, para o que se abre noutro alvo. */
const handedOver = new WeakMap<Event, HTMLElement | null>();

/** O elemento em foco, também dentro de uma raiz sombra. */
function activeElementOf(doc: Document) {
  let active = doc.activeElement;

  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }

  return active;
}

function firstFocusable(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).find(
    (element) => element.checkVisibility?.({ visibilityProperty: true }) ?? true,
  );
}

/** O elemento em foco ou, com o foco num menu, quem o recebe quando ele fechar. */
function focusBefore(active: Element | null) {
  const owner = ownerOf(active);

  return owner === undefined ? active : (openMenus.get(owner)?.returnFocus() ?? null);
}

function asElement(target: EventTarget) {
  let element = target as Element | null;

  while (element && !(element instanceof HTMLElement)) {
    element = element.parentElement;
  }

  return element;
}

function isNative(target: Element, native: readonly ContextMenuNative[]) {
  return (
    (native.includes('editable') && target.closest(EDITABLE) !== null) ||
    (native.includes('link') && target.closest(LINK) !== null)
  );
}

function isOverSelection(target: Element, x: number, y: number) {
  const selection = target.ownerDocument.getSelection();

  if (!selection || selection.isCollapsed || !selection.rangeCount) {
    return false;
  }

  const rects = selection.getRangeAt(0).getClientRects?.() ?? [];
  return Array.from(rects).some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
}

interface Gesture {
  /** O menu já abriu neste toque. */
  opened: boolean;
  /** Desiste do toque longo, sem esquecer o toque. */
  cancel: () => void;
  /** Descarta o clique que vem ao soltar. */
  swallowClick: () => void;
  end: () => void;
}

interface OpenState {
  id: number;
  x: number;
  y: number;
  /** Só com `items` em função: a lista daquela abertura. */
  entries: Entries | null;
  mark: HTMLElement;
}

export function ContextMenu({
  as: linkAs = 'a',
  children,
  disabled = false,
  header,
  items,
  label,
  longPress = true,
  longPressDelay = 500,
  native = DEFAULT_NATIVE,
  onOpenChange,
  portalContainer,
}: ContextMenuProps) {
  const container = usePortalContainer(portalContainer);
  const ownerId = useId();
  const [state, setState] = useState<OpenState | null>(null);
  const openRef = useRef(false);
  const count = useRef(0);
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const targetRef = useRef<HTMLElement | null>(null);
  const returnRef = useRef<HTMLElement | null>(null);
  const priorFocus = useRef<Element | null>(null);
  const gesture = useRef<Gesture | null>(null);

  function close(restoreFocus: boolean) {
    if (!openRef.current) {
      return;
    }

    openRef.current = false;
    setState(null);
    onOpenChange?.(false);

    if (restoreFocus && returnRef.current?.isConnected) {
      returnRef.current.focus({ preventScroll: true });
    }
  }

  function findReturnFocus(root: HTMLElement, target: HTMLElement, mark: HTMLElement) {
    const own = (element: Element | null): element is HTMLElement =>
      element instanceof HTMLElement &&
      element !== element.ownerDocument.body &&
      element.isConnected &&
      ownerOf(element) === undefined;
    const active = activeElementOf(root.ownerDocument);

    return (
      closestWithin(target, FOCUSABLE, root) ??
      [active && root.contains(active) ? active : null, priorFocus.current, focusBefore(active)].find(own) ??
      firstFocusable(mark) ??
      firstFocusable(root) ??
      null
    );
  }

  function open(
    root: HTMLElement,
    target: HTMLElement,
    x: number,
    y: number,
    source: ContextMenuOpenDetails['source'],
  ) {
    const list = typeof items === 'function' ? items(target) : items;

    if (!list?.some((entry) => 'label' in entry || entry.items.length > 0)) {
      return false;
    }

    // Com `items` em função há um alvo por item, como a linha da tabela; com lista, o alvo é o filho.
    const mark =
      typeof items === 'function'
        ? (closestWithin(target, ROW, root) ?? closestWithin(target, FOCUSABLE, root) ?? target)
        : root;
    returnRef.current = findReturnFocus(root, target, mark);

    if (openRef.current) {
      onOpenChange?.(false);
    }

    openMenus.forEach((menu, owner) => owner !== ownerId && menu.close());
    openRef.current = true;
    rootRef.current = root;
    targetRef.current = target;
    count.current += 1;
    setState({ id: count.current, x, y, entries: typeof items === 'function' ? list : null, mark });
    onOpenChange?.(true, { source, target });
    return true;
  }

  // O produto pode mudar os itens no próprio toque, como ao escolher a linha: o toque longo abre com os de agora.
  const openLatest = useRef(open);

  useEffect(() => {
    openLatest.current = open;
  });

  function startGesture(
    root: HTMLElement,
    target: HTMLElement,
    event: Pick<globalThis.PointerEvent, 'clientX' | 'clientY' | 'pointerId'>,
    timed: boolean,
  ) {
    gesture.current?.end();

    const { clientX: x, clientY: y, pointerId } = event;
    const view = root.ownerDocument.defaultView ?? window;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let releaseTimer: ReturnType<typeof setTimeout> | undefined;
    let swallowing = false;

    const swallow = (click: Event) => {
      click.stopPropagation();
      click.preventDefault();
      view.removeEventListener('click', swallow, true);
    };
    // Sem isto, o foco sairia do menu para o alvo quando o dedo soltasse.
    const keepFocus = (press: Event) => press.preventDefault();
    const move = (moved: globalThis.PointerEvent) => {
      if (moved.pointerId === pointerId && Math.hypot(moved.clientX - x, moved.clientY - y) > MOVE_TOLERANCE) {
        current.cancel();
      }
    };
    const scroll = (scrolled: Event) => {
      if (scrolled.target instanceof Node && scrolled.target.contains(target)) {
        current.cancel();
      }
    };
    const release = (released: globalThis.PointerEvent) => {
      if (released.pointerId === pointerId) {
        current.cancel();
        releaseTimer = setTimeout(current.end, RELEASE_MS);
      }
    };
    const current: Gesture = {
      opened: false,
      cancel: () => clearTimeout(timer),
      swallowClick: () => {
        current.opened = true;

        if (!swallowing) {
          swallowing = true;
          view.addEventListener('click', swallow, true);
          view.addEventListener('mousedown', keepFocus, true);
        }
      },
      end: () => {
        clearTimeout(timer);
        clearTimeout(releaseTimer);
        view.removeEventListener('click', swallow, true);
        view.removeEventListener('mousedown', keepFocus, true);
        view.removeEventListener('pointermove', move, true);
        view.removeEventListener('pointerup', release, true);
        view.removeEventListener('pointercancel', release, true);
        view.removeEventListener('scroll', scroll, true);

        if (gesture.current === current) {
          gesture.current = null;
        }
      },
    };

    view.addEventListener('pointermove', move, true);
    view.addEventListener('pointerup', release, true);
    view.addEventListener('pointercancel', release, true);
    view.addEventListener('scroll', scroll, true);
    gesture.current = current;

    if (timed) {
      timer = setTimeout(() => {
        if (target.isConnected && openLatest.current(root, target, x, y, 'touch')) {
          current.swallowClick();
        }
      }, longPressDelay);
    }
  }

  useEffect(() => () => gesture.current?.end(), []);

  useEffect(() => {
    if (disabled) {
      gesture.current?.end();
      close(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  const mark = state?.mark;

  useEffect(() => {
    mark?.setAttribute('data-context-open', '');

    return () => mark?.removeAttribute('data-context-open');
  }, [mark, state?.id]);

  const latest = useRef({ beginPress, close });

  useEffect(() => {
    latest.current = { beginPress, close };
  });

  const isOpen = state !== null;
  const emptied =
    isOpen && typeof items !== 'function' && !items.some((entry) => 'label' in entry || entry.items.length > 0);

  useEffect(() => {
    if (emptied) {
      latest.current.close(true);
    }
  }, [emptied]);

  // O `useOverlay` ignora o botão direito, e o clique com ele fora do menu o deixaria aberto.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const inMenu = (event: Event) =>
      event.composedPath().some((node) => node instanceof Element && ownerOf(node) === ownerId);
    const press = (event: globalThis.PointerEvent) => {
      if (inMenu(event)) {
        return;
      }

      const root = rootRef.current;

      if (event.button === 2) {
        handedOver.set(event, (priorFocus.current as HTMLElement | null) ?? returnRef.current);
        latest.current.close(false);
      } else if (root && event.target instanceof Node && root.contains(event.target)) {
        // O menu aberto retém o toque de fora: o toque longo noutro ponto do alvo começa aqui.
        latest.current.beginPress(root, event);
      }
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      // Sem item que receba o foco, o Esc não chegaria ao menu.
      if (event.key === 'Escape' && ownerOf(activeElementOf(document)) !== ownerId) {
        event.preventDefault();
        event.stopPropagation();
        latest.current.close(true);
      }
    };
    const block = (event: Event) => {
      if (inMenu(event)) {
        event.preventDefault();
      }
    };

    document.addEventListener('pointerdown', press, true);
    document.addEventListener('contextmenu', block, true);
    document.addEventListener('keydown', escape, true);

    return () => {
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('contextmenu', block, true);
      document.removeEventListener('keydown', escape, true);
    };
  }, [isOpen, ownerId]);

  // A âncora é um ponto sem medida, posto antes de o painel calcular a posição; absoluta, acompanha a página.
  const x = state?.x ?? 0;
  const y = state?.y ?? 0;
  const placeAnchor = useCallback(
    (node: HTMLSpanElement | null) => {
      anchorRef.current = node;

      if (node) {
        node.style.left = '0px';
        node.style.top = '0px';
        const origin = node.getBoundingClientRect();
        node.style.left = `${x - origin.left}px`;
        node.style.top = `${y - origin.top}px`;
      }
    },
    [x, y],
  );

  const own = children.props;
  /** O elemento do evento dentro do alvo; o que sobe por um portal de dentro dele fica de fora. */
  const targetOf = (event: { currentTarget: EventTarget; target: EventTarget }) => {
    const root = event.currentTarget as HTMLElement;
    const target = asElement(event.target);
    return target && root.contains(target) ? { root, target } : null;
  };

  function beginPress(root: HTMLElement, event: globalThis.PointerEvent) {
    const target = asElement(event.target as Element);

    // Um segundo dedo é gesto de outra coisa, como o zoom.
    if (!target || event.isPrimary === false || event.pointerType === 'mouse' || event.button !== 0) {
      gesture.current?.end();
      return;
    }

    startGesture(root, target, event, longPress && !isNative(target, native));
  }

  const trigger = cloneElement(children, {
    className:
      [
        own.className,
        !disabled && (longPress ? styles.longPress : styles.selectable),
        !disabled && longPress && native.includes('link') && styles.nativeLinks,
      ]
        .filter(Boolean)
        .join(' ') || undefined,
    onContextMenu: (event: MouseEvent) => {
      (own.onContextMenu as ((e: MouseEvent) => void) | undefined)?.(event);
      const hit = targetOf(event);

      if (disabled || !hit || !claim(event.nativeEvent) || event.defaultPrevented) {
        return;
      }

      const { root, target } = hit;
      const touch = gesture.current;
      const byTouch = touch !== null || (event.nativeEvent as globalThis.PointerEvent).pointerType === 'touch';

      // O toque longo já abriu; este é o `contextmenu` que o navegador dispara pelo mesmo toque.
      if (touch?.opened) {
        event.preventDefault();
        return;
      }

      if (event.shiftKey && event.button === 2) {
        return;
      }

      const pointer = event.button === 2 || event.clientX !== 0 || event.clientY !== 0;

      // Eco da tecla que já abriu o menu.
      if (!pointer && openRef.current) {
        event.preventDefault();
        return;
      }

      if (
        (byTouch && !longPress) ||
        (pointer ? isNative(target, native) : native.includes('editable') && target.closest(EDITABLE) !== null) ||
        (pointer && !byTouch && native.includes('selection') && isOverSelection(target, event.clientX, event.clientY))
      ) {
        return;
      }

      touch?.cancel();
      const point = pointer ? { x: event.clientX, y: event.clientY } : visibleCorner(target);
      const opened = open(root, target, point.x, point.y, byTouch ? 'touch' : pointer ? 'pointer' : 'keyboard');

      if (opened) {
        event.preventDefault();
        touch?.swallowClick();
      }
    },
    onKeyDown: (event: KeyboardEvent) => {
      (own.onKeyDown as ((e: KeyboardEvent) => void) | undefined)?.(event);
      const hit = targetOf(event);

      if (
        disabled ||
        !hit ||
        event.defaultPrevented ||
        event.repeat ||
        !(event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) ||
        !claim(event.nativeEvent) ||
        (native.includes('editable') && hit.target.closest(EDITABLE) !== null)
      ) {
        return;
      }

      priorFocus.current = null;
      const point = visibleCorner(hit.target);

      if (open(hit.root, hit.target, point.x, point.y, 'keyboard')) {
        event.preventDefault();
      }
    },
    onPointerDown: (event: PointerEvent) => {
      (own.onPointerDown as ((e: PointerEvent) => void) | undefined)?.(event);
      const hit = targetOf(event);

      if (disabled || !hit || !claim(event.nativeEvent)) {
        return;
      }

      priorFocus.current = handedOver.has(event.nativeEvent)
        ? handedOver.get(event.nativeEvent)!
        : focusBefore(activeElementOf(hit.root.ownerDocument));

      if (event.defaultPrevented) {
        gesture.current?.end();
      } else {
        beginPress(hit.root, event.nativeEvent);
      }
    },
  });

  return (
    <>
      {trigger}
      {state &&
        !disabled &&
        container &&
        createPortal(
          <>
            <span aria-hidden="true" className={styles.anchor} key={`anchor-${state.id}`} ref={placeAnchor} />
            <FocusScope key={state.id}>
              <MenuList
                anchorRef={anchorRef}
                container={container}
                header={header}
                initialFocus="first"
                items={state.entries ?? (typeof items === 'function' ? [] : items)}
                label={label}
                linkAs={linkAs}
                offset={2}
                onClose={close}
                ownerId={ownerId}
                returnFocusRef={returnRef}
                scrollAnchorRef={targetRef}
              />
            </FocusScope>
          </>,
          container,
        )}
    </>
  );
}
