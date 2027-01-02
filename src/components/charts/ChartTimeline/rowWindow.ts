export interface WindowItem {
  height: number;
  y: number;
}

/** Primeiro índice em que `test` vale, numa lista em que, a partir dele, vale sempre. */
function firstIndex(items: readonly WindowItem[], test: (item: WindowItem) => boolean) {
  let low = 0;
  let high = items.length;

  while (low < high) {
    const middle = (low + high) >> 1;

    if (test(items[middle])) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }

  return low;
}

/** Índices [start, end) a desenhar; busca binária, linhas de altura variável. */
export function rowWindow(
  items: readonly WindowItem[],
  { overscan, scrollTop, viewHeight }: { overscan: number; scrollTop: number; viewHeight: number },
) {
  const first = firstIndex(items, (item) => item.y + item.height > scrollTop);
  const after = firstIndex(items, (item) => item.y >= scrollTop + viewHeight);
  const extra = Math.max(Math.floor(overscan) || 0, 0);

  return { end: Math.min(Math.max(after, first) + extra, items.length), start: Math.max(first - extra, 0) };
}

/** `scrollTop` que deixa o item inteiro à vista, mexendo o mínimo; item maior que a vista fica pelo começo. */
export function scrollToItem(item: WindowItem, { scrollTop, viewHeight }: { scrollTop: number; viewHeight: number }) {
  if (item.y < scrollTop) {
    return item.y;
  }

  if (item.y + item.height > scrollTop + viewHeight) {
    return Math.min(item.y, item.y + item.height - viewHeight);
  }

  return scrollTop;
}
