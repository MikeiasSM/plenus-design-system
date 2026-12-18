import type { DataGridColumnState } from './columnLayout';
import {
  activeFilterOf,
  matchesFilter,
  normalizeFilter,
  operatorsOf,
  type DataGridFilter,
  type DataGridFilterKind,
  type DataGridFilterOperator,
} from './filterModel';
import { aggregatorOf, type DataGridAggregator, type DataGridAggregatorId } from './summaries';
import { formatCurrency, formatDate, formatNumber, formatTime } from '../../../utils/formatters';
import { containsTerm } from '../../../utils/textSearch';

/** State Motor do DataGrid: estado em fatias, estágios do pipeline de linhas e foco. Sem React e sem DOM. */

export type DataGridColumnType = 'text' | 'number' | 'currency' | 'date' | 'time' | 'datetime' | 'boolean';
export type DataGridAlign = 'start' | 'center' | 'end';
export type DataGridSortDirection = 'ascending' | 'descending';

export interface DataGridSortItem {
  columnId: string;
  direction: DataGridSortDirection;
}

/** Entrada de `sort` e `defaultSort`: aceita também os nomes antigos `'asc'` e `'desc'`. */
export interface DataGridSortItemInput {
  columnId: string;
  /** `'asc'` e `'desc'` são obsoletos: use `'ascending'` e `'descending'`. Aceitos até a 0.8.0. */
  direction: DataGridSortDirection | 'asc' | 'desc';
}

const LEGACY_DIRECTIONS = { asc: 'ascending', desc: 'descending' } as const;

export function hasLegacySortDirection(sort: readonly DataGridSortItemInput[] | undefined) {
  return sort?.some((item) => item.direction === 'asc' || item.direction === 'desc') ?? false;
}

export function normalizeSort(sort: readonly DataGridSortItemInput[]): readonly DataGridSortItem[] {
  if (!hasLegacySortDirection(sort)) {
    return sort as readonly DataGridSortItem[];
  }

  return sort.map((item) => ({
    columnId: item.columnId,
    direction:
      item.direction === 'asc' || item.direction === 'desc' ? LEGACY_DIRECTIONS[item.direction] : item.direction,
  }));
}

/** O que o motor sabe de uma coluna. A interface soma os slots de desenho. */
export interface DataGridColumnModel<Row> {
  align?: DataGridAlign;
  compare?: (a: unknown, b: unknown) => number;
  /** Habilita a edição da célula, para todas as linhas ou para as que a função aceita. */
  editable?: boolean | ((row: Row) => boolean);
  /** `false` tira a coluna do CSV, da cópia em texto, da matriz e do modelo de exportação, como numa coluna de ações. */
  exportable?: boolean;
  /** O valor que a exportação usa no lugar do texto da tela e do valor cru. */
  exportValue?: (value: unknown, row: Row) => string | number | Date | null;
  /** Tipo do filtro no funil; sem ele, sai do tipo da coluna. `false` tira o funil. */
  filter?: DataGridFilterKind | false;
  /** Substitui os operadores do tipo, como `[...dataGridFilterOperators.text, proprio]`. */
  filterOperators?: readonly DataGridFilterOperator[];
  /** Valores do filtro por conjunto no modo servidor; no cliente, saem das linhas. */
  filterOptions?: readonly string[];
  format?: (value: unknown, row: Row) => string;
  /** Põe "Agrupar linhas por esta coluna" no menu da coluna. O agrupamento por `groupBy` vale para qualquer coluna. */
  groupable?: boolean;
  header: string;
  id: string;
  /** Converte o texto do campo padrão de edição no valor. Sem ele, o número vira número e o resto fica texto. */
  parse?: (input: string, row: Row) => unknown;
  searchable?: boolean;
  sortable?: boolean;
  /** Agregado da linha de sumarização, sobre as linhas filtradas de todas as páginas. */
  summary?: DataGridAggregatorId | DataGridAggregator;
  type?: DataGridColumnType;
  /** Mensagem de recusa do valor novo, ou nada se ele vale. A edição fica aberta enquanto houver mensagem. */
  validate?: (value: unknown, row: Row) => string | null | undefined;
  value?: (row: Row) => unknown;
}

export interface DataGridState {
  filter: DataGridFilter;
  page: number;
  pageSize: number;
  search: string;
  sort: readonly DataGridSortItem[];
}

