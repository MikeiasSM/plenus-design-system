import {
  bodyItems,
  cellText,
  clampPage,
  columnAlign,
  detailKeyOf,
  distinctTexts,
  filterRows,
  hasLegacySortDirection,
  isDetailKey,
  moveFocus,
  normalizeSort,
  pageRows,
  reconcileFocus,
  restoreSnapshot,
  searchRows,
  snapshotOf,
  sortRows,
  summarize,
  summaryText,
  toggleExpanded,
  toggleSort,
  type DataGridColumnModel,
  type DataGridSortItem,
  type DataGridState,
} from './gridState';
import { EMPTY_FILTER, filterKindOf, operatorsOf, type DataGridFilter } from './filterModel';

interface Order {
  id: string;
  customer: string;
  total: number | null;
  issuedAt: string;
  urgent: boolean;
}

const columns: DataGridColumnModel<Order>[] = [
  { id: 'id', header: 'Nº', sortable: false },
  { id: 'customer', header: 'Cliente' },
  { id: 'total', header: 'Total', type: 'currency' },
  { id: 'issuedAt', header: 'Emissão', type: 'date' },
  { id: 'urgent', header: 'Urgente', type: 'boolean', searchable: false },
];

const orders: Order[] = [
  { id: '1', customer: 'Óleos Brasil', total: 1250, issuedAt: '2026-03-02', urgent: true },
  { id: '2', customer: 'Atacado Sul', total: null, issuedAt: '2026-01-15', urgent: false },
  { id: '3', customer: 'atacado norte', total: 300, issuedAt: '2026-02-20', urgent: false },
  { id: '4', customer: 'Item 10', total: 300, issuedAt: '2026-02-20', urgent: true },
  { id: '5', customer: 'Item 9', total: 80, issuedAt: '2026-04-01', urgent: false },
];

const ids = (rows: readonly Order[]) => rows.map((row) => row.id);

describe('cells', () => {
  it('formats by type and leaves empty values blank', () => {
    expect(cellText(columns[2], orders[0])).toBe('R$ 1.250,00');
    expect(cellText(columns[3], orders[0])).toBe('02/03/2026');
    expect(cellText(columns[4], orders[0])).toBe('Sim');
    expect(cellText(columns[2], orders[1])).toBe('');
  });

  it('prefers the column accessor and formatter', () => {
    const column: DataGridColumnModel<Order> = {
      id: 'label',
      header: 'Rótulo',
      value: (row) => row.customer.length,
      format: (value) => `${value} letras`,
    };

    expect(cellText(column, orders[1])).toBe('11 letras');
  });

  it('aligns numbers to the end unless the column says otherwise', () => {
    expect(columnAlign(columns[2])).toBe('end');
    expect(columnAlign(columns[1])).toBe('start');
    expect(columnAlign({ ...columns[2], align: 'center' })).toBe('center');
  });
});

describe('searchRows', () => {
  it('matches the displayed text, ignoring case and accents', () => {
    expect(ids(searchRows(orders, columns, 'oleos'))).toEqual(['1']);
    expect(ids(searchRows(orders, columns, '1.250,00'))).toEqual(['1']);
    expect(ids(searchRows(orders, columns, '20/02'))).toEqual(['3', '4']);
  });

  it('skips columns that opt out of search', () => {
    expect(searchRows(orders, columns, 'Sim')).toEqual([]);
  });

  it('returns the same rows for a blank term', () => {
    expect(searchRows(orders, columns, '  ')).toBe(orders);
  });
});

