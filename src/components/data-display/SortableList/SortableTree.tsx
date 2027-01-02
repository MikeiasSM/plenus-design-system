import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useMergedRefs } from '../../../hooks/useMergedRefs';
import { useSelection, type SelectionItem } from '../../../hooks/useSelection';
import { blockRepeatedPress } from '../../../utils/press/press';
import { IconChevronRight, IconDragHandle } from '../../icons';
import { Menu, type MenuItem, type MenuSection } from '../../overlays/Menu';
import { checkMove, requestOf, startDragSession, type DragSession } from './drag';
import { joinGroup, listsOf, type DropMark, type TreeList } from './groups';
import { defaultLabels } from './labels';
import styles from './SortableList.module.css';
import { flatten, isAt, locate, moveTreeItem, positionOf, type Position } from './tree';
import type { SortableListItem, SortableListMove, SortableListTreeProps } from './types';

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';

interface Visible {
  item: SortableListItem;
  level: number;
  position: number;
  size: number;
}

interface Pending {
  /** O produto levou o item a outro lugar; falta abrir os pais, focar e anunciar. */
  applied: boolean;
  byPointer: boolean;
  focus: boolean;
  /** Ainda na resposta imediata ao `onMove`. */
  fresh: boolean;
  key: string;
  level: number;
  list?: string;
  /** Lugar antes do movimento e lugar pedido, quando o item já era desta lista. */
  from?: Position;
  to?: Position;
}

