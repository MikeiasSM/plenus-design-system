import type { SortableListItem, SortableListMove } from './types';

export interface DropMark {
  /** `null`: a lista vazia. */
  targetKey: string | null;
  position: SortableListMove['position'];
  valid: boolean;
}

/** O que uma lista em árvore expõe às outras do grupo e ao arrasto, sempre com as propriedades do último desenho. */
export interface TreeList {
  canDrop?: (move: SortableListMove) => boolean;
  element: HTMLElement | null;
  isOpen: (key: string) => boolean;
  items: readonly SortableListItem[];
  label: string;
  listId: string;
  /** O item vai para outra lista: o foco vai com ele, e não para uma linha vizinha desta. */
  release: (key: string) => void;
  rows: Map<string, HTMLDivElement>;
  /** Chama o `onMove` desta lista e aguarda o item aparecer no lugar novo, para focar e anunciar. */
  receive: (move: SortableListMove, source: TreeList, byPointer: boolean) => void;
  show: (mark: DropMark | null) => void;
  setOpen: (key: string, open: boolean) => void;
}

const registry = new WeakMap<Document, Map<string, Set<TreeList>>>();

export function joinGroup(doc: Document, group: string, list: TreeList) {
  const groups = registry.get(doc) ?? new Map<string, Set<TreeList>>();
  const lists = groups.get(group) ?? new Set<TreeList>();

  registry.set(doc, groups);
  groups.set(group, lists);
  lists.add(list);

  return () => {
    lists.delete(list);

    if (lists.size === 0 && groups.get(group) === lists) {
      groups.delete(group);
    }
  };
}

export function listsOf(doc: Document, group: string | undefined, self: TreeList): TreeList[] {
  const lists = group === undefined ? undefined : registry.get(doc)?.get(group);
  return lists ? [...lists] : [self];
}