export type DataGridDensity = 'compact' | 'normal' | 'comfortable';

export const ROW_HEIGHTS: Record<DataGridDensity, number> = { compact: 32, normal: 40, comfortable: 48 };

export function isDensity(value: unknown): value is DataGridDensity {
  return typeof value === 'string' && Object.hasOwn(ROW_HEIGHTS, value);
}

/** Retrato para o produto guardar: a consulta, as colunas e a densidade. A seleção e a expansão ficam fora. */
export interface DataGridSnapshot extends DataGridState {
  columns: DataGridColumnState;
  density: DataGridDensity;
  version: 1;
}

interface ColumnTypeDefinition {
  align: DataGridAlign;
  compare: (a: unknown, b: unknown) => number;
  format: (value: unknown) => string;
}

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

/* O que não é número fica depois dos números: devolver NaN quebraria a ordem da coluna inteira. */
function compareMeasures(a: number, b: number) {
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return Number(Number.isNaN(a)) - Number(Number.isNaN(b));
  }

  return a < b ? -1 : a > b ? 1 : 0;
}

function compareNumbers(a: unknown, b: unknown) {
  return compareMeasures(Number(a), Number(b));
}

function timeOf(value: unknown) {
  return new Date(value as Date | string).getTime();
}

function minutesOf(value: unknown) {
  if (typeof value === 'string') {
    const match = /^(\d{1,2}):(\d{2})/.exec(value);

    if (match) {
      return Number(match[1]) * 60 + Number(match[2]);
    }
  }

  const date = new Date(value as Date | string);
  return date.getHours() * 60 + date.getMinutes();
}

const columnTypes: Record<DataGridColumnType, ColumnTypeDefinition> = {
  text: { align: 'start', compare: (a, b) => collator.compare(String(a), String(b)), format: String },
  number: { align: 'end', compare: compareNumbers, format: (value) => formatNumber(Number(value)) },
  currency: { align: 'end', compare: compareNumbers, format: (value) => formatCurrency(Number(value)) },
  date: {
    align: 'start',
    compare: (a, b) => compareMeasures(timeOf(a), timeOf(b)),
    format: (value) => formatDate(value as Date | string),
  },
  time: {
    align: 'start',
    compare: (a, b) => compareMeasures(minutesOf(a), minutesOf(b)),
    format: (value) => formatTime(value as Date | string),
  },
  datetime: {
    align: 'start',
    compare: (a, b) => compareMeasures(timeOf(a), timeOf(b)),
    format: (value) => `${formatDate(value as Date | string)} ${formatTime(value as Date | string)}`,
  },
  boolean: { align: 'center', compare: compareNumbers, format: (value) => (value ? 'Sim' : 'Não') },
};

function typeOf<Row>(column: DataGridColumnModel<Row>) {
  return columnTypes[column.type ?? 'text'];
}

function isEmpty(value: unknown) {
  return value === null || value === undefined || value === '';
}

export function cellValue<Row>(column: DataGridColumnModel<Row>, row: Row) {
  return column.value ? column.value(row) : (row as Record<string, unknown>)[column.id];
}

export function cellText<Row>(column: DataGridColumnModel<Row>, row: Row) {
  const value = cellValue(column, row);

  if (isEmpty(value)) {
    return '';
  }

  return column.format ? column.format(value, row) : typeOf(column).format(value);
}

/** O texto e o valor da célula na exportação: os da tela, ou os de `exportValue` quando a coluna o tem. */
export function exportCell<Row>(column: DataGridColumnModel<Row>, row: Row): { text: string; value: unknown } {
  if (!column.exportValue) {
    return { text: cellText(column, row), value: cellValue(column, row) };
  }

  const value = column.exportValue(cellValue(column, row), row);

  if (isEmpty(value)) {
    return { text: '', value };
  }
  if (value instanceof Date) {
    return {
      text: columnTypes[column.type === 'time' || column.type === 'datetime' ? column.type : 'date'].format(value),
      value,
    };
  }
  if (typeof value === 'number') {
    return { text: columnTypes[column.type === 'currency' ? 'currency' : 'number'].format(value), value };
  }

  return { text: String(value), value };
}

