import type { GaugeCenter } from '../ChartGauge/gaugeReading';
import { bulletLayout, bulletRect, type BulletLayoutInput } from './bulletLayout';

const measure = (text: string, size: number) => text.length * size * 0.5;
const head: GaugeCenter = {
  lines: [
    { kind: 'text', text: '92% de R$ 2 mi' },
    { glyph: '▲', intent: 'positive', kind: 'delta', text: '+3' },
  ],
  value: '1,84 mi',
};

function input(props: Partial<BulletLayoutInput> = {}): BulletLayoutInput {
  return {
    compact: false,
    fontSize: 12,
    head,
    height: 260,
    lineHeight: 16,
    measure,
    names: [
      { from: 0, index: 0, text: 'Crítica', to: 0.6 },
      { from: 0.6, index: 1, text: 'Atenção', to: 0.65 },
      { from: 0.65, index: 2, text: 'Atingida', to: 1 },
    ],
    needle: false,
    orientation: 'horizontal',
    rim: 'end',
    scale: [0, 1, 0.5, 0.52].map((at) => ({ at, text: `${at * 100}%` })),
    target: { at: 0.98, text: 'Meta 2 mi' },
    thickness: 18,
    ticks: false,
    valueSize: 24,
    width: 360,
    ...props,
  };
}

function boxes(labels: readonly { anchor: string; text: string; x: number; y: number }[]) {
  return labels.map(({ anchor, text, x, y }) => {
    const width = measure(text, 12);
    const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;

    return { x0: left, x1: left + width, y0: y - 8, y1: y + 8 };
  });
}

function collisions(labels: ReturnType<typeof boxes>) {
  return labels.filter((a, i) =>
    labels.slice(i + 1).some((b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0),
  );
}

describe('bulletLayout', () => {
  it.each(['horizontal', 'vertical'] as const)(
    'na %s, nenhum rótulo se sobrepõe nem sai pela lateral',
    (orientation) => {
      for (const width of [90, 160, 240, 360, 640]) {
        const layout = bulletLayout(input({ orientation, width }));
        const labels = boxes([...layout.scale, ...layout.names, ...(layout.target ? [layout.target] : [])]);

        expect(collisions(labels)).toEqual([]);

        expect(labels.every(({ x0, x1 }) => x0 >= 0 && x1 <= width)).toBe(true);
      }
    },
  );

  it('as pontas vencem a disputa e o rótulo que colide sai', () => {
    const { scale } = bulletLayout(input());

    expect(scale.map(({ text }) => text)).toEqual(['0%', '100%', '50%']);
    expect(scale.map(({ anchor }) => anchor)).toEqual(['start', 'end', 'middle']);
  });

  it('na vertical, o nome desliza dentro da faixa para não cobrir a meta', () => {
    const layout = bulletLayout(
      input({
        names: [{ from: 0, index: 0, text: 'Bom', to: 1 }],
        orientation: 'vertical',
        target: { at: 0.5, text: 'Meta' },
      }),
    );

    expect(layout.names[0].y - layout.target!.y).toBe(16);
  });

  it('a linha de faixas no começo reserva o lado de cima, com os nomes lá', () => {
    const start = bulletLayout(input({ rim: 'start' }));
    const end = bulletLayout(input());

    expect(start.names[0].y).toBeLessThan(start.bar.offset);
    expect(end.names[0].y).toBeGreaterThan(end.bar.offset + 18);
  });

  it('o texto que não cabe na linha do número desce', () => {
    const narrow = bulletLayout(input({ width: 150 }));

    expect(new Set(narrow.head.map(({ y }) => y)).size).toBeGreaterThan(1);
    expect(narrow.height).toBeGreaterThan(bulletLayout(input({ width: 640 })).height);
  });

  it('em coluna estreita, o texto do topo encurta ou sai, e o número fica', () => {
    const lines: GaugeCenter['lines'] = [
      { glyph: '▲', kind: 'warn', short: 'acima', text: 'acima do máximo' },
      { kind: 'text', text: 'chamados no prazo' },
      { glyph: '▲', intent: 'positive', kind: 'delta', label: 'vs. setembro', text: '+3' },
    ];
    const { head: placed } = bulletLayout(
      input({ head: { lines, value: '112%' }, orientation: 'vertical', width: 80 }),
    );

    expect(placed.map(({ line }) => line)).toEqual([
      { kind: 'value', text: '112%' },
      expect.objectContaining({ kind: 'warn', text: 'acima' }),
      expect.objectContaining({ kind: 'delta', label: undefined }),
    ]);
  });

  it('na vertical a barra cresce de baixo para cima, dentro da altura', () => {
    const { bar, height } = bulletLayout(input({ orientation: 'vertical' }));
    const low = bulletRect(bar, 0, 0.5, 0, 18);
    const high = bulletRect(bar, 0.5, 1, 0, 18);

    expect(height).toBe(260);
    expect(high.y).toBeLessThan(low.y);
    expect(low.width).toBe(18);
  });

  it('largura zero não gera medida negativa nem inválida', () => {
    const { bar, height } = bulletLayout(input({ width: 0 }));

    expect(bulletRect(bar, 1, 0, 5, 0)).toMatchObject({ height: 0, width: 0 });
    expect(Number.isFinite(height)).toBe(true);
  });

  it.each(['horizontal', 'vertical'] as const)('na %s, o rótulo da segunda marca que colide sai', (orientation) => {
    const apart = bulletLayout(input({ comparison: { at: 0.2, text: 'Referência' }, orientation, width: 640 }));
    const close = bulletLayout(input({ comparison: { at: 0.98, text: 'Referência' }, orientation, width: 640 }));

    expect(apart.comparison).not.toBeNull();
    expect(close.comparison).toBeNull();
  });

  it('sem meta, a segunda marca ocupa a linha dela sem alargar o desenho das marcas', () => {
    const layout = bulletLayout(input({ comparison: { at: 0.5, text: 'Referência' }, target: null }));

    expect(layout.comparison!.y).toBe(bulletLayout(input()).target!.y);
    expect(layout.bar.markOverflow).toBe(0);
  });

  it('a projeção fica numa linha própria sob o número', () => {
    const { head: placed } = bulletLayout(input({ projection: 'Projeção 2 mi', width: 640 }));

    expect(placed.at(-1)).toMatchObject({ line: { kind: 'projection' }, x: 0 });
    expect(placed.at(-1)!.y).toBeGreaterThan(placed[0].y);
  });
});