describe('sortRows', () => {
  it('orders text naturally and ignores case', () => {
    const sorted = sortRows(orders, columns, [{ columnId: 'customer', direction: 'ascending' }]);

    expect(ids(sorted)).toEqual(['3', '2', '5', '4', '1']);
  });

  it('keeps empty values last in both directions', () => {
    expect(ids(sortRows(orders, columns, [{ columnId: 'total', direction: 'ascending' }])).at(-1)).toBe('2');
    expect(ids(sortRows(orders, columns, [{ columnId: 'total', direction: 'descending' }])).at(-1)).toBe('2');
  });

  it('breaks ties with the next criterion and keeps the original order after that', () => {
    const byTotal = sortRows(orders, columns, [{ columnId: 'total', direction: 'descending' }]);
    const stacked = sortRows(orders, columns, [
      { columnId: 'total', direction: 'descending' },
      { columnId: 'customer', direction: 'descending' },
    ]);

    expect(ids(byTotal)).toEqual(['1', '3', '4', '5', '2']);
    expect(ids(stacked)).toEqual(['1', '4', '3', '5', '2']);
  });

  it('keeps ordering when a value is not a number or a date', () => {
    const rows = [
      { id: '1', d: '2024-03-01' },
      { id: '2', d: 'xx' },
      { id: '3', d: '2024-01-01' },
    ];
    const byDate: DataGridColumnModel<(typeof rows)[number]>[] = [{ id: 'd', header: 'Data', type: 'date' }];

    expect(sortRows(rows, byDate, [{ columnId: 'd', direction: 'ascending' }]).map((row) => row.id)).toEqual([
      '3',
      '1',
      '2',
    ]);
  });

  it('orders dates chronologically', () => {
    expect(ids(sortRows(orders, columns, [{ columnId: 'issuedAt', direction: 'ascending' }]))).toEqual([
      '2',
      '3',
      '4',
      '1',
      '5',
    ]);
  });

  it('ignores criteria for unknown or unsortable columns', () => {
    expect(sortRows(orders, columns, [{ columnId: 'id', direction: 'descending' }])).toBe(orders);
    expect(sortRows(orders, columns, [{ columnId: 'gone', direction: 'ascending' }])).toBe(orders);
  });
});

describe('toggleSort', () => {
  it('cycles ascending, descending and none, replacing other columns', () => {
    const first = toggleSort([{ columnId: 'total', direction: 'ascending' }], 'customer');

    expect(first).toEqual([{ columnId: 'customer', direction: 'ascending' }]);
    expect(toggleSort(first, 'customer')).toEqual([{ columnId: 'customer', direction: 'descending' }]);
    expect(toggleSort([{ columnId: 'customer', direction: 'descending' }], 'customer')).toEqual([]);
  });

  it('stacks a new column after the others and changes one in place', () => {
    const sort = toggleSort([{ columnId: 'total', direction: 'ascending' }], 'customer', true);

    expect(sort).toEqual([
      { columnId: 'total', direction: 'ascending' },
      { columnId: 'customer', direction: 'ascending' },
    ]);
    expect(toggleSort(sort, 'total', true)).toEqual([
      { columnId: 'total', direction: 'descending' },
      { columnId: 'customer', direction: 'ascending' },
    ]);
    expect(toggleSort([{ columnId: 'total', direction: 'descending' }, ...sort.slice(1)], 'total', true)).toEqual([
      { columnId: 'customer', direction: 'ascending' },
    ]);
  });
});

describe('pagination', () => {
  it('slices the requested page and clamps it to the range', () => {
    expect(ids(pageRows(orders, 2, 2))).toEqual(['3', '4']);
    expect(ids(pageRows(orders, 9, 2))).toEqual(['5']);
    expect(clampPage(0, 5, 2)).toBe(1);
    expect(clampPage(4, 0, 25)).toBe(1);
  });
});

describe('old sort direction names', () => {
  it('turns asc and desc into ascending and descending and leaves the new names alone', () => {
    const current: DataGridSortItem[] = [{ columnId: 'total', direction: 'ascending' }];

    expect(
      normalizeSort([
        { columnId: 'total', direction: 'asc' },
        { columnId: 'id', direction: 'desc' },
      ]),
    ).toEqual([
      { columnId: 'total', direction: 'ascending' },
      { columnId: 'id', direction: 'descending' },
    ]);
    expect(normalizeSort(current)).toBe(current);
    expect(hasLegacySortDirection([{ columnId: 'total', direction: 'asc' }])).toBe(true);
    expect(hasLegacySortDirection(current)).toBe(false);
  });

  it('restores a snapshot saved with the old names in the new ones', () => {
    const restored = restoreSnapshot(
      { version: 1, sort: [{ columnId: 'total', direction: 'desc' }], search: '', page: 1, pageSize: 25 },
      columns,
      { sort: [], search: '', filter: EMPTY_FILTER, page: 1, pageSize: 25 },
    );

    expect(restored.sort).toEqual([{ columnId: 'total', direction: 'descending' }]);
  });
});

