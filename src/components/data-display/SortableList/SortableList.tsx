import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { useSelection, type SelectionItem } from '../../../hooks/useSelection';
import { IconDragHandle } from '../../icons';
import { blockRepeatedPress } from '../../../utils/press/press';
import { Menu, type MenuItem } from '../../overlays/Menu';
import { THRESHOLD } from './drag';
import { defaultLabels } from './labels';
import { SortableTree } from './SortableTree';
import styles from './SortableList.module.css';
import type { SortableListProps, SortableListTreeProps } from './types';

export type { SortableListItem, SortableListProps } from './types';

interface Drag {
  key: string;
  /** Fresta onde o item cairia: 0 antes do primeiro, `items.length` depois do último. */
  gap: number;
}

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';

function focusWithinRow(row: HTMLElement, from: HTMLElement, step: 1 | -1) {
  const stops = [row, ...row.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => !element.matches(':disabled'),
  );
  stops[stops.indexOf(from) + step]?.focus();
}

// A última assinatura é a que `ComponentProps<typeof SortableList>` lê: a da lista plana.
export function SortableList(props: SortableListProps | SortableListTreeProps): ReactElement;
export function SortableList(props: SortableListProps): ReactElement;
export function SortableList(props: SortableListProps | SortableListTreeProps) {
  return props.onMove ? <SortableTree {...props} /> : <SortableFlatList {...props} />;
}

