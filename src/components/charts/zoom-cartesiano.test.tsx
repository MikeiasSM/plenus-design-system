import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { ChartArea } from './ChartArea';
import { ChartBar, type ChartBarProps } from './ChartBar';
import { ChartCombo } from './ChartCombo';
import { ChartLine } from './ChartLine';
import type { ChartZoomProps } from './core';
import { renderChartSvg } from './core/exportChart';

const categories = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago'];
const values = [10, 20, 30, 40, 50, 60, 70, 800];

type Extra = ChartZoomProps & {
  exportable?: boolean;
  height?: number | 'fill';
  onHover?: ChartBarProps['onHover'];
  onMarkClick?: ChartBarProps['onMarkClick'];
};

const common = { categories, title: 'Vendas' };
const line = [{ label: 'A', values }];
const charts: [string, ComponentType<Extra>][] = [
  ['ChartLine', (props: Extra) => <ChartLine {...common} series={line} {...props} />],
  ['ChartArea', (props: Extra) => <ChartArea {...common} series={line} {...props} />],
  ['ChartBar', (props: Extra) => <ChartBar {...common} series={line} {...props} />],
  ['ChartBar deitado', (props: Extra) => <ChartBar {...common} orientation="horizontal" series={line} {...props} />],
  [
    'ChartCombo',
    (props: Extra) => <ChartCombo {...common} series={[{ kind: 'bar', label: 'A', values }]} {...props} />,
  ],
];

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 640 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 320 });
});
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
  vi.useRealTimers();
});

const svg = () => document.querySelector('[data-chart-canvas]')!;
const marks = () => [...svg().querySelectorAll('[role="button"], [role="graphics-symbol"]')];
const names = () => marks().map((mark) => mark.getAttribute('aria-label')!.split(':')[0].split(', ')[1]);
const zoomArea = () => screen.getByRole('group', { name: /^Zoom de Vendas/ });
const button = (name: string) => screen.getByRole('button', { name });

