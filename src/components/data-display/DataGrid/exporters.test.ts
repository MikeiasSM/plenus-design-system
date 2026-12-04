import { createCsvExporter, dataGridCsvExporter } from './exporters';
import type { DataGridExportModel } from './exportModel';

const model: DataGridExportModel = {
  title: 'Pedidos',
  scope: 'filtered',
  tree: false,
  columns: [{ id: 'id', header: 'Nº', numeric: false, type: 'text', align: 'start', width: 80 }],
  rows: [{ depth: 0, cells: [{ text: 'P-1', value: 'P-1' }] }],
};

function downloadedName(run: () => void) {
  const names: string[] = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    names.push(this.download);
  });
  const created = vi.fn(() => 'blob:x');
  Object.assign(URL, { createObjectURL: created, revokeObjectURL: vi.fn() });

  run();
  click.mockRestore();

  return names[0];
}

describe('csv exporter', () => {
  it('names the file after the title by default', () => {
    expect(downloadedName(() => void dataGridCsvExporter.export(model))).toBe('Pedidos.csv');
    expect(downloadedName(() => void createCsvExporter().export(model))).toBe('Pedidos.csv');
  });

  it('takes the file name from the product', () => {
    const exporter = createCsvExporter({ fileName: (exported) => `${exported.title} 2026-12-04.csv` });

    expect(exporter).toMatchObject({ id: 'csv', label: 'CSV' });
    expect(downloadedName(() => void exporter.export(model))).toBe('Pedidos 2026-12-04.csv');
  });
});
