import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { ChartOverview } from './ChartOverview';
import type { ChartVisibleRange } from './useCategoryZoom';

const categories = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out'];
const series = [
  { label: 'A', values: [1, -2, null, 4, 5, 6, 7, 8, 9, 10] },
  { label: 'B', values: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
];

function Harness({
  initial = { end: 4, start: 2 },
  onBusy,
}: {
  initial?: ChartVisibleRange;
  onBusy?: (busy: boolean) => void;
}) {
  const [range, setRange] = useState(initial);

  return (
    <ChartOverview
      categories={categories}
      end={range.end}
      isHidden={(label) => label === 'B'}
      minimum={2}
      onBusy={onBusy}
      onChange={(next) => setRange(next ?? { end: 9, start: 0 })}
      series={series}
      start={range.start}
    />
  );
}

it('sem o zero, a escala é a do dado', () => {
  const base = {
    categories: categories.slice(0, 2),
    end: 1,
    isHidden: () => false,
    minimum: 1,
    onChange: () => {},
    start: 0,
  };
  const warm = [{ label: 'A', values: [20, 25] }];
  const line = () => document.querySelector('svg path')!.getAttribute('d');
  const { rerender } = render(<ChartOverview {...base} series={warm} />);
  expect(line()).not.toContain('25 37');

  rerender(<ChartOverview {...base} includeZero={false} series={warm} />);
  expect(line()).toBe('M25 37h0.01L75 3');
});

const slider = (name: string) => screen.getByRole('slider', { name });
const values = () => [
  slider('Início da faixa').getAttribute('aria-valuetext'),
  slider('Fim da faixa').getAttribute('aria-valuetext'),
];
const group = () => screen.getByRole('group', { name: 'Visão geral' });
const pointer = (clientX: number) => ({ button: 0, clientX, pointerId: 1, pointerType: 'mouse' });

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100 } as DOMRect);
});
afterEach(() => vi.restoreAllMocks());

describe('ChartOverview', () => {
  it('desenha só as séries visíveis, com o valor ausente interrompendo a linha', () => {
    render(<Harness />);
    const lines = group().querySelectorAll('path');

    expect(lines).toHaveLength(1);
    expect(lines[0].getAttribute('d')!.match(/M/g)).toHaveLength(2);
    expect(lines[0].getAttribute('d')).not.toContain('NaN');
  });

  it('as alças movem pelo teclado, respeitando o mínimo', () => {
    render(<Harness />);

    fireEvent.keyDown(slider('Início da faixa'), { key: 'ArrowRight' });
    fireEvent.keyDown(slider('Início da faixa'), { key: 'ArrowRight' });
    expect(values()).toEqual(['abr', 'mai']);
    fireEvent.keyDown(slider('Fim da faixa'), { key: 'End' });
    fireEvent.keyDown(slider('Início da faixa'), { key: 'Home' });
    expect(values()).toEqual(['jan', 'out']);
    fireEvent.keyDown(slider('Fim da faixa'), { key: 'PageDown' });
    expect(values()).toEqual(['jan', 'set']);
  });

  it('mostra o período ao focar uma alça', () => {
    render(<Harness />);

    fireEvent.focus(slider('Fim da faixa'));
    expect(screen.getByText('3 de 10')).toBeInTheDocument();
    fireEvent.blur(slider('Fim da faixa'));
    expect(screen.queryByText('3 de 10')).not.toBeInTheDocument();
  });

  it('clique fora centraliza a janela e o arraste a desloca', () => {
    const onBusy = vi.fn();
    render(<Harness onBusy={onBusy} />);

    fireEvent.pointerDown(group(), pointer(75));
    expect(values()).toEqual(['jul', 'set']);
    fireEvent.pointerMove(group(), pointer(85));
    expect(values()).toEqual(['ago', 'out']);
    fireEvent.pointerCancel(group(), pointer(85));
    fireEvent.pointerMove(group(), pointer(20));
    expect(values()).toEqual(['ago', 'out']);
    expect(onBusy.mock.calls).toEqual([[true], [false]]);
  });

  it('o arraste de uma alça para no mínimo', () => {
    render(<Harness />);

    fireEvent.pointerDown(slider('Início da faixa'), pointer(20));
    fireEvent.pointerMove(group(), pointer(90));

    expect(values()).toEqual(['abr', 'mai']);
  });

  it('sair no meio do arraste encerra o aviso de ocupado', () => {
    const onBusy = vi.fn();
    const { unmount } = render(<Harness onBusy={onBusy} />);

    fireEvent.pointerDown(screen.getByRole('slider', { name: 'Fim da faixa' }), { button: 0, pointerId: 1 });
    expect(onBusy).toHaveBeenLastCalledWith(true);
    unmount();
    expect(onBusy).toHaveBeenLastCalledWith(false);
  });
});