describe('snapshots', () => {
  const fallback: DataGridState = { sort: [], search: '', filter: EMPTY_FILTER, page: 1, pageSize: 25 };

  it('round-trips the state', () => {
    const state: DataGridState = {
      sort: [{ columnId: 'total', direction: 'descending' }],
      search: 'sul',
      filter: { logic: 'and', conditions: [{ columnId: 'total', operator: 'greaterThan', value: 100 }] },
      page: 3,
      pageSize: 50,
    };

    expect(
      restoreSnapshot(
        JSON.parse(
          JSON.stringify(
            snapshotOf(state, { collapsedGroups: [], hidden: [], order: [], pinned: {}, widths: {} }, 'normal'),
          ),
        ),
        columns,
        fallback,
      ),
    ).toEqual(state);
  });

  it('falls back on an unknown version or shape', () => {
    expect(restoreSnapshot({ version: 2, page: 4 }, columns, fallback)).toBe(fallback);
    expect(restoreSnapshot('salvo', columns, fallback)).toBe(fallback);
  });

  it('drops what no longer applies and keeps the rest', () => {
    const restored = restoreSnapshot(
      {
        version: 1,
        sort: [
          { columnId: 'gone', direction: 'ascending' },
          { columnId: 'id', direction: 'ascending' },
          { columnId: 'customer', direction: 'sideways' },
          { columnId: 'total', direction: 'descending' },
        ],
        search: 7,
        filter: {
          logic: 'or',
          conditions: [
            { columnId: 'gone', operator: 'contains', value: 'x' },
            { columnId: 'customer', operator: 'sideways', value: 'x' },
            { columnId: 'customer', operator: 'contains', value: 'sul' },
            { logic: 'and', conditions: [{ columnId: 'gone', operator: 'equals', value: 1 }] },
          ],
        },
        page: 2,
        pageSize: 0,
      },
      columns,
      fallback,
    );

    expect(restored).toEqual({
      sort: [{ columnId: 'total', direction: 'descending' }],
      search: '',
      filter: { logic: 'or', conditions: [{ columnId: 'customer', operator: 'contains', value: 'sul' }] },
      page: 2,
      pageSize: 25,
    });
  });
});

describe('filters', () => {
  const where = (...conditions: DataGridFilter['conditions']): DataGridFilter => ({ logic: 'and', conditions });

  it('compares text as shown, without accent or case', () => {
    expect(
      ids(filterRows(orders, columns, where({ columnId: 'customer', operator: 'startsWith', value: 'oleos' }))),
    ).toEqual(['1']);
    expect(
      ids(filterRows(orders, columns, where({ columnId: 'customer', operator: 'equals', value: 'ATACADO SUL' }))),
    ).toEqual(['2']);
    expect(
      ids(filterRows(orders, columns, where({ columnId: 'customer', operator: 'endsWith', value: 'norte' }))),
    ).toEqual(['3']);
  });

  it('compares numbers and dates by value, and leaves empty cells out of comparisons', () => {
    expect(ids(filterRows(orders, columns, where({ columnId: 'total', operator: 'lessThan', value: 500 })))).toEqual([
      '3',
      '4',
      '5',
    ]);
    expect(
      ids(filterRows(orders, columns, where({ columnId: 'total', operator: 'between', value: [80, 300] }))),
    ).toEqual(['3', '4', '5']);
    expect(ids(filterRows(orders, columns, where({ columnId: 'total', operator: 'empty' })))).toEqual(['2']);
    expect(
      ids(filterRows(orders, columns, where({ columnId: 'issuedAt', operator: 'before', value: '2026-02-20' }))),
    ).toEqual(['2']);
    expect(ids(filterRows(orders, columns, where({ columnId: 'urgent', operator: 'true' })))).toEqual(['1', '4']);
  });

  it('combines conditions in and/or groups', () => {
    const filter: DataGridFilter = {
      logic: 'and',
      conditions: [
        { columnId: 'urgent', operator: 'false' },
        {
          logic: 'or',
          conditions: [
            { columnId: 'total', operator: 'greaterThan', value: 200 },
            { columnId: 'customer', operator: 'contains', value: 'sul' },
          ],
        },
      ],
    };

    expect(ids(filterRows(orders, columns, filter))).toEqual(['2', '3']);
  });

  it('reads 1 and 0 as the yes and no the cell shows, and equal numbers within float noise', () => {
    const rows = [
      { id: 'a', flag: 1, total: 10.1 + 20.2 },
      { id: 'b', flag: 0, total: 5 },
    ];
    const cols: DataGridColumnModel<(typeof rows)[number]>[] = [
      { id: 'flag', header: 'Ativo', type: 'boolean' },
      { id: 'total', header: 'Total', type: 'currency' },
    ];

    expect(filterRows(rows, cols, where({ columnId: 'flag', operator: 'true' })).map((row) => row.id)).toEqual(['a']);
    expect(
      filterRows(rows, cols, where({ columnId: 'total', operator: 'equals', value: 30.3 })).map((row) => row.id),
    ).toEqual(['a']);
  });

  it('leaves out of an or group a condition still being written', () => {
    const filter: DataGridFilter = {
      logic: 'or',
      conditions: [
        { columnId: 'total', operator: 'greaterThan', value: 1000 },
        { columnId: 'total', operator: 'lessThan', value: '' },
      ],
    };

    expect(ids(filterRows(orders, columns, filter))).toEqual(['1']);
  });

  it('ignores a condition still being written', () => {
    expect(filterRows(orders, columns, where({ columnId: 'customer', operator: 'contains', value: '' }))).toHaveLength(
      5,
    );
    expect(
      ids(filterRows(orders, columns, where({ columnId: 'total', operator: 'between', value: [80, ''] }))),
    ).toHaveLength(5);
    expect(
      filterRows(orders, columns, where({ columnId: 'total', operator: 'lessThan', value: Number.NaN })),
    ).toHaveLength(5);
  });

  it('filters a set by the shown text, with the empty value last', () => {
    const set = { ...columns[2], filter: 'set' as const };

    expect(distinctTexts(orders, set)).toEqual(['R$\u00a080,00', 'R$\u00a0300,00', 'R$\u00a01.250,00', '']);
    expect(
      ids(filterRows(orders, [set], where({ columnId: 'total', operator: 'in', value: ['R$\u00a0300,00', ''] }))),
    ).toEqual(['2', '3', '4']);
  });
});

