import { fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import type { NumericRange } from './rangeView';
import { useRangeZoom } from './useRangeZoom';

interface HarnessProps {
  axis?: 'x' | 'y';
  initial?: NumericRange | null;
  minSpan?: number;
  onChange?: (range: NumericRange | null) => void;
  total?: number;
}

/** Dez categorias em 100 px: 10 px cada. */
function Harness({ axis = 'x', initial = null, minSpan = 2, onChange, total = 10 }: HarnessProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState(initial);
  const zoom = useRangeZoom({
    areaRef,
    axis,
    enabled: true,
    integer: true,
    isAxis: () => false,
    limits: { domain: { end: total, start: 0 }, minSpan },
    onChange: (next) => {
      setRange(next);
      onChange?.(next);
    },
    plot: { end: 100, start: 0 },
    range,
  });

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- área de teste do gesto
    <div {...zoom.props} data-testid="area" onKeyDown={zoom.onKeyDown} ref={areaRef} role="group">
      <output>{range ? `${range.start}-${range.end}` : 'tudo'}</output>
      <output data-testid="selected">{zoom.selected ? `${zoom.selected.start}-${zoom.selected.end}` : ''}</output>
      <output data-testid="pixels">{zoom.selection ? `${zoom.selection.start}-${zoom.selection.end}` : ''}</output>
      <button onClick={zoom.zoomIn} type="button">
        aproximar
      </button>
      <button onClick={zoom.zoomOut} type="button">
        afastar
      </button>
    </div>
  );
}

const area = () => screen.getByTestId('area');
const shown = () => area().querySelector('output')!.textContent;
const span = () => {
  const [start, end] = shown()!.split('-').map(Number);
  return shown() === 'tudo' ? 10 : end - start;
};
const at = (x: number, y = 40) => ({
  button: 0,
  buttons: 1,
  clientX: x,
  clientY: y,
  pointerId: 1,
  pointerType: 'mouse',
});
const finger = (id: number, x: number, y: number) => ({
  clientX: x,
  clientY: y,
  isPrimary: id === 1,
  pointerId: id,
  pointerType: 'touch',
});

describe('useRangeZoom em passos inteiros', () => {
  it('cada aperto muda ao menos uma categoria, nos dois sentidos, até o limite', () => {
    render(<Harness />);
    const spans = [10];

    for (let i = 0; i < 12; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'aproximar' }));
      spans.push(span());
    }
    expect(spans.filter((value, i) => value !== spans[i - 1])).toEqual([10, 7, 5, 3, 2]);

    for (let i = 0; i < 12; i += 1) {
      fireEvent.keyDown(area(), { key: '-' });
    }
    expect(shown()).toBe('tudo');
  });

  it('a rolagem acumula fração', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    for (let i = 0; i < 20; i += 1) {
      fireEvent.wheel(area(), { clientX: 50, ctrlKey: true, deltaY: -10 });
    }

    expect(span()).toBeLessThan(8);
    expect(onChange.mock.calls.every(([range]) => Number.isInteger(range.start) && Number.isInteger(range.end))).toBe(
      true,
    );
  });

  it('o arraste de deslocamento acumula a partir do começo', () => {
    render(<Harness initial={{ end: 6, start: 4 }} />);

    fireEvent.pointerDown(area(), { ...at(50), shiftKey: true });
    fireEvent.pointerMove(area(), at(25));
    expect(shown()).toBe('5-7');
    fireEvent.pointerMove(area(), at(0));
    expect(shown()).toBe('5-7');
  });

  it('a seleção cobre as categorias tocadas', () => {
    render(<Harness />);

    fireEvent.pointerDown(area(), at(23));
    fireEvent.pointerMove(area(), at(55));
    expect(screen.getByTestId('selected')).toHaveTextContent('2-6');
    expect(screen.getByTestId('pixels')).toHaveTextContent('20-60');
    fireEvent.pointerUp(area(), at(55));

    expect(shown()).toBe('2-6');
  });

  it('no eixo Y seleciona pelo Y, desloca com Shift e seta vertical e ignora a rolagem lateral', () => {
    render(<Harness axis="y" />);

    fireEvent.pointerDown(area(), at(40, 23));
    fireEvent.pointerMove(area(), at(40, 55));
    fireEvent.pointerUp(area(), at(40, 55));
    expect(shown()).toBe('2-6');

    fireEvent.keyDown(area(), { key: 'ArrowRight', shiftKey: true });
    expect(shown()).toBe('2-6');
    fireEvent.keyDown(area(), { key: 'ArrowDown', shiftKey: true });
    expect(shown()).toBe('3-7');
    fireEvent.keyDown(area(), { key: 'ArrowUp', shiftKey: true });
    expect(shown()).toBe('2-6');
    expect(fireEvent.wheel(area(), { deltaX: 100 })).toBe(true);
    expect(area().style.touchAction).toBe('pan-x pan-y');
  });

  it('no eixo Y um dedo nunca é capturado, e dois aproximam', () => {
    render(<Harness axis="y" initial={{ end: 8, start: 2 }} />);

    fireEvent.pointerDown(area(), finger(1, 40, 20));
    fireEvent.pointerMove(area(), finger(1, 40, 80));
    fireEvent.pointerUp(area(), finger(1, 40, 80));
    expect(shown()).toBe('2-8');

    fireEvent.pointerDown(area(), finger(1, 40, 40));
    fireEvent.pointerDown(area(), finger(2, 40, 60));
    fireEvent.pointerMove(area(), finger(1, 40, 20));
    fireEvent.pointerMove(area(), finger(2, 40, 80));
    expect(span()).toBe(2);
  });

  it('com poucas categorias o zoom fica inerte', () => {
    const onChange = vi.fn();
    render(<Harness minSpan={10} onChange={onChange} />);

    fireEvent.keyDown(area(), { key: '+' });
    fireEvent.click(screen.getByRole('button', { name: 'aproximar' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('abaixo do mínimo, a seleção já mostra a faixa que será entregue', () => {
    render(<Harness minSpan={4} />);

    fireEvent.pointerDown(area(), at(43));
    fireEvent.pointerMove(area(), at(58));
    const shownWhileDragging = screen.getByTestId('selected').textContent;
    fireEvent.pointerUp(area(), at(58));
    expect(span()).toBe(4);
    expect(shown()).toBe(shownWhileDragging);
  });

  it('a fração guardada não vale depois que os dados crescem', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Harness onChange={onChange} />);
    const wheel = () => fireEvent.wheel(area(), { clientX: 50, ctrlKey: true, deltaY: -4 });

    wheel();
    rerender(<Harness onChange={onChange} total={100} />);
    wheel();
    expect(onChange.mock.calls.every(([range]) => range === null || range.end - range.start > 90)).toBe(true);
  });
});
