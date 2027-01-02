import { changesTree, locate } from './tree';
import type { DropMark, TreeList } from './groups';
import type { SortableListMove } from './types';

/** Distância, em px, a partir da qual o aperto na alça vira arrasto. */
export const THRESHOLD = 5;
const OPEN_DELAY = 600;
const EDGE = 36;
const STEP = 8;
/** Altura, em px, da faixa abaixo da última linha que vale como o fim da raiz. */
const END_BAND = 20;

export type MoveCheck = 'ok' | 'same' | 'refused';

export function checkMove(source: TreeList, target: TreeList, move: SortableListMove): MoveCheck {
  const place = locate(source.items, move.key);

  if (!place) {
    return 'refused';
  }

  if (move.targetKey !== null) {
    const destination = locate(target.items, move.targetKey);

    if (
      !destination ||
      move.targetKey === move.key ||
      destination.ancestors.some((ancestor) => ancestor.key === move.key)
    ) {
      return 'refused';
    }
  }

  if (source === target && !changesTree(target.items, move)) {
    return 'same';
  }

  return target.canDrop && !target.canDrop(move) ? 'refused' : 'ok';
}

export function requestOf(
  source: TreeList,
  target: TreeList,
  grouped: boolean,
  move: Pick<SortableListMove, 'key' | 'targetKey' | 'position'>,
): SortableListMove {
  return grouped ? { ...move, from: source.listId, to: target.listId } : move;
}

interface Over {
  list: TreeList;
  mark: DropMark;
}

export interface DragOptions {
  autoScroll: () => boolean;
  grouped: () => boolean;
  handle: HTMLElement;
  key: string;
  lists: () => TreeList[];
  onEnd: () => void;
  onStart: () => void;
  pointerId: number;
  source: TreeList;
  x: number;
  y: number;
}

export interface DragSession {
  stop: () => void;
}

/** Do mais próximo para fora. Uma camada fixa fica parada quando a página rola: a busca termina nela. */
function scrollersOf(from: Element | null, doc: Document, view: Window) {
  const boxes: Element[] = [];
  const overflowOf = (node: Element) => view.getComputedStyle(node).overflowY;

  for (let node = from; node && node !== doc.documentElement; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(overflowOf(node))) {
      boxes.push(node);
    }

    if (view.getComputedStyle(node).position === 'fixed') {
      return { boxes, page: false };
    }
  }

  const root = overflowOf(doc.documentElement);
  const page = root === 'visible' ? overflowOf(doc.body) : root;

  return { boxes, page: !/hidden|clip/.test(page) };
}

