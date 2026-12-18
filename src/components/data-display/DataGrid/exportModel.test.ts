import { toCsv, toExportMatrix, toTsv, type DataGridExportModel } from './exportModel';

const model: DataGridExportModel = {
  title: 'Pedidos',
  scope: 'filtered',
  tree: false,
  columns: [
    { id: 'id', header: 'Nº', numeric: false, type: 'text', align: 'start', width: 80 },
    { id: 'customer', header: 'Cliente', numeric: false, type: 'text', align: 'start', width: 160 },
    { id: 'total', header: 'Total', numeric: true, type: 'currency', align: 'end', width: 120 },
  ],
  rows: [
    {
      depth: 0,
      cells: [
        { text: 'P-1', value: 'P-1' },
        { text: 'Atacado; "Sul"', value: 'Atacado; "Sul"' },
        { text: 'R$ 1.250,50', value: 1250.5 },
      ],
    },
  ],
};

describe('csv', () => {
  it('writes numbers without float noise and keeps text from running as a formula', () => {
    const csv = toCsv({
      ...model,
      rows: [
        {
          depth: 0,
          cells: [
            { text: '=HYPERLINK("x")', value: '=HYPERLINK("x")' },
            { text: '-', value: '-' },
            { text: 'R$ 30,30', value: 10.1 + 20.2 },
          ],
        },
        {
          depth: 0,
          cells: [
            { text: '', value: '' },
            { text: '', value: '' },
            { text: '', value: 1e-7 },
          ],
        },
      ],
    });

    expect(csv.split('\r\n').slice(1, 3)).toEqual([`"'=HYPERLINK(""x"")";-;30,3`, ';;0,0000001']);
  });

  const formatted: DataGridExportModel = {
    ...model,
    columns: [
      { id: 'text', header: 'Texto', numeric: false, type: 'text', align: 'start', width: 120 },
      { id: 'value', header: 'Valor', numeric: false, type: 'number', align: 'end', width: 120 },
    ],
  };
  const firstField = (text: string) =>
    toCsv({
      ...formatted,
      rows: [
        {
          depth: 0,
          cells: [
            { text, value: text },
            { text: '', value: null },
          ],
        },
      ],
    })
      .split('\r\n')[1]
      .slice(0, -1);

  it('writes the raw number of a formatted number or currency column, without the formula guard', () => {
    const csv = toCsv({
      ...formatted,
      columns: [{ ...formatted.columns[1], type: 'currency' }, formatted.columns[1]],
      rows: [
        {
          depth: 0,
          cells: [
            { text: '-R$ 10,00', value: -10 },
            { text: '-12,5%', value: -12.5 },
          ],
        },
        {
          depth: 0,
          cells: [
            { text: 'R$ 5,00', value: 5 },
            { text: '5 dia(s)', value: 5 },
          ],
        },
      ],
    });

    expect(csv.split('\r\n').slice(1, 3)).toEqual(['-10;-12,5', '5;5']);
  });

  it('keeps the formula guard on text, looking past the leading spaces', () => {
    expect(firstField(' =1+1')).toBe("' =1+1");
    expect(firstField('-R$ 10,00')).toBe(`'-R$ 10,00`);
    expect(firstField('@SOMA(A1)')).toBe(`'@SOMA(A1)`);
  });

  it('writes the text the spreadsheet would convert as a text formula, and leaves sign-and-digit text unguarded', () => {
    expect(firstField('00123')).toBe(`"=""00123"""`);
    expect(firstField('7891234567890')).toBe(`"=""7891234567890"""`);
    expect(firstField('24.10')).toBe(`"=""24.10"""`);
    expect(firstField('24/10')).toBe(`"=""24/10"""`);
    expect(firstField('+55 11 9999')).toBe(`"=""+55 11 9999"""`);
    expect(firstField('-12,5%')).toBe(`"=""-12,5%"""`);
    expect(firstField('12345')).toBe('12345');
    expect(firstField('12,5')).toBe('12,5');
    expect(firstField('5 dia(s)')).toBe('5 dia(s)');
    expect(firstField('Pedido 24.10')).toBe('Pedido 24.10');
  });

  it('leaves the time shape out of the leading zero rule in a text column', () => {
    expect(firstField('00:00')).toBe('00:00');
    expect(firstField('08:30')).toBe('08:30');
    expect(firstField('08:30:15')).toBe('08:30:15');
    expect(firstField('23:53')).toBe('23:53');
    expect(firstField('0830')).toBe(`"=""0830"""`);
  });

  it('writes date, time and date-time columns as shown, without the text formula', () => {
    const rows = [
      ['01/01/2026', '00:00', '01/01/2026 00:00'],
      ['04/12/2026', '23:53', '04/12/2026 23:53'],
    ];
    const csv = toCsv({
      ...model,
      columns: [
        { id: 'date', header: 'Emissão', numeric: false, type: 'date', align: 'start', width: 120 },
        { id: 'time', header: 'Hora', numeric: false, type: 'time', align: 'start', width: 100 },
        { id: 'datetime', header: 'Momento', numeric: false, type: 'datetime', align: 'start', width: 160 },
      ],
      rows: rows.map((texts) => ({ depth: 0, cells: texts.map((text) => ({ text, value: text })) })),
    });

    expect(csv.split('\r\n').slice(1, 3)).toEqual([
      '01/01/2026;00:00;01/01/2026 00:00',
      '04/12/2026;23:53;04/12/2026 23:53',
    ]);
  });

  it('writes UTF-8 with BOM, semicolons and plain decimal numbers', () => {
    expect(toCsv(model)).toBe('﻿Nº;Cliente;Total\r\nP-1;"Atacado; ""Sul""";1250,5\r\n');
  });

  it('adds the totals and, in a tree, the level of each row', () => {
    const csv = toCsv({
      ...model,
      tree: true,
      rows: [{ ...model.rows[0], depth: 1 }],
      summary: [
        { text: '', value: undefined },
        { text: '', value: undefined },
        { text: 'R$ 1.250,50', value: 1250.5 },
      ],
    });

    expect(csv.split('\r\n')).toEqual(['﻿Nível;Nº;Cliente;Total', '2;P-1;"Atacado; ""Sul""";1250,5', ';;;1250,5', '']);
  });
});

describe('clipboard text and matrices', () => {
  const copied: DataGridExportModel = {
    ...model,
    columns: [model.columns[1], model.columns[2]],
    rows: [
      {
        depth: 0,
        cells: [
          { text: 'Café', value: 'Café' },
          { text: 'R$ 12,50', value: 12.5 },
        ],
      },
      {
        depth: 0,
        cells: [
          { text: 'Linha\ncom "aspas"', value: 'x' },
          { text: '', value: null },
        ],
      },
    ],
    summary: [
      { text: 'Total', value: undefined },
      { text: 'R$ 12,50', value: 12.5 },
    ],
  };

  it('writes tab-separated text, quoting the fields that break the format', () => {
    expect(toTsv(copied, false)).toBe('Café\tR$ 12,50\r\n"Linha\ncom ""aspas"""\t');
    expect(toTsv(copied, true).split('\r\n')[0]).toBe('Cliente\tTotal');
  });

  it('hands the model over as matrices of displayed text or raw values', () => {
    expect(toExportMatrix(copied, 'text').rows[0]).toEqual(['Café', 'R$ 12,50']);
    expect(toExportMatrix(copied, 'raw').rows[0]).toEqual(['Café', 12.5]);
    expect(toExportMatrix(copied, 'raw')).toMatchObject({ header: ['Cliente', 'Total'], summary: [undefined, 12.5] });
  });
});
