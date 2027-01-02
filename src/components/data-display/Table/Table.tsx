import {
  Children,
  createContext,
  Fragment,
  isValidElement,
  type ComponentPropsWithRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useMergedRefs } from '../../../hooks/useMergedRefs';
import { useScrollFocusable } from '../../../hooks/useScrollFocusable';
import { useSelection, type SelectionItem } from '../../../hooks/useSelection';
import { Tooltip } from '../../overlays/Tooltip';
import checkboxStyles from '../../forms/Checkbox/Checkbox.module.css';
import radioGroupStyles from '../../forms/RadioGroup/RadioGroup.module.css';
import switchStyles from '../../forms/Switch/Switch.module.css';
import styles from './Table.module.css';
import { thinScrollbar } from '../../../utils/scrollbar/scrollbar';
import { EmptyState } from '../../feedback/EmptyState';
import { Skeleton } from '../../feedback/Skeleton';
import { IconArrowUp, IconChevronExpand, IconQuestionCircle } from '../../icons';
import { blockRepeatedPress } from '../../../utils/press/press';

export type TableSize = 'sm' | 'md';
export type TableAlign = 'start' | 'center' | 'end';
export type TableBreakpoint = 'sm' | 'md' | 'lg';
/** Onde a coluna sai: um breakpoint do sistema ou a largura da tabela, em pixels. */
export type TableHideBelow = TableBreakpoint | number;
/** `inherit` deixa a tabela sem fundo, sobre a superfície de quem a envolve. */
export type TableSurface = 'default' | 'inherit';
export type SortDirection = 'ascending' | 'descending';
export type TableSelectionMode = 'none' | 'single' | 'multiple';
export type TableSelectionControl = 'checkbox' | 'radio' | 'toggle';

/** O controle de selecao veste a caixa do campo correspondente. */
const CONTROL_INPUT: Record<TableSelectionControl, string> = {
  checkbox: checkboxStyles.input,
  radio: radioGroupStyles.input,
  toggle: switchStyles.input,
};

export interface TableRowItem {
  disabled?: boolean;
  id: string;
}

export interface TableSort {
  column: string;
  direction: SortDirection;
}

export interface TableProps extends ComponentPropsWithRef<'div'> {
  children: ReactNode;
  /** Escolha inicial no modo nao controlado. */
  defaultSelectedIds?: readonly string[];
  defaultSort?: TableSort;
  divider?: boolean;
  label?: string;
  loading?: boolean;
  loadingMessage?: string;
  highlightSelectedRow?: boolean;
  onSelectedIdsChange?: (ids: readonly string[]) => void;
  onSortChange?: (sort: TableSort) => void;
  rows?: readonly TableRowItem[];
  selectedIds?: readonly string[];
  selectionControl?: TableSelectionControl;
  selectionMode?: TableSelectionMode;
  size?: TableSize;
  sort?: TableSort;
  /** Cabecalho colado no topo da rolagem da pagina; com a tabela mais larga ou mais alta que o espaco, no dela. */
  stickyHeader?: boolean;
  striped?: boolean;
  /**
   * `inherit` tira o fundo da tabela e deixa o do cabecalho translucido, para a tabela ficar sobre a superficie de quem
   * a envolve. Com `stickyHeader`, o cabecalho fica opaco na cor de `--table-surface`, que o produto define.
   */
  surface?: TableSurface;
}

/** O que a celula herda da coluna na mesma posicao, quando nao declara o proprio. */
interface ColumnLayout {
  align: TableAlign;
  hideBelow?: TableHideBelow;
  numeric: boolean;
}

interface TableContextValue {
  baseId: string;
  columnAt: (index: number) => ColumnLayout | undefined;
  countColumns: () => number;
  loading: boolean;
  registerColumn: (id: string) => () => void;
  registerLayout: (index: number, layout: ColumnLayout) => () => void;
  requestSort: (column: string) => void;
  selection: TableSelection;
  size: TableSize;
  sort?: TableSort;
}

interface TableSelection {
  control: TableSelectionControl;
  empty: boolean;
  highlight: boolean;
  isSelected: (id: string) => boolean;
  mode: TableSelectionMode;
  status: 'none' | 'partial' | 'all';
  toggle: (id: string, extend: boolean) => void;
  toggleAll: () => void;
}