export function SortableTree({
  autoScroll = true,
  canDrop,
  className,
  defaultExpandedKeys,
  defaultSelectedKey,
  expandedKeys,
  group,
  items,
  label,
  labels: customLabels,
  listId,
  moveMenu,
  onExpandedKeysChange,
  onMove,
  onReorder: _onReorder,
  onSelectedKeyChange,
  ref,
  selectedKey,
  ...props
}: SortableListTreeProps) {
  const baseId = useId();
  const labels = { ...defaultLabels, ...customLabels };
  const hasMenu = moveMenu ?? group !== undefined;
  const element = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRefs(element, ref);
  const [rows] = useState(() => new Map<string, HTMLDivElement>());
  const [overrides, setOverrides] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const [initialOpen] = useState(() => defaultExpandedKeys && new Set(defaultExpandedKeys));
  const [mark, setMark] = useState<DropMark | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ key: string; items: MenuItem[] } | null>(null);
  const [announcement, setAnnouncement] = useState({ id: 0, text: '' });
  const [tick, setTick] = useState(0);
  const pending = useRef<Pending | null>(null);
  const session = useRef<DragSession | null>(null);
  const dragged = useRef(false);
  const focused = useRef<{ key: string; node: HTMLElement } | null>(null);
  const released = useRef<string | null>(null);
  const lastItems = useRef(items);
  const autoScrollRef = useRef(autoScroll);
  const groupRef = useRef(group);

  const isOpen = (key: string) =>
    expandedKeys ? expandedKeys.includes(key) : (overrides.get(key) ?? initialOpen?.has(key) ?? true);

  const visible: Visible[] = [];
  (function walk(siblings: readonly SortableListItem[], level: number) {
    siblings.forEach((item, index) => {
      visible.push({ item, level, position: index + 1, size: siblings.length });

      if (item.children && isOpen(item.key)) {
        walk(item.children, level + 1);
      }
    });
  })(items, 1);

  const all = useMemo(() => flatten(items), [items]);
  const collection = useMemo<SelectionItem[]>(
    () => all.map((item) => ({ key: item.key, textValue: item.title })),
    [all],
  );
  const selection = useSelection({
    items: collection,
    mode: 'single',
    defaultSelectedKeys: defaultSelectedKey === undefined ? undefined : [defaultSelectedKey],
    selectedKeys: selectedKey === undefined ? undefined : selectedKey === null ? [] : [selectedKey],
    onSelectionChange: (keys) => {
      const [key] = keys;
      if (key !== undefined) {
        onSelectedKeyChange?.(key);
      }
    },
  });
  const [selected] = selection.selectedKeys;
  const tabStop =
    [selection.focusedKey, selected].find((key) => visible.some(({ item }) => item.key === key)) ??
    visible[0]?.item.key;

  // O texto repetido também é anunciado: cada aviso troca o nó de texto.
  function announce(text: string) {
    setAnnouncement(({ id }) => ({ id: id + 1, text }));
  }

  function setOpen(keys: string | readonly string[], open: boolean) {
    const changed = (typeof keys === 'string' ? [keys] : keys).filter((key) => isOpen(key) !== open);

    if (changed.length === 0) {
      return;
    }

    if (!open && focused.current !== null) {
      const place = locate(items, focused.current.key);
      const closing = place?.ancestors.find((ancestor) => changed.includes(ancestor.key));

      if (closing) {
        rows.get(closing.key)?.focus();
      }
    }

    const next = new Set(
      expandedKeys ?? all.filter((item) => item.children && isOpen(item.key)).map((item) => item.key),
    );

    changed.forEach((key) => (open ? next.add(key) : next.delete(key)));

    if (!expandedKeys) {
      setOverrides((current) => {
        const result = new Map(current);
        changed.forEach((key) => result.set(key, open));
        return result;
      });
    }

    onExpandedKeysChange?.([...next]);
  }

  // O mesmo objeto por toda a vida da lista: é o que o grupo e o arrasto guardam.
  const [self] = useState<TreeList>(() => ({
    element: null,
    isOpen: () => true,
    items: [],
    label: '',
    listId: '',
    receive: () => {},
    release: () => {},
    rows,
    setOpen: () => {},
    show: setMark,
  }));

  useLayoutEffect(() => {
    autoScrollRef.current = autoScroll;
    groupRef.current = group;
    Object.assign(self, {
      canDrop,
      element: element.current,
      isOpen,
      items,
      label,
      listId: listId ?? baseId,
      setOpen,
      release(key: string) {
        released.current = key;
      },
      receive(move: SortableListMove, source: TreeList, byPointer: boolean) {
        const before = locate(source.items, move.key);

        if (!before) {
          return;
        }

        if (checkMove(source, self, move) !== 'ok') {
          announce(labels.blocked(before.item.title));
          return;
        }

        const local = source === self;

        if (!local) {
          source.release(move.key);
        }

        pending.current = {
          applied: false,
          byPointer,
          focus: true,
          fresh: true,
          key: move.key,
          level: before.ancestors.length + 1,
          list: local ? undefined : label,
          from: local ? positionOf(before) : undefined,
          to: local ? positionOf(locate(moveTreeItem(items, move), move.key)!) : undefined,
        };
        onMove(move);
        setTick((current) => current + 1);
      },
    });
  });

  useEffect(() => {
    if (group === undefined || !element.current) {
      return;
    }

    return joinGroup(element.current.ownerDocument, group, self);
  }, [group, self]);

  useEffect(() => () => session.current?.stop(), []);

  // Os controles das linhas saem da ordem do Tab: a lista é uma parada só, e as setas para os lados chegam a eles.
  useEffect(() => {
    rows.forEach((row) => row.querySelectorAll<HTMLElement>(FOCUSABLE).forEach((control) => (control.tabIndex = -1)));
  });

  // O foco que se perde quando a linha muda de lugar, é recolhida ou sai dos itens fica na lista.
  useLayoutEffect(() => {
    const previous = lastItems.current;
    const focus = focused.current;
    const doc = element.current?.ownerDocument;
    lastItems.current = items;

    if (!focus || !doc) {
      return;
    }

    if (doc.activeElement && doc.activeElement !== doc.body) {
      if (!rows.has(focus.key) && !element.current?.contains(doc.activeElement)) {
        focused.current = null;
      }
      return;
    }

    if (rows.has(focus.key)) {
      (focus.node.isConnected ? focus.node : rows.get(focus.key)!).focus({ preventScroll: true });
      return;
    }

    const current = locate(items, focus.key);
    const before = locate(previous, focus.key);
    let candidates: readonly SortableListItem[] = [];

    if (current) {
      candidates = current.ancestors;
    } else if (before && released.current !== focus.key) {
      const { ancestors, index, siblings } = before;
      candidates = [
        ...siblings.slice(index + 1),
        ...siblings.slice(0, index).reverse(),
        ...ancestors,
        ...visible.slice(0, 1).map(({ item }) => item),
      ];
    }

    const next = candidates.find((item) => rows.has(item.key));
    focused.current = null;

    if (next) {
      rows.get(next.key)?.focus({ preventScroll: true });
    }
  });

  // O movimento só é anunciado quando o produto o aplica, na hora ou depois: recusado, nada é dito.
  useEffect(() => {
    const move = pending.current;
    const place = move && locate(items, move.key);
    const fresh = move?.fresh;

    if (move) {
      move.fresh = false;
    }

    if (!move || !place) {
      return;
    }

    const parent = place.ancestors[0];
    const focus = (key: string) => rows.get(key)?.focus({ preventScroll: move.byPointer });

    if (!move.applied) {
      const { from, to } = move;
      const moved = !from || !isAt(place, from);
      const asked = !from || !to || (parent?.key === to.parent && (from.parent !== to.parent || isAt(place, to)));

      if (!moved || !(fresh || asked)) {
        if (fresh) {
          focus(move.key);
        }
        return;
      }

      const active = element.current!.ownerDocument.activeElement;
      const idle = !active || active === active.ownerDocument.body || rows.get(move.key)?.contains(active) === true;
      move.applied = true;
      move.focus = fresh || idle;
      const closed = place.ancestors.filter((ancestor) => !isOpen(ancestor.key)).map((ancestor) => ancestor.key);

      if (closed.length > 0) {
        setOpen(closed, true);
        setTick((current) => current + 1);
        return;
      }
    }

    if (move.focus) {
      focus(rows.has(move.key) ? move.key : (place.ancestors.find((item) => rows.has(item.key))?.key ?? move.key));
    }
    pending.current = null;

    const level = place.ancestors.length + 1;
    announce(
      labels.moved({
        title: place.item.title,
        parent: parent?.title,
        entered: parent !== undefined && level >= move.level && move.from?.parent !== parent.key,
        left: move.list === undefined && level < move.level,
        list: move.list,
        level,
        position: place.index + 1,
        size: place.siblings.length,
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só a mudança dos itens ou um pedido novo confere o lugar
  }, [items, tick]);

  // O item arrastado que sai dos itens encerra o arrasto.
  useEffect(() => {
    if (dragKey !== null && !locate(items, dragKey)) {
      session.current?.stop();
    }
  }, [items, dragKey]);

  const lists = () => listsOf(element.current!.ownerDocument, group, self);

  function request(target: TreeList, key: string, targetKey: string | null, position: SortableListMove['position']) {
    return requestOf(self, target, group !== undefined, { key, targetKey, position });
  }

  function moveByKeyboard(key: string, direction: string) {
    const place = locate(items, key)!;
    const target =
      direction === 'ArrowUp' || direction === 'ArrowRight'
        ? place.siblings[place.index - 1]
        : direction === 'ArrowDown'
          ? place.siblings[place.index + 1]
          : place.ancestors[0];

    if (!target) {
      announce(labels.blocked(place.item.title));
      return;
    }

    const position = direction === 'ArrowUp' ? 'before' : direction === 'ArrowRight' ? 'inside' : 'after';
    self.receive(request(self, key, target.key, position), self, false);
  }

  function send(target: TreeList, move: SortableListMove, title: string) {
    // A outra lista pode ter saído da tela com o menu aberto.
    if (lists().includes(target)) {
      target.receive(move, self, false);
    } else {
      announce(labels.blocked(title));
    }
  }

  function menuItems(key: string): MenuItem[] {
    const place = locate(items, key)!;
    const option = (
      itemKey: string,
      text: string,
      target: TreeList,
      targetKey: string | null,
      position: SortableListMove['position'],
    ): MenuItem[] => {
      const move = request(target, key, targetKey, position);

      return checkMove(self, target, move) === 'ok'
        ? [{ key: itemKey, label: text, onSelect: () => send(target, move, place.item.title) }]
        : [];
    };
    const previous = place.siblings[place.index - 1];
    const next = place.siblings[place.index + 1];
    const parent = place.ancestors[0];
    const sections: MenuSection[] = lists()
      .map((list) => ({
        key: `list:${list.listId}`,
        title: list.label,
        items: flatten(list.items).flatMap((item) => option(`into:${item.key}`, item.title, list, item.key, 'inside')),
      }))
      .filter((section) => section.items.length > 0);
    const inside = lists().length > 1 ? sections : sections.flatMap((section) => section.items);
    const options: MenuItem[] = [
      ...(previous ? option('up', labels.up, self, previous.key, 'before') : []),
      ...(next ? option('down', labels.down, self, next.key, 'after') : []),
      ...(inside.length > 0 ? [{ key: 'into', label: labels.into, items: inside }] : []),
      ...(parent ? option('out', labels.out(parent.title), self, parent.key, 'after') : []),
      ...lists()
        .filter((list) => list !== self)
        .flatMap((list) => option(`list:${list.listId}`, labels.toList(list.label), list, null, 'inside')),
    ];

    // Um item acionável, e não desabilitado: sem ele o foco não entra no menu, e o Esc não o fecha.
    return options.length > 0 ? options : [{ key: 'none', label: labels.noDestination }];
  }

  function choose(key: string | undefined) {
    if (key === undefined) {
      return;
    }

    if (key === selected) {
      selection.focus(key);
    } else {
      selection.select(key);
    }

    rows.get(key)?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const index = visible.findIndex(({ item }) => rows.get(item.key)?.contains(target));

    if (index < 0) {
      return;
    }

    const { item } = visible[index];
    const row = rows.get(item.key)!;
    const onRow = target === row;
    const expandable = Boolean(item.children?.length);
    const open = expandable && isOpen(item.key);
    const stops = [row, ...row.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (control) => !control.matches(':disabled, [data-tree-toggle]'),
    );
    const step = (offset: number) => stops[stops.indexOf(target) + offset]?.focus();

    if (event.altKey && onRow && event.key.startsWith('Arrow')) {
      moveByKeyboard(item.key, event.key);
    } else if (event.key === 'ArrowRight') {
      if (onRow && expandable && !open) {
        setOpen(item.key, true);
      } else {
        step(1);
      }
    } else if (event.key === 'ArrowLeft') {
      if (!onRow) {
        step(-1);
      } else if (open) {
        setOpen(item.key, false);
      } else {
        choose(locate(items, item.key)?.ancestors[0]?.key);
      }
    } else if (!onRow) {
      return;
    } else if (event.key === 'ArrowUp') {
      choose(visible[index - 1]?.item.key);
    } else if (event.key === 'ArrowDown') {
      choose(visible[index + 1]?.item.key);
    } else if (event.key === 'Home') {
      choose(visible[0].item.key);
    } else if (event.key === 'End') {
      choose(visible[visible.length - 1].item.key);
    } else if (event.key === ' ' || event.key === 'Enter') {
      if (blockRepeatedPress(event)) {
        return;
      }
      choose(item.key);
    } else {
      return;
    }

    event.preventDefault();
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, key: string) {
    if (event.button !== 0 || session.current) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragged.current = false;
    session.current = startDragSession({
      autoScroll: () => autoScrollRef.current,
      grouped: () => groupRef.current !== undefined,
      handle: event.currentTarget,
      key,
      lists: () => listsOf(self.element!.ownerDocument, groupRef.current, self),
      onEnd: () => {
        session.current = null;
        setDragKey(null);
      },
      onStart: () => {
        dragged.current = true;
        setDragKey(key);
      },
      pointerId: event.pointerId,
      source: self,
      x: event.clientX,
      y: event.clientY,
    });
  }

  const markIndex = visible.findIndex(({ item }) => item.key === mark?.targetKey);
  let markRow = markIndex;

  // Depois de um pai aberto, o lugar fica abaixo do último descendente dele à vista.
  if (mark?.position === 'after') {
    while (markIndex >= 0 && visible[markRow + 1]?.level > visible[markIndex].level) {
      markRow += 1;
    }
  }

  function markClass(itemMark: DropMark) {
    if (!itemMark.valid) {
      return styles.refused;
    }

    return { before: styles.dropBefore, after: styles.dropAfter, inside: styles.dropInside }[itemMark.position];
  }

  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus -- grade com foco itinerante nas linhas, como no APG */}
      <div
        {...props}
        aria-label={label}
        className={[styles.list, styles.tree, className].filter(Boolean).join(' ')}
        onKeyDown={handleKeyDown}
        ref={mergedRef}
        role="treegrid"
      >
        {visible.map(({ item, level, position, size }, index) => {
          const titleId = `${baseId}:${encodeURIComponent(item.key)}:title`;
          const excerptId = `${baseId}:${encodeURIComponent(item.key)}:excerpt`;
          const expandable = Boolean(item.children?.length);
          const open = expandable && isOpen(item.key);
          const itemMark = index === markRow ? mark : null;
          const handle = (
            <button
              aria-describedby={`${baseId}-hint`}
              aria-label={hasMenu ? labels.move(item.title) : labels.reorder(item.title)}
              className={styles.handle}
              onClick={(event) => {
                // Clique sem ponteiro, do teclado ou do leitor de tela: não é o que encerra um arrasto.
                if (event.detail === 0) {
                  dragged.current = false;
                }
              }}
              onPointerDown={(event) => startDrag(event, item.key)}
              type="button"
            >
              <IconDragHandle />
            </button>
          );

          return (
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- Enter e Espaço na linha ficam no onKeyDown da grade
            <div
              aria-describedby={item.excerpt ? excerptId : undefined}
              aria-expanded={expandable ? open : undefined}
              aria-labelledby={titleId}
              aria-level={level}
              aria-posinset={position}
              aria-selected={item.key === selected}
              aria-setsize={size}
              className={[
                styles.row,
                item.key === selected && styles.selected,
                dragKey === item.key && styles.dragging,
                itemMark && markClass(itemMark),
              ]
                .filter(Boolean)
                .join(' ')}
              key={item.key}
              onBlur={(event) => {
                // O React não avisa o foco perdido porque a linha saiu ou mudou de lugar: essa lembrança fica.
                const { activeElement } = event.currentTarget.getRootNode() as Document | ShadowRoot;

                if (!event.currentTarget.contains(activeElement)) {
                  focused.current = null;
                }
              }}
              onClick={(event) => {
                // O clique num controle da linha é do controle, e não escolhe a linha.
                if ((event.target as HTMLElement).closest(FOCUSABLE) === event.currentTarget) {
                  choose(item.key);
                }
              }}
              onFocus={(event) => {
                focused.current = { key: item.key, node: event.target };
                if (released.current !== item.key) {
                  released.current = null;
                }
                selection.focus(item.key);
              }}
              ref={(node) => {
                if (node) {
                  rows.set(item.key, node);
                } else {
                  rows.delete(item.key);
                }
              }}
              role="row"
              style={
                {
                  '--tree-depth': level - 1,
                  '--tree-mark-depth': itemMark ? visible[markIndex].level - 1 : undefined,
                } as CSSProperties
              }
              tabIndex={item.key === tabStop ? 0 : -1}
            >
              <div className={styles.cell} role="gridcell">
                {expandable ? (
                  <button
                    aria-label={open ? labels.collapse(item.title) : labels.expand(item.title)}
                    className={styles.toggle}
                    data-open={open || undefined}
                    data-tree-toggle=""
                    onClick={() => {
                      setOpen(item.key, !open);
                      rows.get(item.key)?.focus({ preventScroll: true });
                    }}
                    type="button"
                  >
                    <IconChevronRight />
                  </button>
                ) : (
                  <span aria-hidden="true" className={styles.toggle} />
                )}
                {hasMenu ? (
                  <Menu
                    items={menu?.key === item.key ? menu.items : []}
                    label={labels.move(item.title)}
                    onOpenChange={(nextOpen) => {
                      // O clique que encerra um arrasto não abre o menu.
                      if (nextOpen && dragged.current) {
                        dragged.current = false;
                        return;
                      }
                      setMenu(nextOpen ? { key: item.key, items: menuItems(item.key) } : null);
                    }}
                    open={menu?.key === item.key}
                  >
                    {handle}
                  </Menu>
                ) : (
                  handle
                )}
                {item.icon && (
                  <span aria-hidden="true" className={styles.icon}>
                    {item.icon}
                  </span>
                )}
                <span className={styles.text}>
                  <span className={styles.title} id={titleId}>
                    {item.title}
                  </span>
                  {item.excerpt && (
                    <span className={styles.excerpt} id={excerptId}>
                      {item.excerpt}
                    </span>
                  )}
                </span>
                {item.actions && <span className={styles.actions}>{item.actions}</span>}
              </div>
              {itemMark && (
                <span aria-hidden="true" className={styles.marker}>
                  {!itemMark.valid
                    ? labels.dropRefused
                    : itemMark.position === 'inside'
                      ? labels.dropInside(item.title)
                      : itemMark.position === 'before'
                        ? labels.dropBefore
                        : labels.dropAfter}
                </span>
              )}
            </div>
          );
        })}
        {items.length === 0 && group !== undefined && (
          <div
            className={[styles.empty, mark && mark.targetKey === null && markClass(mark)].filter(Boolean).join(' ')}
            role="row"
          >
            <div role="gridcell">{mark && !mark.valid ? labels.dropRefused : labels.empty}</div>
          </div>
        )}
      </div>
      <span className={styles.hiddenText} id={`${baseId}-hint`}>
        {labels.hint}
      </span>
      <span className={styles.hiddenText} role="status">
        <Fragment key={announcement.id}>{announcement.text}</Fragment>
      </span>
    </>
  );
}