describe('summaries', () => {
  const withSummary: DataGridColumnModel<Order>[] = [
    { ...columns[2], summary: 'sum' },
    { ...columns[3], summary: 'max' },
    { ...columns[1], summary: 'count' },
    { id: 'avg', header: 'Média', type: 'number', value: (row) => row.total, summary: 'avg' },
  ];

  it('aggregates the filled values and formats by the column type', () => {
    const values = summarize(orders, withSummary);

    expect(values).toEqual({ total: 1930, issuedAt: '2026-04-01', customer: 5, avg: 482.5 });
    expect(summaryText(withSummary[0], values.total)).toBe('R$\u00a01.930,00');
    expect(summaryText(withSummary[1], values.issuedAt)).toBe('01/04/2026');
    expect(summaryText(withSummary[2], values.customer)).toBe('5');
  });

  it('reads numbers in text as numbers for the minimum and the maximum', () => {
    const rows = [{ v: '5' }, { v: '10' }, { v: '100' }];
    const max: DataGridColumnModel<(typeof rows)[number]>[] = [
      { id: 'v', header: 'Valor', type: 'number', summary: 'max' },
    ];

    expect(summarize(rows, max).v).toBe('100');
  });

  it('leaves the cell blank when nothing is left to aggregate', () => {
    expect(summaryText(withSummary[3], summarize([], withSummary).avg)).toBe('');
  });
});

