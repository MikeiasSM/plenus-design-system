import type { DataGridExportColumn, DataGridExportModel, DataGridExporter } from '@plenustech/design-system';

/**
 * Exemplo de exportador de XLSX escrito pelo produto, sem dependência: o arquivo é um ZIP sem compressão com as partes
 * mínimas da planilha. O `type` de cada coluna decide como a célula é escrita: número e moeda como número, data como
 * data, booleano como verdadeiro ou falso e o resto como texto. A `width` da tela vira a largura da coluna.
 */

const ESTILO = { padrao: 0, data: 1, moeda: 2, dataHora: 3 } as const;

function xml(texto: string) {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function coluna(indice: number) {
  let nome = '';
  for (let resto = indice + 1; resto > 0; resto = Math.floor((resto - 1) / 26)) {
    nome = String.fromCharCode(65 + ((resto - 1) % 26)) + nome;
  }
  return nome;
}

/** Dias desde 30/12/1899, como a planilha conta as datas, sem o fuso deslocar o dia. */
function serialDaData(valor: unknown) {
  const isoDia = typeof valor === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor) : null;
  const instante = isoDia
    ? Date.UTC(Number(isoDia[1]), Number(isoDia[2]) - 1, Number(isoDia[3]))
    : (() => {
        const data = valor instanceof Date ? valor : new Date(String(valor));
        return Number.isNaN(data.getTime())
          ? Number.NaN
          : Date.UTC(
              data.getFullYear(),
              data.getMonth(),
              data.getDate(),
              data.getHours(),
              data.getMinutes(),
              data.getSeconds(),
            );
      })();

  return (instante - Date.UTC(1899, 11, 30)) / 86_400_000;
}

function celula(referencia: string, column: DataGridExportColumn | undefined, valor: unknown, texto: string) {
  const textoInline = () =>
    texto ? `<c r="${referencia}" t="inlineStr"><is><t xml:space="preserve">${xml(texto)}</t></is></c>` : '';

  if (valor === null || valor === undefined || valor === '') {
    return textoInline();
  }
  if (
    (column?.type === 'number' || column?.type === 'currency') &&
    typeof valor === 'number' &&
    Number.isFinite(valor)
  ) {
    return `<c r="${referencia}" s="${column.type === 'currency' ? ESTILO.moeda : ESTILO.padrao}"><v>${valor}</v></c>`;
  }
  if (column?.type === 'date' || column?.type === 'datetime') {
    const serial = serialDaData(valor);
    if (Number.isFinite(serial)) {
      return `<c r="${referencia}" s="${column.type === 'date' ? ESTILO.data : ESTILO.dataHora}"><v>${serial}</v></c>`;
    }
  }
  if (column?.type === 'boolean' && typeof valor === 'boolean') {
    return `<c r="${referencia}" t="b"><v>${valor ? 1 : 0}</v></c>`;
  }

  return textoInline();
}

function planilha(modelo: DataGridExportModel) {
  const larguras = modelo.columns
    .map(
      (column, indice) =>
        `<col min="${indice + 1}" max="${indice + 1}" width="${Math.max(8, Math.round(column.width / 7))}" customWidth="1"/>`,
    )
    .join('');
  const linha = (numero: number, celulas: string[]) => `<row r="${numero}">${celulas.join('')}</row>`;
  const titulos = linha(
    1,
    modelo.columns.map((column, indice) => celula(`${coluna(indice)}1`, undefined, column.header, column.header)),
  );
  const corpo = modelo.rows.map((row, linhaIndice) =>
    linha(
      linhaIndice + 2,
      row.cells.map((cell, indice) =>
        celula(`${coluna(indice)}${linhaIndice + 2}`, modelo.columns[indice], cell.value, cell.text),
      ),
    ),
  );
  const totais = modelo.summary
    ? [
        linha(
          modelo.rows.length + 2,
          modelo.summary.map((cell, indice) =>
            celula(`${coluna(indice)}${modelo.rows.length + 2}`, modelo.columns[indice], cell.value, cell.text),
          ),
        ),
      ]
    : [];

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${larguras}</cols><sheetData>${[titulos, ...corpo, ...totais].join('')}</sheetData></worksheet>`;
}

function partes(modelo: DataGridExportModel): [string, string][] {
  const nomeDaAba = xml((modelo.title.trim() || 'Dados').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));

  return [
    [
      '[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    ],
    [
      '_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    ],
    [
      'xl/workbook.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nomeDaAba}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    ],
    [
      'xl/styles.xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="22" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    ],
    ['xl/worksheets/sheet1.xml', planilha(modelo)],
  ];
}

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = TABELA_CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** ZIP sem compressão (método 0): cabeçalho local de cada arquivo, o diretório central e o fim do diretório. */
function zip(arquivos: [string, string][]) {
  const codificador = new TextEncoder();
  const locais: Uint8Array<ArrayBuffer>[] = [];
  const central: Uint8Array<ArrayBuffer>[] = [];
  let deslocamento = 0;

  for (const [nome, conteudo] of arquivos) {
    const nomeEmBytes = codificador.encode(nome);
    const dados = codificador.encode(conteudo);
    const crc = crc32(dados);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, dados.length, true);
    local.setUint32(22, dados.length, true);
    local.setUint16(26, nomeEmBytes.length, true);
    locais.push(new Uint8Array(local.buffer), nomeEmBytes, dados);

    const entrada = new DataView(new ArrayBuffer(46));
    entrada.setUint32(0, 0x02014b50, true);
    entrada.setUint16(4, 20, true);
    entrada.setUint16(6, 20, true);
    entrada.setUint32(16, crc, true);
    entrada.setUint32(20, dados.length, true);
    entrada.setUint32(24, dados.length, true);
    entrada.setUint16(28, nomeEmBytes.length, true);
    entrada.setUint32(42, deslocamento, true);
    central.push(new Uint8Array(entrada.buffer), nomeEmBytes);

    deslocamento += 30 + nomeEmBytes.length + dados.length;
  }

  const tamanhoCentral = central.reduce((soma, parte) => soma + parte.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamanhoCentral, true);
  fim.setUint32(16, deslocamento, true);

  return new Blob([...locais, ...central, new Uint8Array(fim.buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export const exportadorXlsx: DataGridExporter = {
  id: 'xlsx',
  label: 'Excel',
  export: (modelo) => {
    const endereco = URL.createObjectURL(zip(partes(modelo)));
    const link = document.createElement('a');
    link.href = endereco;
    link.download = `${modelo.title.trim() || 'dados'}.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(endereco), 40_000);
  },
};
