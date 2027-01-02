import { flowGeometry, flowLanes, flowRoutes, flowScale, flowStrokeWidth, type FlowShape } from './mapFlows';

const series = [
  {
    id: 's',
    label: 'Série',
    links: [
      { source: 'a', target: 'b', value: 100 },
      { source: 'a', target: 'a', value: 500 },
      { source: 'a', target: 'zz', value: 900 },
      { source: 'b', target: 'a', value: -1 },
      { source: 'a', target: 'b', value: 20 },
      { source: 'b', target: 'a', value: Number.NaN },
      { source: 'b', target: 'a' },
    ],
  },
];

const from = { radius: 5, x: 0, y: 0 };
const to = { radius: 10, x: 100, y: 0 };
const shape: FlowShape = { arrow: 'none', curvature: 0, offset: 0, width: 4 };

const numbers = (path: string) => path.match(/-?[\d.]+/g)!.map(Number);

describe('flowRoutes', () => {
  it('descarta laço e id inexistente, trata valor inválido como sem dado e dá chave própria a cada ligação', () => {
    const { missing, routes } = flowRoutes(series, new Set(['a', 'b']));

    expect(missing).toEqual(['zz']);
    expect(routes.map((route) => route.value)).toEqual([100, null, 20, null, null]);
    expect(new Set(routes.map((route) => route.key)).size).toBe(routes.length);
  });

  it('escala a espessura a partir de zero, com piso, e uniforme sem dado', () => {
    const scale = flowScale(flowRoutes(series, new Set(['a', 'b'])).routes);

    expect(scale).toEqual({ hasValues: true, maximum: 100, minimum: 20 });
    expect(flowStrokeWidth(100, scale, 'value', 1.5, 9)).toBe(9);
    expect(flowStrokeWidth(50, scale, 'value', 1.5, 9)).toBe(4.5);
    expect(flowStrokeWidth(1, scale, 'value', 1.5, 9)).toBe(1.5);
    expect(flowStrokeWidth(null, scale, 'value', 1.5, 9)).toBe(2.5);
    expect(flowStrokeWidth(100, scale, 'uniform', 1.5, 9)).toBe(2.5);
    expect(flowStrokeWidth(0, flowScale([]), 'value', 1.5, 9)).toBe(1.5);
  });
});

describe('flowLanes', () => {
  const route = (source: string, target: string) => ({ source, target, width: 4 });

  it('abre curvas próprias para rotas repetidas no mesmo par e sentido', () => {
    const lanes = flowLanes([route('a', 'b'), route('a', 'b'), route('b', 'a')], 0.25, 9);

    expect(lanes[0].curvature).toBe(0.25);
    expect(lanes[1].curvature).toBeGreaterThan(0.25);
    expect(lanes[2].curvature).toBe(0.25);
  });

  it('em linha reta afasta a ida, a volta e as repetidas', () => {
    const lanes = flowLanes([route('a', 'b'), route('a', 'b'), route('b', 'a')], 0, 9);

    expect(lanes.map((lane) => lane.curvature)).toEqual([0, 0, 0]);
    expect(lanes.map((lane) => lane.offset)).toEqual([5, 16, 5]);
  });
});

describe('flowGeometry', () => {
  it('corta a linha na borda dos dois marcadores', () => {
    const [x0, y0, , , x2, y2] = numbers(flowGeometry(from, to, shape)!.path);

    expect(x0).toBeCloseTo(7, 1);
    expect(x2).toBeCloseTo(88, 1);
    expect([y0, y2]).toEqual([0, 0]);
  });

  it('curva a ida e a volta para lados opostos', () => {
    const curved = { ...shape, curvature: 0.25 };

    expect(flowGeometry(from, to, curved)!.middle[1]).toBeLessThan(0);
    expect(flowGeometry(to, from, curved)!.middle[1]).toBeGreaterThan(0);
  });

  it('em linha reta, o mesmo deslocamento põe a ida e a volta em paralelo', () => {
    const moved = { ...shape, offset: 6 };

    expect(flowGeometry(from, to, moved)!.middle[1]).toBeCloseTo(-6);
    expect(flowGeometry(to, from, moved)!.middle[1]).toBeCloseTo(6);
  });

  it('põe a seta no destino, encurtando a linha, ou no meio', () => {
    const end = flowGeometry(from, to, { ...shape, arrow: 'end' })!;
    const middle = flowGeometry(from, to, { ...shape, arrow: 'middle' })!;

    expect(numbers(end.arrow!)[0]).toBeCloseTo(88, 1);
    expect(numbers(end.path)[4]).toBeLessThan(80);
    expect(numbers(middle.arrow!)[0]).toBeCloseTo(47.5, 1);
    expect(numbers(middle.path)[4]).toBeCloseTo(88, 1);
    expect(flowGeometry(from, to, shape)!.arrow).toBeNull();
  });

  it('não desenha quando os marcadores se sobrepõem', () => {
    expect(flowGeometry(from, { ...to, x: 8 }, shape)).toBeNull();
    expect(flowGeometry(from, { ...to, x: 0 }, shape)).toBeNull();
  });
});