describe.each(charts)('zoom no %s', (_, Chart) => {
  it('sem as propriedades novas, não há invólucro, controles nem região viva', () => {
    render(<Chart />);

    expect(names()).toEqual(categories);
    expect(screen.queryByRole('group', { name: /^Zoom de/ })).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Aproximar' })).toBeNull();
  });

  it('visibleRange vale sem zoomable, só recortando', () => {
    render(<Chart visibleRange={{ end: 3, start: 1 }} />);

    expect(names()).toEqual(['fev', 'mar', 'abr']);
    expect(screen.queryByRole('group', { name: /^Zoom de/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Aproximar' })).toBeNull();
  });

  it('o eixo de valor se ajusta ao trecho', () => {
    render(<Chart defaultVisibleRange={{ end: 3, start: 0 }} />);

    expect(svg().textContent).not.toMatch(/800/);
  });

  it('o teclado e os botões aproximam, deslocam e voltam', () => {
    const onVisibleRangeChange = vi.fn();
    render(<Chart onVisibleRangeChange={onVisibleRangeChange} zoomable />);

    expect(zoomArea()).toHaveAttribute('tabindex', '0');
    expect(button('Afastar')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.keyDown(zoomArea(), { key: '+' });
    expect(names()).toHaveLength(5);
    const first = names()[0];
    const [shift, back] = _ === 'ChartBar deitado' ? ['ArrowDown', 'ArrowUp'] : ['ArrowRight', 'ArrowLeft'];
    fireEvent.keyDown(zoomArea(), { key: shift, shiftKey: true });
    expect(names()[0]).not.toBe(first);
    fireEvent.keyDown(zoomArea(), { key: back, shiftKey: true });
    expect(names()[0]).toBe(first);
    fireEvent.click(button('Vista inteira'));
    expect(names()).toEqual(categories);
    expect(onVisibleRangeChange).toHaveBeenLastCalledWith(null);
    fireEvent.click(button('Aproximar'));
    expect(screen.getByText('5 de 8')).toBeInTheDocument();
  });

  it('showZoomControls falso tira a linha e mantém o gesto', () => {
    render(<Chart showZoomControls={false} zoomable />);

    expect(screen.queryByRole('group', { name: 'Faixa visível' })).toBeNull();
    fireEvent.keyDown(zoomArea(), { key: '+' });
    expect(names()).toHaveLength(5);
  });

  it('o hover e o clique entregam o índice do array completo, e o foco não some', () => {
    const onMarkClick = vi.fn();
    const onHover = vi.fn();
    render(<Chart defaultVisibleRange={{ end: 7, start: 4 }} onHover={onHover} onMarkClick={onMarkClick} zoomable />);

    expect(zoomArea()).toHaveAttribute('tabindex', '-1');
    act(() => (marks()[1] as SVGElement).focus());
    expect(onHover).toHaveBeenLastCalledWith({ category: 'jun', index: 5 });
    fireEvent.click(marks()[1]);
    expect(onMarkClick).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'jun', index: 5 }));

    fireEvent.keyDown(marks()[1], { key: '+' });
    expect(names()).toHaveLength(3);
    expect(zoomArea().contains(document.activeElement)).toBe(true);
  });

  it('o arraste seleciona, esconde o balão e não vira clique', () => {
    const onMarkClick = vi.fn();
    render(<Chart onMarkClick={onMarkClick} zoomable />);
    const across = _ === 'ChartBar deitado';
    const pointer = (position: number) => ({
      button: 0,
      buttons: 1,
      clientX: across ? 300 : position,
      clientY: across ? position : 100,
      pointerId: 1,
      pointerType: 'mouse',
    });

    fireEvent.pointerDown(marks()[0], pointer(across ? 20 : 200));
    fireEvent.pointerMove(marks()[0], pointer(across ? 150 : 420));
    expect(svg().textContent).toMatch(/ a .+ \(\d\)/);
    fireEvent.pointerUp(marks()[0], pointer(across ? 150 : 420));
    fireEvent.click(zoomArea().querySelector('[role="button"]')!);

    expect(names().length).toBeLessThan(8);
    expect(onMarkClick).not.toHaveBeenCalled();
  });

  it('na tabela mostra a faixa, mantém os controles e tira o gesto', () => {
    render(<Chart defaultVisibleRange={{ end: 3, start: 1 }} overview zoomable />);

    fireEvent.click(button('Ver como tabela'));

    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(button('Aproximar')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Visão geral' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /^Zoom de/ })).toBeNull();
  });

  it('o arquivo exportado leva a faixa e nada dos controles nem da visão geral', () => {
    render(<Chart defaultVisibleRange={{ end: 3, start: 1 }} exportable overview zoomable />);

    const { markup } = renderChartSvg(document.querySelector('figure')!);

    expect(markup).toContain('>fev<');
    expect(markup).not.toContain('>mai<');
    expect(markup).not.toMatch(/Escolher faixa|Vista inteira|3 de 8/);
  });

  it('a escolha por campos pede a faixa', () => {
    render(<Chart zoomable />);

    fireEvent.click(button('Escolher faixa'));
    fireEvent.click(screen.getByRole('combobox', { name: 'De' }));
    fireEvent.click(screen.getByRole('option', { name: 'mar' }));

    expect(names()[0]).toBe('mar');
  });

  it('anuncia a faixa nova, também a do produto, e nada na montagem', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Chart visibleRange={null} zoomable />);
    const status = () => screen.getByRole('status');

    act(() => vi.advanceTimersByTime(1000));
    expect(status()).toHaveTextContent('');
    rerender(<Chart visibleRange={{ end: 3, start: 1 }} zoomable />);
    act(() => vi.advanceTimersByTime(1000));
    expect(status()).toHaveTextContent('Faixa de fev a abr: 3 de 8 categorias');
    rerender(<Chart visibleRange={null} zoomable />);
    act(() => vi.advanceTimersByTime(1000));
    expect(status()).toHaveTextContent('Vista inteira: 8 categorias');
  });

  it('o zoom é inerte quando as categorias não passam do mínimo, e vazio não tem controles', () => {
    const { unmount } = render(<Chart minVisibleCategories={20} zoomable />);

    expect(button('Aproximar')).toHaveAttribute('aria-disabled', 'true');
    expect(zoomArea()).not.toHaveAttribute('tabindex');
    fireEvent.keyDown(zoomArea(), { key: '+' });
    expect(names()).toEqual(categories);
    unmount();

    render(<ChartLine categories={[]} series={[]} title="Vazio" zoomable />);
    expect(screen.queryByRole('button', { name: 'Aproximar' })).toBeNull();
  });

  it('em fill, sem espaço sai a visão geral e depois os controles', () => {
    let drawing = 320;
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => drawing });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get(this: HTMLElement) {
        if (this.hasAttribute('data-zoom-bar')) return 28;
        if (this.querySelector(':scope > [aria-label="Visão geral"]')) return 48;
        // O corpo do gráfico, com o desenho; o rodapé fica em zero.
        return this.tagName === 'DIV' && this.querySelector('[data-chart-canvas]') ? drawing : 0;
      },
    });
    const { unmount } = render(<Chart height="fill" overview zoomable />);
    expect(screen.getByRole('group', { name: 'Visão geral' })).toBeInTheDocument();
    unmount();

    drawing = 240;
    const tight = render(<Chart height="fill" overview zoomable />);
    expect(screen.queryByRole('group', { name: 'Visão geral' })).toBeNull();
    expect(button('Aproximar')).toBeInTheDocument();
    tight.unmount();

    drawing = 170;
    render(<Chart height="fill" overview zoomable />);
    expect(screen.queryByRole('button', { name: 'Aproximar' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Visão geral' })).toBeNull();
  });

  it('o foco segue a categoria, ou a mais próxima à vista', () => {
    const onHover = vi.fn();
    render(<Chart onHover={onHover} onMarkClick={vi.fn()} zoomable />);
    const focused = () => document.activeElement!.getAttribute('aria-label')!;
    const [shift, back] = _ === 'ChartBar deitado' ? ['ArrowDown', 'ArrowUp'] : ['ArrowRight', 'ArrowLeft'];

    act(() => (marks()[5] as SVGElement).focus());
    fireEvent.keyDown(document.activeElement!, { key: '+' });
    expect(focused()).toMatch(/^A, jun/);
    expect(onHover).toHaveBeenLastCalledWith({ category: 'jun', index: 5 });
    fireEvent.keyDown(document.activeElement!, { key: '0' });
    expect(focused()).toMatch(/^A, jun/);
    expect(document.activeElement).toHaveAttribute('tabindex', '0');

    fireEvent.keyDown(document.activeElement!, { key: '+' });
    fireEvent.keyDown(document.activeElement!, { key: back, shiftKey: true });
    fireEvent.keyDown(document.activeElement!, { key: back, shiftKey: true });
    fireEvent.keyDown(document.activeElement!, { key: back, shiftKey: true });
    expect(names()).toEqual(categories.slice(0, 5));
    expect(focused()).toMatch(/^A, mai/);
    fireEvent.keyDown(document.activeElement!, { key: shift, shiftKey: true });
    expect(focused()).toMatch(/^A, mai/);
  });

  it('faixa nova do produto não puxa o foco que já saiu do gráfico', () => {
    const props = { onMarkClick: vi.fn(), zoomable: true };
    const { rerender } = render(<Chart {...props} visibleRange={{ end: 4, start: 3 }} />);

    act(() => (marks()[0] as SVGElement).focus());
    fireEvent.keyDown(document.activeElement!, { key: '+' });
    act(() => (document.activeElement as HTMLElement).blur());
    rerender(<Chart {...props} visibleRange={{ end: 7, start: 5 }} />);
    expect(document.body).toHaveFocus();
  });

  it('a faixa que muda sob o ponteiro solta o realce, avisa a saída uma vez e retoma ao mover', () => {
    const onHover = vi.fn();
    render(<Chart onHover={onHover} zoomable />);
    const target = () =>
      /Line|Area/.test(_) ? [...svg().querySelectorAll('rect[class*="hoverBand"]')][1] : marks()[1];

    fireEvent.mouseEnter(target());
    expect(onHover).toHaveBeenLastCalledWith({ category: 'fev', index: 1 });
    fireEvent.click(button('Aproximar'));
    expect(onHover).toHaveBeenLastCalledWith(null);
    expect(onHover).toHaveBeenCalledTimes(2);
    fireEvent.mouseMove(target());
    expect(onHover).toHaveBeenLastCalledWith({ category: names()[1], index: categories.indexOf(names()[1]) });
    fireEvent.mouseMove(target());
    expect(onHover).toHaveBeenCalledTimes(3);
  });

  it('no toque, a faixa nova solta a marca fixada: o toque seguinte só fixa', () => {
    const onMarkClick = vi.fn();
    render(<Chart onMarkClick={onMarkClick} zoomable />);
    const tap = (mark: Element) => {
      const touch = { button: 0, clientX: 50, clientY: 50, isPrimary: true, pointerId: 1, pointerType: 'touch' };
      fireEvent.pointerDown(mark, touch);
      fireEvent.pointerUp(mark, touch);
      fireEvent.click(mark);
    };

    tap(marks()[1]);
    expect(onMarkClick).not.toHaveBeenCalled();
    fireEvent.click(button('Aproximar'));
    tap(marks()[1]);
    expect(onMarkClick).not.toHaveBeenCalled();
    tap(marks()[1]);
    expect(onMarkClick).toHaveBeenCalledTimes(1);
  });
});

it('dados que saem e voltam não puxam o foco de um campo de fora', () => {
  const chart = (shown: boolean) => (
    <>
      <input aria-label="Busca" />
      <ChartBar
        categories={shown ? categories : []}
        onMarkClick={vi.fn()}
        series={shown ? line : []}
        title="Vendas"
        zoomable
      />
    </>
  );
  const { rerender } = render(chart(true));

  act(() => (marks()[2] as SVGElement).focus());
  rerender(chart(false));
  act(() => screen.getByLabelText('Busca').focus());
  rerender(chart(true));
  expect(screen.getByLabelText('Busca')).toHaveFocus();
});

it('rótulos repetidos ocupam posições próprias com o zoom', () => {
  const repeated = ['jan', 'fev', 'jan', 'fev'];
  const centers = () => [...svg().querySelectorAll('circle')].map((dot) => dot.getAttribute('cx'));
  const series = [{ label: 'A', values: [1, 2, 3, 4] }];

  render(<ChartLine categories={repeated} series={series} title="Vendas" zoomable />);
  expect(new Set(centers()).size).toBe(4);
});