const TableContext = createContext<TableContextValue | undefined>(undefined);

/** Posicao do filho no cabecalho ou na linha: e por ela que a celula acha a sua coluna. */
const ColumnIndexContext = createContext<number | undefined>(undefined);

function withColumnIndex(children: ReactNode) {
  return Children.toArray(children).map((child, index) => (
    <ColumnIndexContext.Provider key={isValidElement(child) && child.key !== null ? child.key : index} value={index}>
      {child}
    </ColumnIndexContext.Provider>
  ));
}

function withLayout(
  layouts: readonly (ColumnLayout | undefined)[],
  index: number,
  layout: ColumnLayout | undefined,
): (ColumnLayout | undefined)[] {
  const next = [...layouts];
  next[index] = layout;
  return next;
}

function useTableContext(part: string) {
  const context = useContext(TableContext);

  if (!context) {
    throw new Error(part + ' deve ser usado dentro de Table.');
  }

  return context;
}

export function Table({
  children,
  className,
  defaultSelectedIds,
  defaultSort,
  divider = true,
  highlightSelectedRow = true,
  label,
  loading = false,
  loadingMessage = 'Carregando',
  onSelectedIdsChange,
  onSortChange,
  rows = [],
  selectedIds,
  selectionControl,
  selectionMode = 'none',
  size = 'md',
  sort,
  stickyHeader = false,
  striped = false,
  surface = 'default',
  ref,
  ...props
}: TableProps) {
  const baseId = useId();
  const [internalSort, setInternalSort] = useState(defaultSort);
  const [columns, setColumns] = useState<ReadonlySet<string>>(() => new Set());
  const currentSort = sort ?? internalSort;
  const control = selectionControl ?? (selectionMode === 'single' ? 'radio' : 'checkbox');

  // Rolar dentro da tabela e colar o cabecalho na rolagem da pagina se excluem em CSS: o envoltorio so
  // continua conteiner de rolagem quando a tabela transborda dele.
  const [precisaRolar, setPrecisaRolar] = useState(true);
  const observarTransbordo = useCallback((envoltorio: HTMLDivElement | null) => {
    if (!envoltorio || typeof ResizeObserver === 'undefined') {
      return;
    }

    const observador = new ResizeObserver(() =>
      setPrecisaRolar(
        envoltorio.scrollWidth > envoltorio.clientWidth || envoltorio.scrollHeight > envoltorio.clientHeight,
      ),
    );

    observador.observe(envoltorio);

    const tabela = envoltorio.querySelector(':scope > table');

    if (tabela) {
      observador.observe(tabela);
    }

    return () => observador.disconnect();
  }, []);
  const rolagem = useScrollFocusable();
  const envoltorioRef = useMergedRefs(stickyHeader ? observarTransbordo : undefined, rolagem.ref, ref);

  // A coluna se registra enquanto esta na tela e sai quando sai: registrada para sempre, o vazio ocupava colunas
  // que nao existiam mais.
  const registerColumn = useCallback((id: string) => {
    setColumns((atuais) => new Set(atuais).add(id));

    return () =>
      setColumns((atuais) => {
        const restantes = new Set(atuais);
        restantes.delete(id);
        return restantes;
      });
  }, []);

  const [layouts, setLayouts] = useState<readonly (ColumnLayout | undefined)[]>([]);
  const registerLayout = useCallback((index: number, layout: ColumnLayout) => {
    setLayouts((atuais) => withLayout(atuais, index, layout));

    return () => setLayouts((atuais) => withLayout(atuais, index, undefined));
  }, []);

  function requestSort(column: string) {
    const next: TableSort = {
      column,
      direction: currentSort?.column === column && currentSort.direction === 'ascending' ? 'descending' : 'ascending',
    };

    if (sort === undefined) {
      setInternalSort(next);
    }

    onSortChange?.(next);
  }

  const collection = useMemo<SelectionItem[]>(
    () => rows.map((row) => ({ key: row.id, disabled: row.disabled })),
    [rows],
  );

  const selection = useSelection({
    // Caixa e chave desmarcam ao clicar de novo; o radio, nao.
    allowEmpty: control !== 'radio',
    defaultSelectedKeys: defaultSelectedIds,
    items: collection,
    mode: selectionMode,
    selectedKeys: selectedIds,
    onSelectionChange: (keys) => {
      onSelectedIdsChange?.([...keys]);
    },
  });

  const context: TableContextValue = {
    baseId,
    columnAt: (index) => layouts[index],
    countColumns: () => Math.max(columns.size, 1),
    loading,
    registerColumn,
    registerLayout,
    requestSort,
    selection: {
      control,
      empty: rows.length === 0,
      highlight: highlightSelectedRow,
      isSelected: (id) => selection.selectedKeys.has(id),
      mode: selectionMode,
      status: selection.status,
      toggle: (id, extend) => {
        if (extend && selectionMode === 'multiple') {
          selection.selectRange(id);
          return;
        }

        selection.select(id);
      },
      toggleAll: selection.toggleAll,
    },
    size,
    sort: currentSort,
  };

  const filhos = Children.toArray(children);
  const barras = filhos.filter((filho) => isValidElement(filho) && filho.type === TableToolbar);
  const corpo = filhos.filter((filho) => !barras.includes(filho));

  const classes = [
    styles.table,
    styles[size],
    divider && styles.divider,
    striped && styles.striped,
    stickyHeader && styles.sticky,
    surface === 'inherit' && styles.inherit,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      aria-label={rolagem.focusable ? (label ? `Tabela: ${label}` : 'Tabela') : undefined}
      role={rolagem.focusable ? 'region' : undefined}
      tabIndex={rolagem.focusable ? 0 : undefined}
      {...props}
      className={[styles.scroll, thinScrollbar, stickyHeader && !precisaRolar && styles.noScroll, className]
        .filter(Boolean)
        .join(' ')}
      ref={envoltorioRef}
    >
      {barras}
      <table aria-busy={loading || undefined} aria-label={label} className={classes}>
        <TableContext.Provider value={context}>{corpo}</TableContext.Provider>
      </table>
      {loading && (
        <p className={styles.visuallyHidden} role="status">
          {loadingMessage}
        </p>
      )}
    </div>
  );
}

