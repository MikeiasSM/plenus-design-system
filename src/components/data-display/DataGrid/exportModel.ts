/** Modelo de exportação do DataGrid e o CSV do núcleo. Sem React e sem DOM: o arquivo sai por um exportador. */

import type { DataGridAlign, DataGridColumnType } from './gridState';

export type DataGridExportScope = 'filtered' | 'selected' | 'page';

export interface DataGridExportColumn {
  /** O alinhamento da coluna na tela, do tipo ou de `align`. */
  align: DataGridAlign;
  header: string;
  id: string;
  /** Número ou moeda sem formato próprio: o valor cru vale o mesmo que a tela mostra. */
  numeric: boolean;
  /** O tipo da coluna, `text` quando ela não declara outro. */
  type: DataGridColumnType;
  /** A largura da coluna na tela, em pixels. */
  width: number;
}

export interface DataGridExportCell {
  /** Como aparece na célula. */
  text: string;
  /** O valor cru, para o exportador que escreve número e data como tais. */
  value: unknown;
}

export interface DataGridExportRow {
  cells: readonly DataGridExportCell[];
  /** Nível na árvore, a partir de 0; fora dela, sempre 0. */
  depth: number;
}

/** As colunas na ordem da tela, as linhas do escopo na ordem atual e os totais, quando há. */
export interface DataGridExportModel {
  columns: readonly DataGridExportColumn[];
  rows: readonly DataGridExportRow[];
  scope: DataGridExportScope;
  summary?: readonly DataGridExportCell[];
  title: string;
  tree: boolean;
}

/** Adaptador de exportação: o CSV vem no núcleo; XLSX e PDF entram por exportador do produto, inclusive assíncrono. */
export interface DataGridExporter {
  export: (model: DataGridExportModel) => void | Promise<void>;
  id: string;
  label: string;
}

const SEPARATOR = ';';
/** Sem milhar, com vírgula e sem o ruído do ponto flutuante nem notação científica. */
const plainNumber = new Intl.NumberFormat('pt-BR', { useGrouping: false, maximumSignificantDigits: 15 });

/** Só sinal, dígitos, espaço e pontuação, como um telefone ou um percentual: não é fórmula. */
const NUMBER_LIKE = /^[\s+\-\d.,;:/()%]*$/;
const FORMULA_START = /^[=+\-@\t\r]/;
/** Hora, como `08:30` ou `08:30:15`: o zero à frente é da forma, e a planilha a lê como hora sem perder nada. */
const TIME_SHAPE = /^\d{1,2}:\d{2}(?::\d{2})?$/;
const DATE_TYPES: ReadonlySet<string> = new Set(['date', 'time', 'datetime']);

/** Texto que a planilha converteria e perderia: zero à esquerda, 12 dígitos ou mais, sinal à frente, notação científica, ponto entre dígitos ou forma de data. */
function spreadsheetConverts(text: string) {
  const trimmed = text.trim();

  return (
    ((/^0\d/.test(trimmed) && !TIME_SHAPE.test(trimmed)) ||
      /^\d{12,}$/.test(trimmed) ||
      /^[+-]\s*\d/.test(trimmed) ||
      /^\d+(?:[.,]\d+)?e[+-]?\d+$/i.test(trimmed) ||
      (/^\d+(?:[.,]\d+)*$/.test(trimmed) && trimmed.includes('.')) ||
      /^\d{1,4}([/-])\d{1,2}(?:\1\d{1,4})?$/.test(trimmed)) &&
    NUMBER_LIKE.test(trimmed)
  );
}

/**
 * Número ou moeda com valor cru numérico sai como número que a planilha em português lê, mesmo com `format`.
 * O texto que a planilha leria como fórmula ganha o apóstrofo, como a OWASP pede, olhando o primeiro caractere que não é espaço;
 * o que só tem sinal, dígitos e pontuação não é fórmula. O texto que a planilha converteria sai como `="00123"`, fora das
 * colunas de data e hora e da forma de hora, que a planilha lê sem perder nada.
 */
function csvText(column: DataGridExportColumn, cell: DataGridExportCell) {
  if (
    (column.type === 'number' || column.type === 'currency') &&
    typeof cell.value === 'number' &&
    Number.isFinite(cell.value)
  ) {
    return plainNumber.format(cell.value);
  }
  if (FORMULA_START.test(cell.text.replace(/^ +/, '')) && !NUMBER_LIKE.test(cell.text)) {
    return `'${cell.text}`;
  }

  /* Data e hora saem como a tela as mostra: a planilha as lê como data e hora, que é o que a coluna é. */
  return !DATE_TYPES.has(column.type) && spreadsheetConverts(cell.text) ? `="${cell.text}"` : cell.text;
}

function csvField(text: string) {
  return /[";\r\n]/.test(text) || text !== text.trim() ? `"${text.replace(/"/g, '""')}"` : text;
}

/** UTF-8 com BOM e separador `;`, como a planilha em português abre sem perguntar. Na árvore, o nível vem primeiro. */
export function toCsv(model: DataGridExportModel) {
  const line = (cells: readonly string[]) => cells.map(csvField).join(SEPARATOR);
  const level = (text: string) => (model.tree ? [text] : []);
  const lines = [
    line([...level('Nível'), ...model.columns.map((column) => column.header)]),
    ...model.rows.map((row) =>
      line([...level(String(row.depth + 1)), ...row.cells.map((cell, index) => csvText(model.columns[index], cell))]),
    ),
  ];

  if (model.summary) {
    lines.push(line([...level(''), ...model.summary.map((cell, index) => csvText(model.columns[index], cell))]));
  }

  return `﻿${lines.join('\r\n')}\r\n`;
}

export function tsvField(text: string) {
  return /[\t\r\n"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** O que a planilha cola em células: texto como na tela, abas entre as colunas e quebras entre as linhas. Sem totais. */
export function toTsv(model: DataGridExportModel, withHeaders: boolean) {
  const line = (cells: readonly string[]) => cells.map(tsvField).join('\t');
  const lines = model.rows.map((row) => line(row.cells.map((cell) => cell.text)));

  return (withHeaders ? [line(model.columns.map((column) => column.header)), ...lines] : lines).join('\r\n');
}

export type DataGridExportValues = 'text' | 'raw';

export interface DataGridExportMatrix {
  header: string[];
  rows: unknown[][];
  /** Os totais, na ordem das colunas, quando o modelo os traz. */
  summary?: unknown[];
}

/** O modelo em matrizes, que a maioria das bibliotecas de planilha e de PDF recebe: o texto da tela ou o valor cru. */
export function toExportMatrix(model: DataGridExportModel, values: DataGridExportValues): DataGridExportMatrix {
  const valueOf = (cell: DataGridExportCell) => (values === 'text' ? cell.text : cell.value);

  return {
    header: model.columns.map((column) => column.header),
    rows: model.rows.map((row) => row.cells.map(valueOf)),
    summary: model.summary?.map(valueOf),
  };
}