describe('focus', () => {
  const bounds = { columnIds: ['a', 'b', 'c'], rowKeys: ['r1', 'r2', 'r3', 'r4'], pageStep: 2 };

  it('moves between cells and stops at the edges', () => {
    expect(moveFocus({ rowKey: 'r1', columnId: 'a' }, 'right', bounds)).toEqual({ rowKey: 'r1', columnId: 'b' });
    expect(moveFocus({ rowKey: 'r1', columnId: 'a' }, 'left', bounds)).toEqual({ rowKey: 'r1', columnId: 'a' });
    expect(moveFocus({ rowKey: 'r4', columnId: 'c' }, 'down', bounds)).toEqual({ rowKey: 'r4', columnId: 'c' });
  });

  it('treats the header as the first row', () => {
    expect(moveFocus({ rowKey: 'r1', columnId: 'b' }, 'up', bounds)).toEqual({ rowKey: null, columnId: 'b' });
    expect(moveFocus({ rowKey: null, columnId: 'b' }, 'up', bounds)).toEqual({ rowKey: null, columnId: 'b' });
    expect(moveFocus({ rowKey: null, columnId: 'b' }, 'down', bounds)).toEqual({ rowKey: 'r1', columnId: 'b' });
  });

  it('jumps to the row and grid edges and by pages', () => {
    expect(moveFocus({ rowKey: 'r2', columnId: 'b' }, 'rowEnd', bounds)).toEqual({ rowKey: 'r2', columnId: 'c' });
    expect(moveFocus({ rowKey: 'r2', columnId: 'b' }, 'gridEnd', bounds)).toEqual({ rowKey: 'r4', columnId: 'c' });
    expect(moveFocus({ rowKey: 'r2', columnId: 'b' }, 'gridStart', bounds)).toEqual({ rowKey: null, columnId: 'a' });
    expect(moveFocus({ rowKey: 'r1', columnId: 'b' }, 'pageDown', bounds)).toEqual({ rowKey: 'r3', columnId: 'b' });
    expect(moveFocus({ rowKey: 'r1', columnId: 'b' }, 'pageUp', bounds)).toEqual({ rowKey: null, columnId: 'b' });
  });

  it('stays on the header when there are no rows', () => {
    expect(moveFocus({ rowKey: null, columnId: 'a' }, 'down', { ...bounds, rowKeys: [] })).toEqual({
      rowKey: null,
      columnId: 'a',
    });
  });

  it('gives the place of a vanished cell to the one in the same position, or the last left', () => {
    const focus = { rowKey: 'r2', columnId: 'b' };

    expect(reconcileFocus(focus, ['r1', 'r2'], ['a', 'b'])).toBe(focus);
    expect(reconcileFocus(focus, ['r3'], ['a'])).toEqual({ rowKey: 'r3', columnId: 'a' });
    expect(reconcileFocus(focus, [], ['b'])).toEqual({ rowKey: null, columnId: 'b' });
    expect(reconcileFocus(focus, ['r1', 'r3'], ['b'], 1)).toEqual({ rowKey: 'r3', columnId: 'b' });
    expect(reconcileFocus(focus, ['r1'], ['b'], 1)).toEqual({ rowKey: 'r1', columnId: 'b' });
  });

  it('gives the focus of a collapsed detail back to its row', () => {
    const focus = { rowKey: detailKeyOf('r1'), columnId: 'b' };

    expect(reconcileFocus(focus, ['r1', 'r2'], ['b'], 1)).toEqual({ rowKey: 'r1', columnId: 'b' });
  });
});

describe('expansion', () => {
  it('opens and closes, keeping one open in single mode', () => {
    expect(toggleExpanded(['a'], 'b', 'multiple')).toEqual(['a', 'b']);
    expect(toggleExpanded(['a', 'b'], 'a', 'multiple')).toEqual(['b']);
    expect(toggleExpanded(['a'], 'b', 'single')).toEqual(['b']);
    expect(toggleExpanded(['b'], 'b', 'single')).toEqual([]);
  });

  it('places each open detail right after its row, with a key no row can take', () => {
    const items = bodyItems(['a', 'b', 'c'], (rowKey) => rowKey !== 'b');

    expect(items.map((item) => item.key)).toEqual(['a', detailKeyOf('a'), 'b', 'c', detailKeyOf('c')]);
    expect(items[4]).toEqual({ detail: true, key: detailKeyOf('c'), rowIndex: 2, rowKey: 'c' });
    expect(isDetailKey(items[1].key)).toBe(true);
    expect(isDetailKey('a')).toBe(false);
    expect(isDetailKey(null)).toBe(false);
  });
});

