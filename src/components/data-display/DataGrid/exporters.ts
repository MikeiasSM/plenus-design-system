import { toCsv, type DataGridExporter, type DataGridExportModel } from './exportModel';

const REVOKE_DELAY = 40_000;

/** Baixa o texto como arquivo, pelo link temporário que o navegador entende como download. */
export function downloadText(fileName: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName;
  link.click();
  /* O Safari perde o download se o endereço sai antes de ele começar. */
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY);
}

export interface DataGridCsvExporterOptions {
  /** O nome do arquivo, com a extensão. Sem ele, o título da grade mais `.csv`. */
  fileName?: (model: DataGridExportModel) => string;
}

function defaultFileName(model: DataGridExportModel) {
  return `${model.title.trim() || 'dados'}.csv`;
}

/** O exportador de CSV do núcleo, com o nome do arquivo decidido pelo produto, como o título e a data. */
export function createCsvExporter({ fileName = defaultFileName }: DataGridCsvExporterOptions = {}): DataGridExporter {
  return {
    id: 'csv',
    label: 'CSV',
    export: (model) => downloadText(fileName(model), toCsv(model), 'text/csv;charset=utf-8'),
  };
}

export const dataGridCsvExporter: DataGridExporter = createCsvExporter();