/**
 * A regra de container de um `hideBelow` em pixels. O `<style>` com `href` e `precedence` do React 19 sobe ao `<head>`,
 * uma vez por valor, por mais colunas e tabelas que o usem, e sai no HTML do servidor antes do conteúdo: a coluna ja
 * nasce escondida, sem JavaScript. Os breakpoints do sistema ficam na folha do modulo.
 */
function HideBelowRule({ value }: { value?: TableHideBelow }) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }

  return (
    <style href={`${styles.table}-hide-below-${value}`} precedence="pl-table">
      {`@container (max-width: ${value}px) { .${styles.table} [data-hide-below='${value}'] { display: none; } }`}
    </style>
  );
}

export interface TableHeaderProps {
  children: ReactNode;
}

function TableHeader({ children }: TableHeaderProps) {
  const { registerColumn, selection } = useTableContext('Table.Header');

  useEffect(
    () => (selection.mode === 'none' ? undefined : registerColumn('__selecao__')),
    [registerColumn, selection.mode],
  );

  return (
    <thead className={styles.head}>
      <tr>
        {selection.mode === 'multiple' && (
          <th className={[styles.column, styles.lead].join(' ')} scope="col">
            {/* Sem `rows` nao ha o que marcar, e o clique so apagava a escolha que ja havia. */}
            <input
              aria-label="Selecionar todas as linhas"
              checked={selection.status === 'all'}
              className={`${styles.checkbox} ${checkboxStyles.input}`}
              disabled={selection.empty}
              onChange={selection.toggleAll}
              ref={(node) => {
                if (node) {
                  node.indeterminate = selection.status === 'partial';
                }
              }}
              type="checkbox"
            />
          </th>
        )}
        {selection.mode === 'single' && (
          <th className={[styles.column, styles.lead].join(' ')} scope="col">
            <span className={styles.visuallyHidden}>Seleção</span>
          </th>
        )}
        {withColumnIndex(children)}
      </tr>
    </thead>
  );
}

