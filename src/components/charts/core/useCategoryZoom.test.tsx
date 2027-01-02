import { act, renderHook } from '@testing-library/react';
import { normalizeVisibleRange, useCategoryZoom, type ChartVisibleRange } from './useCategoryZoom';

const categories = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun'];
const series = [{ label: 'A', values: [1, 2, 3, 4, 5, 6] }];

describe('normalizeVisibleRange', () => {
  it.each([
    [
      { end: 1, start: 4 },
      { end: 4, start: 1 },
    ],
    [
      { end: 3.6, start: 0.7 },
      { end: 4, start: 1 },
    ],
    [
      { end: 40, start: 30 },
      { end: 5, start: 4 },
    ],
    [
      { end: 2, start: 2 },
      { end: 3, start: 2 },
    ],
    [{ end: 99, start: -3 }, null],
    [{ end: Number.NaN, start: 0 }, null],
    [null, null],
  ])('ajusta %j', (range, expected) => {
    expect(normalizeVisibleRange(range, 6, 2)).toEqual(expected);
  });
});

describe('useCategoryZoom', () => {
  it('sem faixa devolve as mesmas referências', () => {
    const { result } = renderHook(() => useCategoryZoom({ categories, series }));

    expect(result.current.categories).toBe(categories);
    expect(result.current.series).toBe(series);
    expect(result.current.rangeKey).toBe('');
  });

  it('recorta, mantém a referência entre renders e devolve o índice completo', () => {
    const onHover = vi.fn();
    const onMarkClick = vi.fn();
    const { rerender, result } = renderHook(() =>
      useCategoryZoom({ categories, defaultVisibleRange: { end: 4, start: 2 }, onHover, onMarkClick, series }),
    );
    const first = result.current;

    expect(first.categories).toEqual(['mar', 'abr', 'mai']);
    expect(first.series[0].values).toEqual([3, 4, 5]);
    rerender();
    expect(result.current.categories).toBe(first.categories);
    expect(result.current.series).toBe(first.series);

    first.onHover!({ category: 'abr', index: 1 });
    first.onHover!(null);
    first.onMarkClick!({ category: 'mar', index: 0, series: 'A', value: 3 });
    expect(onHover.mock.calls).toEqual([[{ category: 'abr', index: 3 }], [null]]);
    expect(onMarkClick).toHaveBeenCalledWith({ category: 'mar', index: 2, series: 'A', value: 3 });
  });

  it('controlado, só pede a faixa; categorias que encolhem não quebram', () => {
    const onVisibleRangeChange = vi.fn();
    const { rerender, result } = renderHook(
      ({ list, range }: { list: string[]; range: ChartVisibleRange | null }) =>
        useCategoryZoom({ categories: list, onVisibleRangeChange, series, visibleRange: range }),
      { initialProps: { list: categories, range: { end: 5, start: 3 } as ChartVisibleRange | null } },
    );

    act(() => result.current.state.setRange({ end: 2, start: 0 }));
    expect(onVisibleRangeChange).toHaveBeenLastCalledWith({ end: 2, start: 0 });
    expect(result.current.categories).toEqual(['abr', 'mai', 'jun']);

    rerender({ list: categories.slice(0, 3), range: { end: 5, start: 3 } });
    expect(result.current.categories).toEqual(['fev', 'mar']);
    rerender({ list: [], range: { end: 5, start: 3 } });
    expect(result.current.categories).toEqual([]);
  });

  it('não controlado, guarda a faixa e avisa uma vez; a vista inteira é null', () => {
    const onVisibleRangeChange = vi.fn();
    const { result } = renderHook(() => useCategoryZoom({ categories, onVisibleRangeChange, series }));

    act(() => result.current.state.setRange({ end: 3, start: 1 }));
    act(() => result.current.state.setRange({ end: 3, start: 1 }));
    expect(onVisibleRangeChange).toHaveBeenCalledTimes(1);
    act(() => result.current.state.setRange({ end: 5, start: 0 }));
    expect(onVisibleRangeChange).toHaveBeenLastCalledWith(null);
    expect(result.current.categories).toBe(categories);
  });
});