export function columnAlign<Row>(column: DataGridColumnModel<Row>) {
  return column.align ?? typeOf(column).align;
}

/** A busca compara o texto exibido, e não o valor cru: "1.250,00" acha a moeda que o usuário vê. */
export function searchRows<Row>(rows: readonly Row[], columns: readonly DataGridColumnModel<Row>[], search: string) {
  const term = search.trim();

  if (!term) {
    return rows;
  }

  const searchable = columns.filter((column) => column.searchable !== false);

  return rows.filter((row) => searchable.some((column) => containsTerm(cellText(column, row), term)));
}

/** Cada condição lê o valor cru e o texto exibido da sua coluna; a de coluna desconhecida ou incompleta sai antes, também do OU. */
export function filterRows<Row>(
  rows: readonly Row[],
  columns: readonly DataGridColumnModel<Row>[],
  filter: DataGridFilter,
) {
  const active = activeFilterOf(filter, columns);

  if (active.conditions.length === 0) {
    return rows;
  }

  const byId = new Map(columns.map((column) => [column.id, column]));

  return rows.filter((row) =>
    matchesFilter(active, (condition) => {
      const column = byId.get(condition.columnId);
      const operator = column && operatorsOf(column).find((candidate) => candidate.id === condition.operator);

      if (!column || !operator) {
        return true;
      }

      return operator.test(cellValue(column, row), condition.value, cellText(column, row));
    }),
  );
}

/** Valores distintos do filtro por conjunto, como aparecem na célula, na ordem do tipo da coluna; o vazio fica no fim. */
export function distinctTexts<Row>(rows: readonly Row[], column: DataGridColumnModel<Row>) {
  const values = new Map<string, unknown>();
  rows.forEach((row) => {
    const text = cellText(column, row);
    if (!values.has(text)) {
      values.set(text, cellValue(column, row));
    }
  });

  const compare = column.compare ?? typeOf(column).compare;
  return [...values.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : compare(values.get(a), values.get(b))));
}

/** Agregados das colunas com `summary`, pelos valores preenchidos. */
export function summarize<Row>(rows: readonly Row[], columns: readonly DataGridColumnModel<Row>[]) {
  const values: Record<string, unknown> = {};

  columns.forEach((column) => {
    const aggregator = aggregatorOf(column.summary);
    if (aggregator) {
      values[column.id] = aggregator.aggregate(
        rows.map((row) => cellValue(column, row)).filter((value) => !isEmpty(value)),
      );
    }
  });

  return values;
}

export function summaryText<Row>(column: DataGridColumnModel<Row>, value: unknown) {
  const aggregator = aggregatorOf(column.summary);

  if (isEmpty(value) || (typeof value === 'number' && !Number.isFinite(value))) {
    return '';
  }

  return aggregator?.format ? aggregator.format(value) : typeOf(column).format(value);
}

/** Ordenação estável em vários níveis. Valor vazio fica no fim nos dois sentidos. */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly DataGridColumnModel<Row>[],
  sort: readonly DataGridSortItem[],
) {
  const criteria = sort.flatMap((item) => {
    const column = columns.find((candidate) => candidate.id === item.columnId && candidate.sortable !== false);

    if (!column) {
      return [];
    }

    return [
      { column, compare: column.compare ?? typeOf(column).compare, sign: item.direction === 'ascending' ? 1 : -1 },
    ];
  });

  if (criteria.length === 0) {
    return rows;
  }

  return [...rows].sort((a, b) => {
    for (const { column, compare, sign } of criteria) {
      const valueA = cellValue(column, a);
      const valueB = cellValue(column, b);

      if (isEmpty(valueA) || isEmpty(valueB)) {
        if (isEmpty(valueA) !== isEmpty(valueB)) {
          return isEmpty(valueA) ? 1 : -1;
        }
        continue;
      }

      const result = compare(valueA, valueB) * sign;

      if (result !== 0) {
        return result;
      }
    }

    return 0;
  });
}

/** Pelo menu da coluna: a direção escolhida passa a ser a ordem; sem direção, a coluna sai dela. */
export function sortBy(sort: readonly DataGridSortItem[], columnId: string, direction: DataGridSortDirection | null) {
  return direction ? [{ columnId, direction }] : sort.filter((item) => item.columnId !== columnId);
}