function SortableFlatList({
  autoScroll: _autoScroll,
  canDrop: _canDrop,
  className,
  defaultExpandedKeys: _defaultExpandedKeys,
  defaultSelectedKey,
  expandedKeys: _expandedKeys,
  group: _group,
  items,
  label,
  labels,
  listId: _listId,
  moveMenu = false,
  onExpandedKeysChange: _onExpandedKeysChange,
  onMove: _onMove,
  onReorder,
  onSelectedKeyChange,
  selectedKey,
  ...props
}: SortableListProps) {
  const text = { ...defaultLabels, ...labels };
  const dragged = useRef(false);
  const pointer = useRef({ startX: 0, startY: 0, y: 0 });
  const [menuKey, setMenuKey] = useState<string | null>(null);
  const baseId = useId();
  const rows = useRef(new Map<string, HTMLDivElement>());
  const movedKey = useRef<string>(undefined);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const collection = useMemo<SelectionItem[]>(
    () => items.map((item) => ({ key: item.key, textValue: item.title })),
    [items],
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
    [selection.focusedKey, selected].find((key) => items.some((item) => item.key === key)) ?? items[0]?.key;
  const dragging = drag !== null;
  // Soltar logo acima ou logo abaixo de si mesmo não move nada, e não ganha indicador.
  const dragFrom = drag ? items.findIndex((item) => item.key === drag.key) : -1;
  const dropGap = drag && drag.gap !== dragFrom && drag.gap !== dragFrom + 1 ? drag.gap : undefined;

  // Os controles das linhas saem da ordem do Tab: a lista é uma parada só, e as setas para os lados chegam a eles.
  useEffect(() => {
    rows.current.forEach((row) =>
      row.querySelectorAll<HTMLElement>(FOCUSABLE).forEach((element) => (element.tabIndex = -1)),
    );
  });

  // Reordenar move o nó no DOM, e o navegador tira o foco dele.
  useEffect(() => {
    if (movedKey.current !== undefined) {
      rows.current.get(movedKey.current)?.focus();
      movedKey.current = undefined;
    }
  }, [items]);

  useEffect(() => {
    if (!dragging) {
      return;
    }

    function cancel(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setDrag(null);
      }
    }

    document.addEventListener('keydown', cancel, true);
    return () => document.removeEventListener('keydown', cancel, true);
  }, [dragging]);

  function gapAt(y: number) {
    return items.filter((item) => {
      const box = rows.current.get(item.key)?.getBoundingClientRect();
      return box !== undefined && box.top + box.height / 2 < y;
    }).length;
  }

  // Os itens podem mudar durante o arrasto: a fresta é refeita, e o item que saiu encerra o gesto.
  useLayoutEffect(() => {
    if (drag) {
      setDrag(dragFrom < 0 ? null : { ...drag, gap: dragged.current ? gapAt(pointer.current.y) : dragFrom });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só a mudança dos itens refaz a fresta
  }, [items]);

  function choose(key: string | undefined) {
    if (key === undefined) {
      return;
    }

    if (key === selected) {
      selection.focus(key);
    } else {
      selection.select(key);
    }

    rows.current.get(key)?.focus();
  }

  function move(fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= items.length || toIndex === fromIndex) {
      return;
    }

    movedKey.current = items[fromIndex].key;
    onReorder(fromIndex, toIndex);
    setAnnouncement(
      labels?.moved?.({
        title: items[fromIndex].title,
        entered: false,
        left: false,
        level: 1,
        position: toIndex + 1,
        size: items.length,
      }) ?? `Movido para a posição ${toIndex + 1} de ${items.length}`,
    );
  }

  function menuItems(index: number): MenuItem[] {
    const option = (key: string, itemLabel: string, to: number): MenuItem => ({
      key,
      label: itemLabel,
      onSelect: () => move(index, to),
    });
    const options = [
      ...(index > 0 ? [option('up', text.up, index - 1)] : []),
      ...(index < items.length - 1 ? [option('down', text.down, index + 1)] : []),
      ...(index > 0 ? [option('first', text.first, 0)] : []),
      ...(index < items.length - 1 ? [option('last', text.last, items.length - 1)] : []),
    ];

    return options.length > 0 ? options : [{ key: 'none', label: text.noDestination }];
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const row = target.closest<HTMLElement>('[role="row"]');
    const index = items.findIndex((item) => rows.current.get(item.key) === row);

    if (!row || index < 0) {
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      focusWithinRow(row, target, event.key === 'ArrowRight' ? 1 : -1);
      return;
    }

    // Nos controles da linha, as demais teclas são deles.
    if (target !== row) {
      return;
    }

    if (event.altKey && event.key === 'ArrowUp') {
      move(index, index - 1);
    } else if (event.altKey && event.key === 'ArrowDown') {
      move(index, index + 1);
    } else if (event.key === 'ArrowUp') {
      choose(items[index - 1]?.key);
    } else if (event.key === 'ArrowDown') {
      choose(items[index + 1]?.key);
    } else if (event.key === 'Home') {
      choose(items[0].key);
    } else if (event.key === 'End') {
      choose(items[items.length - 1].key);
    } else if (event.key === ' ' || event.key === 'Enter') {
      if (blockRepeatedPress(event)) {
        return;
      }
      choose(items[index].key);
    } else {
      return;
    }

    event.preventDefault();
  }

  function handleRowClick(event: MouseEvent<HTMLDivElement>, key: string) {
    // O clique num controle da linha é do controle, e não escolhe a linha.
    if ((event.target as HTMLElement).closest(FOCUSABLE) === event.currentTarget) {
      choose(key);
    }
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragged.current = false;
    pointer.current = { startX: event.clientX, startY: event.clientY, y: event.clientY };
    setDrag({ key: items[index].key, gap: index });
  }

  function followDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!drag) {
      return;
    }

    const { startX, startY } = pointer.current;

    if (!dragged.current && Math.hypot(event.clientX - startX, event.clientY - startY) < THRESHOLD) {
      return;
    }

    dragged.current = true;
    pointer.current.y = event.clientY;
    const gap = gapAt(event.clientY);

    if (gap !== drag.gap) {
      setDrag({ ...drag, gap });
    }
  }

  function endDrag() {
    if (!drag) {
      return;
    }

    setDrag(null);
    move(dragFrom, drag.gap > dragFrom ? drag.gap - 1 : drag.gap);
  }

  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus -- grade com foco itinerante nas linhas, como no APG */}
      <div
        {...props}
        aria-label={label}
        className={[styles.list, className].filter(Boolean).join(' ')}
        onKeyDown={handleKeyDown}
        role="grid"
      >
        {items.map((item, index) => {
          const depth = (item.level ?? 1) - 1;
          const titleId = `${baseId}-${index}-title`;
          const excerptId = `${baseId}-${index}-excerpt`;
          const handle = (
            <button
              aria-describedby={`${baseId}-hint`}
              aria-label={moveMenu ? text.move(item.title) : text.reorder(item.title)}
              className={styles.handle}
              onClick={(event) => {
                // Clique sem ponteiro, do teclado ou do leitor de tela: não é o que encerra um arrasto.
                if (event.detail === 0) {
                  dragged.current = false;
                }
              }}
              onPointerCancel={() => setDrag(null)}
              onPointerDown={(event) => startDrag(event, index)}
              onPointerMove={followDrag}
              onPointerUp={endDrag}
              type="button"
            >
              <IconDragHandle />
            </button>
          );

          return (
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- Enter e Espaço na linha ficam no onKeyDown da grade
            <div
              aria-describedby={item.excerpt ? excerptId : undefined}
              aria-labelledby={titleId}
              aria-selected={item.key === selected}
              className={[
                styles.row,
                item.key === selected && styles.selected,
                drag?.key === item.key && styles.dragging,
                dropGap === index && styles.dropBefore,
                dropGap === items.length && index === items.length - 1 && styles.dropAfter,
              ]
                .filter(Boolean)
                .join(' ')}
              key={item.key}
              onClick={(event) => handleRowClick(event, item.key)}
              onFocus={() => selection.focus(item.key)}
              ref={(node) => {
                if (node) {
                  rows.current.set(item.key, node);
                } else {
                  rows.current.delete(item.key);
                }
              }}
              role="row"
              style={depth > 0 ? { marginInlineStart: `calc(${depth} * var(--pl-space-5))` } : undefined}
              tabIndex={item.key === tabStop ? 0 : -1}
            >
              <div className={styles.cell} role="gridcell">
                {moveMenu ? (
                  <Menu
                    items={menuKey === item.key ? menuItems(index) : []}
                    label={text.move(item.title)}
                    onOpenChange={(open) => {
                      // O clique que encerra um arrasto não abre o menu.
                      if (open && dragged.current) {
                        dragged.current = false;
                        return;
                      }
                      setMenuKey(open ? item.key : null);
                    }}
                    open={menuKey === item.key}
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
            </div>
          );
        })}
      </div>
      <span className={styles.hiddenText} id={`${baseId}-hint`}>
        {labels?.hint ?? 'Na linha, Alt com as setas para cima e para baixo move o item.'}
      </span>
      <span className={styles.hiddenText} role="status">
        {announcement}
      </span>
    </>
  );
}
