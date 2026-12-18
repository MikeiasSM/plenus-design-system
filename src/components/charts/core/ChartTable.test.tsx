import { render, screen } from '@testing-library/react';
import { ChartTable } from './ChartTable';

class Observador {
  constructor(private aviso: () => void) {}
  observe() {
    this.aviso();
  }
  disconnect() {}
}

function transbordar(transborda: boolean) {
  vi.stubGlobal('ResizeObserver', Observador);
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, value: transborda ? 400 : 100 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 100 });
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight');
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
});

const tabela = () => (
  <ChartTable columns={['Vendas']} rows={[{ cells: ['10'], header: 'Jan', key: 'jan' }]} title="Vendas por mês" />
);

describe('ChartTable', () => {
  it('fica focável e nomeada quando transborda', async () => {
    transbordar(true);
    render(tabela());

    expect(await screen.findByRole('region', { name: 'Tabela: Vendas por mês' })).toHaveAttribute('tabindex', '0');
  });

  it('não vira parada de Tab quando cabe', () => {
    transbordar(false);
    render(tabela());

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.getByRole('table').parentElement).not.toHaveAttribute('tabindex');
  });
});