export function startDragSession({
  autoScroll,
  grouped,
  handle,
  key,
  lists,
  onEnd,
  onStart,
  pointerId,
  source,
  x,
  y,
}: DragOptions): DragSession {
  const doc = handle.ownerDocument;
  const view = doc.defaultView!;
  // A alça pode sair do documento durante o gesto, quando o pai dela é recolhido.
  const root = handle.getRootNode() as Document | ShadowRoot;
  const point = { x, y };
  let dragging = false;
  let over: Over | null = null;
  let frame = 0;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let under: { element: Element | null; top?: number } = { element: null };

  function elementAt() {
    return root.elementFromPoint?.(point.x, Math.min(view.innerHeight - 1, Math.max(0, point.y))) ?? null;
  }

  function lastBottom(list: TreeList) {
    return Math.max(...[...list.rows.values()].map((row) => row.getBoundingClientRect().bottom));
  }

  function isJustBelow(list: TreeList) {
    if (!list.element || list.rows.size === 0) {
      return false;
    }

    const { left, right } = list.element.getBoundingClientRect();
    const bottom = lastBottom(list);

    return (
      point.x >= left &&
      point.x <= right &&
      point.y > bottom - 1 &&
      point.y <= bottom + END_BAND &&
      // A última linha recortada pela rolagem ou coberta por outra camada não vale.
      list.element.contains(root.elementFromPoint?.(point.x, bottom - 2) ?? null)
    );
  }

  function resolve(): Over | null {
    const element = elementAt();
    under = { element, top: element?.getBoundingClientRect().top };

    const list =
      element && (lists().find((candidate) => candidate.element?.contains(element)) ?? lists().find(isJustBelow));

    if (!element || !list) {
      return null;
    }

    const judge = (targetKey: string | null, position: DropMark['position']) =>
      checkMove(source, list, requestOf(source, list, grouped(), { key, targetKey, position }));
    const markAt = (targetKey: string | null, position: DropMark['position']) => {
      const check = judge(targetKey, position);
      return check === 'same' ? null : { list, mark: { targetKey, position, valid: check === 'ok' } };
    };
    const entry = [...list.rows].find(([, row]) => row.contains(element));

    if (!entry) {
      const last = list.items[list.items.length - 1];

      if (!last) {
        return markAt(null, 'inside');
      }

      // Entre duas linhas vale o destino anterior; abaixo da última, o fim da lista.
      return point.y <= lastBottom(list) ? over : markAt(last.key, 'after');
    }

    const [rowKey, row] = entry;

    if (rowKey === key) {
      return null;
    }

    const box = row.getBoundingClientRect();
    const ratio = (point.y - box.top) / (box.height || 1);
    let targetKey = rowKey;
    let position: DropMark['position'];

    if (judge(rowKey, 'inside') === 'refused') {
      position = ratio < 0.5 ? 'before' : 'after';
    } else {
      position = ratio < 0.28 ? 'before' : ratio > 0.72 ? 'after' : 'inside';
    }

    const first = locate(list.items, rowKey)?.item.children?.[0];

    // Depois de um pai aberto é, no desenho, antes do primeiro filho dele.
    if (position === 'after' && first && list.isOpen(rowKey)) {
      targetKey = first.key;
      position = 'before';
    }

    return targetKey === key ? null : markAt(targetKey, position);
  }

  function update() {
    const next = resolve();
    const changed =
      next?.list !== over?.list ||
      next?.mark.targetKey !== over?.mark.targetKey ||
      next?.mark.position !== over?.mark.position ||
      next?.mark.valid !== over?.mark.valid;

    if (!changed) {
      return;
    }

    if (over && over.list !== next?.list) {
      over.list.show(null);
    }

    over = next;
    next?.list.show(next.mark);
    clearTimeout(opening);

    if (next?.mark.valid && next.mark.position === 'inside' && next.mark.targetKey !== null) {
      const { targetKey } = next.mark;

      if (!next.list.isOpen(targetKey) && locate(next.list.items, targetKey)?.item.children?.length) {
        opening = setTimeout(() => next.list.setOpen(targetKey, true), OPEN_DELAY);
      }
    }
  }

  function scroll() {
    const stepFor = (top: number, bottom: number) =>
      point.y < top + EDGE ? -STEP : point.y > bottom - EDGE ? STEP : 0;

    const { boxes, page } = scrollersOf(over?.list.element ?? source.element, doc, view);
    const scrolled = boxes.some((box) => {
      const { bottom, top } = box.getBoundingClientRect();
      const step = stepFor(top, bottom);
      const before = box.scrollTop;

      if (step) {
        box.scrollBy({ top: step, behavior: 'instant' });
      }

      return box.scrollTop !== before;
    });
    const step = stepFor(0, view.innerHeight);

    if (!scrolled && page && step) {
      view.scrollBy({ top: step, behavior: 'instant' });
    }
  }

  function tick() {
    if (autoScroll()) {
      scroll();
    }

    // A rolagem e as linhas que entram ou saem trocam o que está sob o ponteiro parado.
    const element = elementAt();

    if (element !== under.element || element?.getBoundingClientRect().top !== under.top) {
      update();
    }

    frame = view.requestAnimationFrame(tick);
  }

  const own = (listener: (event: PointerEvent) => void) => (event: PointerEvent) => {
    if (event.pointerId === pointerId) {
      listener(event);
    }
  };

  const follow = own((event) => {
    if (!dragging && Math.hypot(event.clientX - x, event.clientY - y) < THRESHOLD) {
      return;
    }

    point.x = event.clientX;
    point.y = event.clientY;

    if (!dragging) {
      dragging = true;
      onStart();
      frame = view.requestAnimationFrame(tick);
    }

    update();
  });

  const drop = own(() => {
    const destination = over;
    stop();

    if (destination && lists().includes(destination.list)) {
      const { list, mark } = destination;
      const move = requestOf(source, list, grouped(), { key, targetKey: mark.targetKey, position: mark.position });

      list.receive(move, source, true);
    }
  });

  const abort = own(() => stop());

  // A alça que sai do documento perde a captura, e a lista de origem a assume.
  const recapture = own(() => {
    try {
      (handle.isConnected ? handle : source.element)!.setPointerCapture(pointerId);
    } catch {
      stop();
    }
  });

  function cancel(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      stop();
    }
  }

  function hidden() {
    if (doc.visibilityState === 'hidden') {
      stop();
    }
  }

  function stop() {
    if (stopped) {
      return;
    }

    stopped = true;
    view.cancelAnimationFrame(frame);
    clearTimeout(opening);
    doc.removeEventListener('pointermove', follow, true);
    doc.removeEventListener('pointerup', drop, true);
    doc.removeEventListener('pointercancel', abort, true);
    doc.removeEventListener('lostpointercapture', recapture, true);
    doc.removeEventListener('keydown', cancel, true);
    doc.removeEventListener('visibilitychange', hidden);
    view.removeEventListener('blur', stop);
    over?.list.show(null);
    onEnd();
  }

  doc.addEventListener('pointermove', follow, true);
  doc.addEventListener('pointerup', drop, true);
  doc.addEventListener('pointercancel', abort, true);
  doc.addEventListener('lostpointercapture', recapture, true);
  doc.addEventListener('keydown', cancel, true);
  doc.addEventListener('visibilitychange', hidden);
  view.addEventListener('blur', stop);

  return { stop };
}
