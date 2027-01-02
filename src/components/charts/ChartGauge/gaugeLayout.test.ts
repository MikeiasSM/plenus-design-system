import { labelFontOf } from '../core';
import { gaugeBlocks, layoutGauge, type GaugeLayoutInput } from './gaugeLayout';

const half = Math.PI / 2;

function input(overrides: Partial<GaugeLayoutInput> = {}): GaugeLayoutInput {
  return {
    center: { lines: [{ kind: 'text', text: 'chamados no prazo' }], value: '87,4%' },
    compact: false,
    endAngle: half,
    font: labelFontOf(null),
    height: 220,
    minMaxLabels: [
      { angle: -half, text: '0%' },
      { angle: half, text: '100%' },
    ],
    needle: false,
    outerBand: 0,
    outsideLabels: [],
    scaleLabels: 'minMax',
    startAngle: -half,
    thickness: 16,
    tickLabels: [],
    ticks: 'hidden',
    width: 360,
    ...overrides,
  };
}

describe('layoutGauge', () => {
  it('cabe a meia-lua na area e cresce com ela', () => {
    const small = layoutGauge(input());
    const large = layoutGauge(input({ height: 400, width: 720 }));

    expect(small.radius).toBeGreaterThan(100);
    expect(small.radius).toBeLessThan(220);
    expect(large.radius).toBeGreaterThan(small.radius);
  });

  it('cede raio para os rotulos de fora do arco', () => {
    const bare = layoutGauge(input());
    const labeled = layoutGauge(
      input({ outsideLabels: [{ angle: half * 0.9, kind: 'target', text: 'Meta de atendimento 95%' }] }),
    );

    expect(labeled.radius).toBeLessThan(bare.radius);
    expect(labeled.outsideLabels).toHaveLength(1);
  });

  it('deixa de fora o rotulo que colide com um ja posto, e a meta vem primeiro', () => {
    const layout = layoutGauge(
      input({
        outsideLabels: [
          { angle: 0, kind: 'segment', text: 'Atenção' },
          { angle: 0.01, kind: 'target', text: 'Meta 95%' },
        ],
      }),
    );

    expect(layout.outsideLabels.map(({ label }) => label.kind)).toEqual(['target']);
  });

  it('desce o valor do centro na escala tipografica num arco pequeno', () => {
    const roomy = layoutGauge(input({ height: 300, width: 600 }));
    const tight = layoutGauge(input({ compact: true, height: 96, thickness: 8, width: 140 }));

    expect(tight.center.value!.size).toBeLessThan(roomy.center.value!.size);
  });
});

describe('gaugeBlocks', () => {
  const points = (path: string) =>
    [...path.matchAll(/[ML](-?[\d.e-]+),(-?[\d.e-]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
  const blocks = (angles: number[], gap: number) =>
    gaugeBlocks({ angles, cornerRadius: 0, gap, innerRadius: 80, outerRadius: 100 });

  it('deixa vão de largura constante ao longo da espessura', () => {
    const [left, right] = blocks([-half, 0, half], 6);
    const edge = (path: string, side: number) =>
      points(path)
        .map(([x]) => x)
        .filter((x) => Math.sign(x) === side && Math.abs(x) < 10);

    edge(left, -1).forEach((x) => expect(x).toBeCloseTo(-3, 1));
    edge(right, 1).forEach((x) => expect(x).toBeCloseTo(3, 1));
    expect(edge(left, -1).length).toBeGreaterThan(0);
    expect(edge(right, 1).length).toBeGreaterThan(0);
  });

  it('mantém o trecho estreito, sem sumir nem inverter', () => {
    const [, narrow] = blocks([-half, 0, 0.02, half], 12);
    const xs = points(narrow).map(([x]) => x);

    expect(narrow).not.toMatch(/NaN/);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.5);
  });
});