export interface TableColumnProps {
  align?: TableAlign;
  children: ReactNode;
  help?: string;
  /** Esconde a coluna quando a tabela chega a um breakpoint do sistema (`sm`, `md`, `lg`) ou a uma largura em pixels. */
  hideBelow?: TableHideBelow;
  id: string;
  numeric?: boolean;
  sortable?: boolean;
  width?: string;
}

function TableColumn({
  align,
  children,
  help,
  hideBelow,
  id,
  numeric = false,
  sortable = false,
  width,
}: TableColumnProps) {
  const { registerColumn, registerLayout, requestSort, sort } = useTableContext('Table.Column');
  const index = useContext(ColumnIndexContext);
  const columnAlign = align ?? (numeric ? 'end' : 'start');

  useEffect(() => registerColumn(id), [id, registerColumn]);

  // Antes da pintura: com efeito comum, a celula aparecia um quadro alinhada a esquerda e so depois ia para o lado
  // da coluna.
  useLayoutEffect(
    () => (index === undefined ? undefined : registerLayout(index, { align: columnAlign, hideBelow, numeric })),
    [columnAlign, hideBelow, index, numeric, registerLayout],
  );

  const sorted = sort?.column === id ? sort.direction : undefined;

  // A ajuda e focavel e fica fora do botao de ordenacao: controle dentro de controle nao e HTML valido.
  const ajuda = help && (
    <Tooltip content={help} placement="bottom">
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- o foco mostra a dica, como no ponteiro */}
      <span aria-label={help} className={styles.help} role="img" tabIndex={0}>
        <IconQuestionCircle size={14} />
      </span>
    </Tooltip>
  );

  return (
    <th
      aria-sort={sortable ? (sorted ?? 'none') : undefined}
      className={[styles.column, styles[columnAlign], sortable && styles.sortable].filter(Boolean).join(' ')}
      data-hide-below={hideBelow}
      scope="col"
      style={{ width }}
    >
      <HideBelowRule value={hideBelow} />
      {sortable ? (
        <div className={styles.sortHeader}>
          <button
            className={styles.sortButton}
            onClick={() => requestSort(id)}
            onKeyDown={blockRepeatedPress}
            type="button"
          >
            {children}
            {sorted ? (
              <IconArrowUp
                className={[styles.sortIcon, sorted === 'descending' && styles.sortDescending]
                  .filter(Boolean)
                  .join(' ')}
                size={12}
              />
            ) : (
              <IconChevronExpand className={styles.sortIcon} size={12} />
            )}
          </button>
          {ajuda}
        </div>
      ) : (
        <>
          {children}
          {ajuda}
        </>
      )}
    </th>
  );
}

export interface TableBodyProps<T extends TableRowItem> {
  children: (item: T) => ReactNode;
  emptyDescription?: string;
  emptyTitle?: string;
  items: readonly T[];
}

const SKELETON_ROWS = 3;