describe('time and datetime columns', () => {
  interface Visit {
    id: string;
    at: string | null;
    when: string | null;
  }

  const visits: Visit[] = [
    { id: '1', at: '14:30', when: '2026-05-21T14:30' },
    { id: '2', at: '09:05', when: '2026-05-21T09:05' },
    { id: '3', at: null, when: null },
    { id: '4', at: '23:59', when: '2026-01-02T23:59' },
  ];
  const cols: DataGridColumnModel<Visit>[] = [
    { id: 'at', header: 'Hora', type: 'time' },
    { id: 'when', header: 'Data e hora', type: 'datetime' },
  ];
  const where = (...conditions: DataGridFilter['conditions']): DataGridFilter => ({ logic: 'and', conditions });
  const visitIds = (rows: readonly Visit[]) => rows.map((row) => row.id);

  it('shows the value as the field does', () => {
    expect(cellText(cols[0], visits[0])).toBe('14:30');
    expect(cellText(cols[1], visits[0])).toBe('21/05/2026 14:30');
    expect(cellText(cols[0], visits[2])).toBe('');
  });

  it('orders by the time, not by the text', () => {
    const loose = [
      { id: 'a', at: '9:30' },
      { id: 'b', at: '10:00' },
      { id: 'c', at: '08:15' },
    ];
    const timeColumn: DataGridColumnModel<(typeof loose)[number]>[] = [{ id: 'at', header: 'Hora', type: 'time' }];

    expect(sortRows(loose, timeColumn, [{ columnId: 'at', direction: 'ascending' }]).map((row) => row.id)).toEqual([
      'c',
      'a',
      'b',
    ]);
    expect(visitIds(sortRows(visits, cols, [{ columnId: 'at', direction: 'ascending' }]))).toEqual([
      '2',
      '1',
      '4',
      '3',
    ]);
  });

  it('orders by the date and the time', () => {
    expect(visitIds(sortRows(visits, cols, [{ columnId: 'when', direction: 'ascending' }]))).toEqual([
      '4',
      '2',
      '1',
      '3',
    ]);
  });

  it('filters a time with is, before, after and between', () => {
    expect(visitIds(filterRows(visits, cols, where({ columnId: 'at', operator: 'equals', value: '14:30' })))).toEqual([
      '1',
    ]);
    expect(visitIds(filterRows(visits, cols, where({ columnId: 'at', operator: 'before', value: '14:30' })))).toEqual([
      '2',
    ]);
    expect(visitIds(filterRows(visits, cols, where({ columnId: 'at', operator: 'after', value: '14:30' })))).toEqual([
      '4',
    ]);
    expect(
      visitIds(filterRows(visits, cols, where({ columnId: 'at', operator: 'between', value: ['09:05', '14:30'] }))),
    ).toEqual(['1', '2']);
    expect(visitIds(filterRows(visits, cols, where({ columnId: 'at', operator: 'empty' })))).toEqual(['3']);
  });

  it('filters a date and time with is, before, after and between', () => {
    expect(
      visitIds(filterRows(visits, cols, where({ columnId: 'when', operator: 'equals', value: '2026-05-21T14:30' }))),
    ).toEqual(['1']);
    expect(
      visitIds(filterRows(visits, cols, where({ columnId: 'when', operator: 'before', value: '2026-05-21T10:00' }))),
    ).toEqual(['2', '4']);
    expect(
      visitIds(filterRows(visits, cols, where({ columnId: 'when', operator: 'after', value: '2026-05-21T10:00' }))),
    ).toEqual(['1']);
    expect(
      visitIds(
        filterRows(
          visits,
          cols,
          where({ columnId: 'when', operator: 'between', value: ['2026-05-21T09:05', '2026-05-21T14:30'] }),
        ),
      ),
    ).toEqual(['1', '2']);
    expect(visitIds(filterRows(visits, cols, where({ columnId: 'when', operator: 'notEmpty' })))).toEqual([
      '1',
      '2',
      '4',
    ]);
  });

  it('gives each type its own filter kind and operators', () => {
    expect(filterKindOf(cols[0])).toBe('time');
    expect(filterKindOf(cols[1])).toBe('datetime');
    expect(operatorsOf(cols[0]).map((operator) => operator.label)).toEqual([
      'Às',
      'Antes de',
      'Depois de',
      'Entre',
      'Vazio',
      'Preenchido',
    ]);
    expect(operatorsOf(cols[1]).map((operator) => operator.label)).toEqual([
      'Em',
      'Antes de',
      'Depois de',
      'Entre',
      'Vazio',
      'Preenchido',
    ]);
    expect(operatorsOf(cols[1]).map((operator) => operator.id)).toEqual([
      'equals',
      'before',
      'after',
      'between',
      'empty',
      'notEmpty',
    ]);
  });
});
