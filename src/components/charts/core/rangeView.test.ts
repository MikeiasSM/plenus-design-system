import { clampRange, panRange, zoomRange, type RangeLimits } from './rangeView';

const limits: RangeLimits = { domain: { end: 100, start: 0 }, minSpan: 10 };

describe('clampRange', () => {
  it('ordena, respeita o minimo e o dominio', () => {
    expect(clampRange({ end: 20, start: 60 }, limits)).toEqual({ end: 60, start: 20 });
    expect(clampRange({ end: 52, start: 48 }, limits)).toEqual({ end: 55, start: 45 });
    expect(clampRange({ end: 10, start: -30 }, limits)).toEqual({ end: 40, start: 0 });
    expect(clampRange({ end: 130, start: 90 }, limits)).toEqual({ end: 100, start: 60 });
  });

  it('devolve a vista inteira sem o que aproximar ou com valor nao finito', () => {
    expect(clampRange({ end: 100, start: 0 }, limits)).toBeNull();
    expect(clampRange({ end: 50, start: Number.NaN }, limits)).toBeNull();
    expect(clampRange({ end: 50, start: 40 }, { ...limits, minSpan: 200 })).toBeNull();
  });
});

describe('zoomRange e panRange', () => {
  it('mantem a ancora no lugar e para no minimo', () => {
    expect(zoomRange({ end: 100, start: 0 }, 0.5, 20, limits)).toEqual({ end: 60, start: 10 });
    expect(zoomRange({ end: 30, start: 20 }, 0.5, 25, limits)).toEqual({ end: 30, start: 20 });
    expect(zoomRange({ end: 60, start: 10 }, 4, 30, limits)).toBeNull();
  });

  it('desloca sem sair do dominio', () => {
    expect(panRange({ end: 40, start: 20 }, 100, limits)).toEqual({ end: 100, start: 80 });
    expect(panRange({ end: 40, start: 20 }, Number.NaN, limits)).toEqual({ end: 40, start: 20 });
  });
});
