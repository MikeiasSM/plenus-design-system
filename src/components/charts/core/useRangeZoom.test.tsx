import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { RangeSelection } from './RangeSelection';
import { RangeZoomControls } from './RangeZoomControls';
import { labelFontOf } from './measureText';
import type { NumericRange } from './rangeView';
import { useRangeZoom } from './useRangeZoom';

interface HarnessProps {
  anchor?: number;
  onChange: (range: NumericRange | null) => void;
  onClick?: () => void;
  range?: NumericRange | null;
}

function Harness({ anchor, onChange, onClick, range = null }: HarnessProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const zoom = useRangeZoom({
    anchor: () => anchor,
    areaRef,
    enabled: true,
    isAxis: (_, clientY) => clientY < 20,
    limits: { domain: { end: 100, start: 0 }, minSpan: 10 },
    onChange,
    plot: { end: 100, start: 0 },
    range,
  });

  const keys = { ...zoom.props, onKeyDown: zoom.onKeyDown };

  return (
    <div {...keys} data-testid="area" ref={areaRef}>
      <button onClick={onClick} type="button">
        marca
      </button>
      {zoom.selection && (
        <svg>
          <RangeSelection
            bottom={50}
            font={labelFontOf(null)}
            label="período"
            selection={zoom.selection}
            top={0}
            width={100}
          />
        </svg>
      )}
      <RangeZoomControls
        canReset={zoom.canReset}
        canZoomIn={zoom.canZoomIn}
        canZoomOut={zoom.canZoomOut}
        onReset={zoom.reset}
        onZoomIn={zoom.zoomIn}
        onZoomOut={zoom.zoomOut}
      />
    </div>
  );
}

const mouse = (x: number, extra = {}) => ({
  button: 0,
  buttons: 1,
  clientX: x,
  clientY: 40,
  pointerId: 1,
  pointerType: 'mouse',
  ...extra,
});
const finger = (id: number, x: number, y = 40) => ({
  clientX: x,
  clientY: y,
  isPrimary: id === 1,
  pointerId: id,
  pointerType: 'touch',
});
const area = () => screen.getByTestId('area');

describe('useRangeZoom', () => {
  it('o arrasto seleciona o periodo e engole o clique seguinte', () => {
    const onChange = vi.fn();
    const onClick = vi.fn();
    render(<Harness onChange={onChange} onClick={onClick} />);

    fireEvent.pointerDown(area(), mouse(20));
    fireEvent.pointerMove(area(), mouse(60));
    expect(screen.getByText('período')).toBeInTheDocument();
    fireEvent.pointerUp(area(), mouse(60));
    fireEvent.click(screen.getByRole('button', { name: 'marca' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ end: 60, start: 20 });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('o movimento curto e clique', () => {
    const onChange = vi.fn();
    const onClick = vi.fn();
    render(<Harness onChange={onChange} onClick={onClick} />);

    fireEvent.pointerDown(area(), mouse(20));
    fireEvent.pointerMove(area(), mouse(23));
    fireEvent.pointerUp(area(), mouse(23));
    fireEvent.click(screen.getByRole('button', { name: 'marca' }));

    expect(onChange).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Shift com arrasto desloca', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} range={{ end: 60, start: 20 }} />);

    fireEvent.pointerDown(area(), mouse(50, { shiftKey: true }));
    fireEvent.pointerMove(area(), mouse(25, { shiftKey: true }));

    expect(onChange).toHaveBeenLastCalledWith({ end: 70, start: 30 });
  });

  it('Esc sem foco cancela a selecao', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    fireEvent.pointerDown(area(), mouse(20));
    fireEvent.pointerMove(area(), mouse(60));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.pointerUp(area(), mouse(60));

    expect(screen.queryByText('período')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a rolagem so e interceptada com Ctrl ou, com zoom, de lado, e parte do valor mais novo', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    expect(fireEvent.wheel(area(), { deltaY: 100 })).toBe(true);
    expect(fireEvent.wheel(area(), { deltaX: 100 })).toBe(true);
    expect(fireEvent.wheel(area(), { clientX: 50, ctrlKey: true, deltaY: -100 })).toBe(false);
    expect(fireEvent.wheel(area(), { clientX: 50, ctrlKey: true, deltaY: -100 })).toBe(false);

    const [first, second] = onChange.mock.calls.map(([range]) => range as NumericRange);
    expect(second.end - second.start).toBeLessThan(first.end - first.start);
  });

  it('o teclado e os botoes aproximam, deslocam e voltam', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Harness onChange={onChange} />);

    fireEvent.keyDown(area(), { key: '0' });
    fireEvent.keyDown(area(), { key: '+', ctrlKey: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Afastar' })).toHaveAttribute('aria-disabled', 'true');

    rerender(<Harness onChange={onChange} range={{ end: 60, start: 20 }} />);
    fireEvent.keyDown(area(), { key: 'ArrowRight', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith({ end: 70, start: 30 });
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à vista inteira' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('o duplo clique no eixo volta a vista inteira', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} range={{ end: 60, start: 20 }} />);

    fireEvent.doubleClick(area(), { clientY: 40 });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.doubleClick(area(), { clientY: 10 });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('o teclado aproxima em torno do item em foco', () => {
    const onChange = vi.fn();
    render(<Harness anchor={20} onChange={onChange} />);

    fireEvent.keyDown(area(), { key: '+' });
    const { end, start } = onChange.mock.lastCall![0] as NumericRange;
    expect((20 - start) / (end - start)).toBeCloseTo(0.2);
  });

  it('um dedo de lado desloca, e na vertical deixa a pagina rolar', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} range={{ end: 60, start: 20 }} />);

    fireEvent.pointerDown(area(), finger(1, 50));
    fireEvent.pointerMove(area(), finger(1, 52, 90));
    fireEvent.pointerMove(area(), finger(1, 20, 90));
    fireEvent.pointerUp(area(), finger(1, 20, 90));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(area(), finger(1, 50));
    fireEvent.pointerMove(area(), finger(1, 25));
    expect(onChange).toHaveBeenLastCalledWith({ end: 70, start: 30 });
  });

  it('tira os ouvintes ao desmontar', () => {
    const onChange = vi.fn();
    const { unmount } = render(<Harness onChange={onChange} />);
    const node = area();

    unmount();
    expect(fireEvent.wheel(node, { clientX: 50, ctrlKey: true, deltaY: -100 })).toBe(true);
    expect(node.style.touchAction).toBe('');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('dois dedos aproximam em torno do meio', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    fireEvent.pointerDown(area(), finger(1, 40));
    fireEvent.pointerDown(area(), finger(2, 60));
    fireEvent.pointerMove(area(), finger(1, 30));
    fireEvent.pointerMove(area(), finger(2, 70));

    const range = onChange.mock.lastCall![0] as NumericRange;
    expect(range.start).toBeCloseTo(25);
    expect(range.end).toBeCloseTo(75);
  });
});