/** Sem empilhar, a coluna passa a ser a única ordenação. Cada clique avança: crescente, decrescente, sem ordem. */
export function toggleSort(sort: readonly DataGridSortItem[], columnId: string, stack = false): DataGridSortItem[] {
  const current = sort.find((item) => item.columnId === columnId);
  const next: DataGridSortDirection | undefined =
    current === undefined ? 'ascending' : current.direction === 'ascending' ? 'descending' : undefined;

  if (!stack) {
    return next ? [{ columnId, direction: next }] : [];
  }

  if (!current) {
    return [...sort, { columnId, direction: 'ascending' }];
  }

  return sort.flatMap((item) => (item.columnId !== columnId ? [item] : next ? [{ columnId, direction: next }] : []));
}

export function pageCountOf(totalRows: number, pageSize: number) {
  return Math.max(1, Math.ceil(totalRows / pageSize));
}

export function clampPage(page: number, totalRows: number, pageSize: number) {
  return Math.min(Math.max(page, 1), pageCountOf(totalRows, pageSize));
}

export function pageRows<Row>(rows: readonly Row[], page: number, pageSize: number) {
  const start = (clampPage(page, rows.length, pageSize) - 1) * pageSize;

  return rows.slice(start, start + pageSize);
}

export function snapshotOf(
  state: DataGridState,
  columns: DataGridColumnState,
  density: DataGridDensity,
): DataGridSnapshot {
  const { filter, page, pageSize, search, sort } = state;
  return { version: 1, sort, search, filter, page, pageSize, columns, density };
}

/** Colunas e densidade de um retrato reconhecido; o retrato de antes delas, ou de outra versão, fica com o padrão. */
export function snapshotLayoutOf(snapshot: unknown): { columns?: unknown; density?: unknown } {
  const versioned =
    typeof snapshot === 'object' && snapshot !== null && (snapshot as { version?: unknown }).version === 1;
  return versioned ? (snapshot as { columns?: unknown; density?: unknown }) : {};
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1;
}

/**
 * Restaura de uma vez, tolerante ao que mudou desde que o retrato foi salvo: versão desconhecida volta ao padrão,
 * coluna que já não existe ou não ordena sai da ordenação, e o campo inválido fica com o valor padrão.
 */
export function restoreSnapshot<Row>(
  snapshot: unknown,
  columns: readonly DataGridColumnModel<Row>[],
  fallback: DataGridState,
): DataGridState {
  if (typeof snapshot !== 'object' || snapshot === null || (snapshot as { version?: unknown }).version !== 1) {
    return fallback;
  }

  const saved = snapshot as Partial<Record<keyof DataGridState, unknown>>;
  const sortable = new Set(columns.filter((column) => column.sortable !== false).map((column) => column.id));
  const sort = Array.isArray(saved.sort)
    ? normalizeSort(
        saved.sort.filter(
          (item): item is DataGridSortItemInput =>
            sortable.has(item?.columnId) &&
            (item.direction === 'ascending' ||
              item.direction === 'descending' ||
              item.direction === 'asc' ||
              item.direction === 'desc'),
        ),
      )
    : fallback.sort;

  return {
    sort,
    search: typeof saved.search === 'string' ? saved.search : fallback.search,
    filter: saved.filter === undefined ? fallback.filter : normalizeFilter(saved.filter, columns),
    page: isPositiveInteger(saved.page) ? saved.page : fallback.page,
    pageSize: isPositiveInteger(saved.pageSize) ? saved.pageSize : fallback.pageSize,
  };
}

const DETAIL_PREFIX = '\u0000';

export function detailKeyOf(rowKey: string) {
  return DETAIL_PREFIX + rowKey;
}

export function isDetailKey(key: string | null) {
  return key !== null && key.startsWith(DETAIL_PREFIX);
}

/** Linha `null` é a do cabeçalho. A posição é por chave, para o foco acompanhar a linha quando a ordem muda. */
export interface DataGridFocus {
  columnId: string;
  rowKey: string | null;
}

export type DataGridFocusMove =
  'up' | 'down' | 'left' | 'right' | 'rowStart' | 'rowEnd' | 'gridStart' | 'gridEnd' | 'pageUp' | 'pageDown';

