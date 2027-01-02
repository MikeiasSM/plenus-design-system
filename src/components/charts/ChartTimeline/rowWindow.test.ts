import { rowWindow, scrollToItem } from './rowWindow';

const items = (heights: readonly number[]) => {
  let y = 0;

  return heights.map((height) => {
    const item = { height, y };
    y += height;
    return item;
  });
};
const even = items(Array.from({ length: 100 }, () => 10));

describe('rowWindow', () => {
  it('acha a janela no começo, no meio e no fim', () => {
    expect(rowWindow(even, { overscan: 2, scrollTop: 0, viewHeight: 30 })).toEqual({ end: 5, start: 0 });
    expect(rowWindow(even, { overscan: 2, scrollTop: 505, viewHeight: 30 })).toEqual({ end: 56, start: 48 });
    expect(rowWindow(even, { overscan: 2, scrollTop: 970, viewHeight: 30 })).toEqual({ end: 100, start: 95 });
  });

  it('aceita lista vazia, overscan zero e altura variável', () => {
    expect(rowWindow([], { overscan: 4, scrollTop: 0, viewHeight: 100 })).toEqual({ end: 0, start: 0 });
    expect(rowWindow(even, { overscan: 0, scrollTop: 10, viewHeight: 20 })).toEqual({ end: 3, start: 1 });
    expect(rowWindow(items([10, 50, 10, 10]), { overscan: 0, scrollTop: 40, viewHeight: 25 })).toEqual({
      end: 3,
      start: 1,
    });
  });
});

describe('scrollToItem', () => {
  it('mexe o mínimo para o item ficar inteiro à vista', () => {
    const view = { scrollTop: 100, viewHeight: 50 };

    expect(scrollToItem({ height: 10, y: 120 }, view)).toBe(100);
    expect(scrollToItem({ height: 10, y: 90 }, view)).toBe(90);
    expect(scrollToItem({ height: 10, y: 160 }, view)).toBe(120);
    expect(scrollToItem({ height: 80, y: 160 }, view)).toBe(160);
  });
});
