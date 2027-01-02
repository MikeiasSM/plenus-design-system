import type { SortableListMove } from './types';

interface Node<Item> {
  key: string;
  children?: readonly Item[];
}

export interface Place<Item> {
  item: Item;
  /** Do pai imediato para cima: `ancestors[0]` é o pai. */
  ancestors: readonly Item[];
  siblings: readonly Item[];
  index: number;
}

export function locate<Item extends Node<Item>>(
  items: readonly Item[],
  key: string,
  ancestors: readonly Item[] = [],
): Place<Item> | undefined {
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];

    if (item.key === key) {
      return { item, ancestors, siblings: items, index };
    }

    const found = item.children && locate(item.children, key, [item, ...ancestors]);

    if (found) {
      return found;
    }
  }

  return undefined;
}

export function flatten<Item extends Node<Item>>(items: readonly Item[]): Item[] {
  return items.flatMap((item) => [item, ...flatten(item.children ?? [])]);
}

export interface Position {
  parent?: string;
  /** Irmãos que vêm antes do item. */
  before: ReadonlySet<string>;
  siblings: ReadonlySet<string>;
}

export function positionOf<Item extends Node<Item>>({ ancestors, index, siblings }: Place<Item>): Position {
  const keys = siblings.map((sibling) => sibling.key);
  return { parent: ancestors[0]?.key, before: new Set(keys.slice(0, index)), siblings: new Set(keys) };
}

/** O mesmo pai e a mesma ordem entre os irmãos conhecidos: irmão que entra ou sai não conta como mudança de lugar. */
export function isAt<Item extends Node<Item>>(place: Place<Item>, position: Position) {
  return (
    place.ancestors[0]?.key === position.parent &&
    place.siblings.every(
      ({ key }, index) =>
        index === place.index || !position.siblings.has(key) || position.before.has(key) === index < place.index,
    )
  );
}

/** `false` para o movimento em si mesmo ou num descendente, para destino inexistente e para o que não muda o lugar. */
export function changesTree<Item extends Node<Item>>(items: readonly Item[], move: SortableListMove) {
  const source = locate(items, move.key);
  const { position, targetKey } = move;

  if (!source) {
    return false;
  }

  if (targetKey === null) {
    return source.ancestors.length > 0 || source.index !== items.length - 1;
  }

  const target = locate(items, targetKey);

  if (!target || targetKey === move.key || target.ancestors.some((ancestor) => ancestor.key === move.key)) {
    return false;
  }

  if (position === 'inside') {
    return source.ancestors[0]?.key !== targetKey || source.index !== source.siblings.length - 1;
  }

  return (
    source.ancestors[0]?.key !== target.ancestors[0]?.key ||
    target.index + (position === 'after' ? 1 : -1) !== source.index
  );
}

/**
 * Aplica um movimento da `SortableList` em árvore, sem mutar. Devolve a mesma referência quando o movimento é
 * impossível (item ou destino inexistente, destino em si mesmo ou num descendente) ou não muda o lugar. Vale dentro de
 * uma lista: entre listas, o produto retira o item da origem e aplica o movimento sobre a lista de destino com o item
 * acrescentado ao fim dela.
 */
export function moveTreeItem<Item extends Node<Item>>(items: Item[], move: SortableListMove): Item[];
export function moveTreeItem<Item extends Node<Item>>(items: readonly Item[], move: SortableListMove): readonly Item[];
export function moveTreeItem<Item extends Node<Item>>(items: readonly Item[], move: SortableListMove): readonly Item[] {
  if (!changesTree(items, move)) {
    return items;
  }

  const { item } = locate(items, move.key)!;

  function remove(siblings: readonly Item[]): Item[] {
    return siblings
      .filter((sibling) => sibling.key !== move.key)
      .map((sibling) => (sibling.children ? { ...sibling, children: remove(sibling.children) } : sibling));
  }

  function insert(siblings: readonly Item[]): Item[] {
    return siblings.flatMap((sibling) => {
      const next = sibling.children ? { ...sibling, children: insert(sibling.children) } : sibling;

      if (sibling.key !== move.targetKey) {
        return [next];
      }

      if (move.position === 'inside') {
        return [{ ...next, children: [...(next.children ?? []), item] }];
      }

      return move.position === 'before' ? [item, next] : [next, item];
    });
  }

  const rest = remove(items);

  return move.targetKey === null ? [...rest, item] : insert(rest);
}