export interface DataGridFocusBounds {
  columnIds: readonly string[];
  pageStep: number;
  rowKeys: readonly string[];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function moveFocus(focus: DataGridFocus, move: DataGridFocusMove, bounds: DataGridFocusBounds): DataGridFocus {
  const { columnIds, pageStep, rowKeys } = bounds;
  const lastRow = rowKeys.length - 1;
  const lastColumn = columnIds.length - 1;
  const row = focus.rowKey === null ? -1 : rowKeys.indexOf(focus.rowKey);
  const column = Math.max(columnIds.indexOf(focus.columnId), 0);

  const [nextRow, nextColumn] = {
    up: [row - 1, column],
    down: [row + 1, column],
    left: [row, column - 1],
    right: [row, column + 1],
    rowStart: [row, 0],
    rowEnd: [row, lastColumn],
    gridStart: [-1, 0],
    gridEnd: [lastRow, lastColumn],
    pageUp: [row - pageStep, column],
    pageDown: [row + pageStep, column],
  }[move];
  const targetRow = clamp(nextRow, -1, lastRow);

  return {
    rowKey: targetRow === -1 ? null : rowKeys[targetRow],
    columnId: columnIds[clamp(nextColumn, 0, lastColumn)],
  };
}

/**
 * A célula com foco que saiu da tela — linha removida ou filtrada, coluna oculta — cede o lugar à que ocupa a mesma
 * posição, ou à última que restou. O detalhe e o ramo recolhidos devolvem o foco à linha-mãe.
 */
export function reconcileFocus(
  focus: DataGridFocus,
  rowKeys: readonly string[],
  columnIds: readonly string[],
  lastRowIndex = 0,
  lastColumnIndex = 0,
  parentOf: (rowKey: string) => string | undefined = () => undefined,
) {
  const columnId = columnIds.includes(focus.columnId)
    ? focus.columnId
    : columnIds[Math.min(lastColumnIndex, columnIds.length - 1)];
  let parentKey = isDetailKey(focus.rowKey) ? (focus.rowKey as string).slice(DETAIL_PREFIX.length) : null;
  /* Na árvore, sobe até o ancestral que ficou na tela. */
  if (parentKey === null && focus.rowKey !== null && !rowKeys.includes(focus.rowKey)) {
    let ancestor = parentOf(focus.rowKey);
    while (ancestor !== undefined && !rowKeys.includes(ancestor)) {
      ancestor = parentOf(ancestor);
    }
    parentKey = ancestor ?? null;
  }
  const rowKey =
    focus.rowKey === null || rowKeys.includes(focus.rowKey)
      ? focus.rowKey
      : parentKey !== null && rowKeys.includes(parentKey)
        ? parentKey
        : (rowKeys[Math.min(lastRowIndex, rowKeys.length - 1)] ?? null);

  return columnId === focus.columnId && rowKey === focus.rowKey ? focus : { columnId, rowKey };
}

export type DataGridExpandMode = 'single' | 'multiple';

/** Na `single`, abrir um detalhe fecha o outro. */
export function toggleExpanded(expandedIds: readonly string[], rowKey: string, mode: DataGridExpandMode) {
  if (expandedIds.includes(rowKey)) {
    return expandedIds.filter((id) => id !== rowKey);
  }

  return mode === 'single' ? [rowKey] : [...expandedIds, rowKey];
}

/** Linha ou detalhe aberto, na ordem da tela: o detalhe vem logo depois da linha-mãe. */
export interface DataGridBodyItem {
  detail: boolean;
  /** Chave de foco: a da linha, ou a do detalhe, que não colide com nenhuma linha. */
  key: string;
  rowIndex: number;
  rowKey: string;
}

export function bodyItems(rowKeys: readonly string[], opened: (rowKey: string, rowIndex: number) => boolean) {
  const items: DataGridBodyItem[] = [];

  rowKeys.forEach((rowKey, rowIndex) => {
    items.push({ detail: false, key: rowKey, rowIndex, rowKey });
    if (opened(rowKey, rowIndex)) {
      items.push({ detail: true, key: detailKeyOf(rowKey), rowIndex, rowKey });
    }
  });

  return items;
}

/** Endereço de um detalhe entre os níveis: as alturas e o estado guardados sobrevivem ao desmonte por ele. */
export function detailPathOf(gridPath: string, rowKey: string) {
  return `${gridPath}\u001f${rowKey}`;
}