function TableBody<T extends TableRowItem>({
  children,
  emptyDescription = 'Não há registros para exibir. Se houver busca ou filtros aplicados, experimente ajustá-los.',
  emptyTitle = 'Nenhum registro encontrado',
  items,
}: TableBodyProps<T>) {
  const { columnAt, countColumns, loading, selection } = useTableContext('Table.Body');

  if (loading) {
    // Mantem a altura das linhas que ja estavam na tela, para a pagina nao pular quando a nova chegar.
    const rows = Array.from({ length: items.length || SKELETON_ROWS }, (_, index) => index);
    const leadCells = selection.mode === 'none' ? 0 : 1;
    const columns = Array.from({ length: countColumns() - leadCells }, (_, index) => columnAt(index));

    return (
      <tbody aria-hidden="true">
        {rows.map((row) => (
          <tr className={[styles.row, styles.skeletonRow].join(' ')} key={row}>
            {leadCells > 0 && (
              <td className={[styles.cell, styles.lead].join(' ')}>
                <Skeleton className={styles.skeleton} />
              </td>
            )}
            {columns.map((column, index) => (
              <td
                className={[styles.cell, styles[column?.align ?? 'start']].join(' ')}
                data-hide-below={column?.hideBelow}
                key={index}
              >
                <Skeleton className={styles.skeleton} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    );
  }

  if (items.length === 0) {
    return (
      <tbody>
        <tr>
          <td className={styles.empty} colSpan={countColumns()}>
            <EmptyState description={emptyDescription} title={emptyTitle} />
          </td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody>
      {items.map((item) => (
        <Fragment key={item.id}>{children(item)}</Fragment>
      ))}
    </tbody>
  );
}

export interface TableRowProps {
  children: ReactNode;
  disabled?: boolean;
  id: string;
  label?: string;
  /** Atributos `data-*`, repassados à `tr`, como o que identifica a linha num `ContextMenu`. Sem padrão. */
  [attribute: `data-${string}`]: unknown;
}

function TableRow({ children, disabled = false, id, label, ...rest }: TableRowProps) {
  const { baseId, selection } = useTableContext('Table.Row');
  const selected = selection.mode !== 'none' && selection.isSelected(id);

  return (
    // Sem `aria-selected` na linha: ele so vale em grade, e numa tabela quem anuncia a marcacao e o controle.
    <tr
      {...Object.fromEntries(Object.entries(rest).filter(([name]) => name.startsWith('data-')))}
      className={[styles.row, selected && selection.highlight && styles.selected].filter(Boolean).join(' ')}
    >
      {selection.mode !== 'none' && (
        <td className={[styles.cell, styles.lead].join(' ')}>
          <input
            aria-label={label ?? 'Selecionar linha'}
            checked={selected}
            className={`${styles[selection.control]} ${CONTROL_INPUT[selection.control]}`}
            disabled={disabled}
            name={selection.control === 'radio' ? `${baseId}-selecao` : undefined}
            onChange={() => undefined}
            onClick={(event) => selection.toggle(id, event.shiftKey)}
            role={selection.control === 'toggle' ? 'switch' : undefined}
            type={selection.control === 'radio' ? 'radio' : 'checkbox'}
          />
        </td>
      )}
      {withColumnIndex(children)}
    </tr>
  );
}

/** Sem valor proprio, `align`, `hideBelow` e `numeric` seguem a coluna da mesma posicao no cabecalho. */
export interface TableCellProps {
  align?: TableAlign;
  children?: ReactNode;
  hideBelow?: TableHideBelow;
  numeric?: boolean;
}

function TableCell({ align, children, hideBelow, numeric }: TableCellProps) {
  const { columnAt } = useTableContext('Table.Cell');
  const index = useContext(ColumnIndexContext);
  const column = index === undefined ? undefined : columnAt(index);
  const isNumeric = numeric ?? column?.numeric ?? false;

  return (
    <td
      className={[
        styles.cell,
        styles[align ?? column?.align ?? (isNumeric ? 'end' : 'start')],
        isNumeric && styles.numeric,
      ]
        .filter(Boolean)
        .join(' ')}
      data-hide-below={hideBelow ?? column?.hideBelow}
    >
      <HideBelowRule value={hideBelow} />
      {children}
    </td>
  );
}

export interface TableToolbarProps extends Omit<ComponentPropsWithRef<'div'>, 'aria-label'> {
  /** Nome do grupo, como "Ferramentas da tabela de pedidos". Sem ele, a barra não é anunciada como um conjunto. */
  label: string;
}

/**
 * Barra acima da tabela, com a busca e as ações dela. O primeiro filho, em geral o campo de busca, cresce até uma
 * largura limitada; os demais ficam ao lado, e tudo quebra de linha quando falta espaço. É um grupo rotulado, e não
 * `role="toolbar"`: esse papel pede navegação por setas entre os controles, que o campo de texto da busca impede.
 */
function TableToolbar({ children, className, label, ...props }: TableToolbarProps) {
  return (
    <div {...props} aria-label={label} className={[styles.toolbar, className].filter(Boolean).join(' ')} role="group">
      {children}
    </div>
  );
}

Table.Header = TableHeader;
Table.Column = TableColumn;
Table.Body = TableBody;
Table.Row = TableRow;
Table.Cell = TableCell;
Table.Toolbar = TableToolbar;
