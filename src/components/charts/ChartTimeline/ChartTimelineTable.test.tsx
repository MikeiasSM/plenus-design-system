import { fireEvent, render, screen } from '@testing-library/react';
import { ChartTimelineTable, type TimelineTableSource } from './ChartTimelineTable';

const entry = { color: 'red', duration: '4h', end: '12:00', name: 'Ativo', start: '08:00' };

const sources = (count: number): TimelineTableSource[] =>
  Array.from({ length: count }, (_, index) => ({
    entryCount: 1,
    key: `r${index}`,
    read: vi.fn(() => ({ entries: [entry], key: `r${index}`, label: `Linha ${index}` })),
  }));

const props = {
  emptyRowLabel: 'Sem registro',
  overscan: 0,
  showDependencies: false,
  showProgress: false,
  title: 'Jornada',
  virtualized: false,
};

describe('ChartTimelineTable', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sem as opções novas não marca índices nem a coluna de dependência', () => {
    const { container } = render(<ChartTimelineTable {...props} rows={sources(3)} />);

    expect(screen.getByRole('table')).not.toHaveAttribute('aria-rowcount');
    expect(container.querySelector('[aria-rowindex], [data-section], [style*="height"]')).toBeNull();
    expect(screen.queryByText('Depende de')).toBeNull();
    expect(screen.getAllByRole('rowheader')).toHaveLength(3);
    expect(container.querySelector('caption')).toHaveTextContent(/^Jornada$/);
  });

  it('mostra a dependência, o período e a linha fora da faixa', () => {
    const { container } = render(
      <ChartTimelineTable
        {...props}
        period="05/10 a 09/10"
        rows={[
          { ...sources(1)[0], read: () => ({ entries: [{ ...entry, dependsOn: 'Projeto' }], key: 'a', label: 'A' }) },
          { entryCount: 0, key: 'b', read: () => ({ entries: [], key: 'b', label: 'B', outOfRange: true }) },
        ]}
        showDependencies
      />,
    );

    expect(screen.getByRole('columnheader', { name: 'Depende de' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Projeto' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Fora da faixa' })).toBeInTheDocument();
    expect(container.querySelector('caption')).toHaveTextContent('Jornada, 05/10 a 09/10');
  });

  it('virtualizada, desenha só a janela, com a contagem e os índices da tabela inteira', () => {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 40 } as DOMRect);
    const rows = sources(100);

    render(<ChartTimelineTable {...props} height={100} rows={rows} virtualized />);

    const region = screen.getByRole('region', { name: 'Tabela: Jornada' });

    expect(region).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '201');
    expect(screen.getAllByRole('rowheader')).toHaveLength(3);
    expect(rows[50].read).not.toHaveBeenCalled();

    fireEvent.scroll(region, { target: { scrollTop: 2000 } });

    expect(screen.getByRole('rowheader', { name: 'Linha 50' }).closest('tr')).toHaveAttribute('aria-rowindex', '102');
    expect(screen.queryByRole('rowheader', { name: 'Linha 0' })).toBeNull();
  });
});
