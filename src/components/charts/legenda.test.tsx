import type { ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChartArea } from './ChartArea';
import { ChartBar } from './ChartBar';
import { ChartCombo } from './ChartCombo';
import { ChartDonut } from './ChartDonut';
import { ChartHeatmap } from './ChartHeatmap';
import { ChartLine } from './ChartLine';
import { ChartMap } from './ChartMap';
import { ChartPie } from './ChartPie';
import { ChartRadial } from './ChartRadial';
import { ChartScatter } from './ChartScatter';
import { ChartSunburst } from './ChartSunburst';
import { ChartTimeline } from './ChartTimeline';
import { ChartTreemap } from './ChartTreemap';
import type { MarkVisibility } from './core';

const categorias = ['jan', 'fev'];
const series = [
  { label: 'Receita', values: [1, 2] },
  { label: 'Custo', values: [2, 1] },
];
const fatias = [
  { label: 'Receita', value: 3 },
  { label: 'Custo', value: 2 },
];
const quadrado = {
  features: [
    {
      geometry: {
        coordinates: [
          [
            [0, 0],
            [0, 10],
            [10, 10],
            [10, 0],
            [0, 0],
          ],
        ],
        type: 'Polygon' as const,
      },
      id: 'AA',
      properties: { name: 'Região' },
      type: 'Feature' as const,
    },
  ],
  type: 'FeatureCollection' as const,
};

interface Legenda {
  showLegend?: MarkVisibility;
}

/** Na escala de cor, a legenda se reconhece pelo nome da medida; nas demais, pela lista. */
const lista = () => document.querySelector('[data-chart-legend]');
const escala = () => screen.queryByText('Pedidos');

const graficos: [string, (props: Legenda) => ReactElement, () => Element | null][] = [
  ['ChartArea', (props) => <ChartArea categories={categorias} series={series} title="Gráfico" {...props} />, lista],
  ['ChartBar', (props) => <ChartBar categories={categorias} series={series} title="Gráfico" {...props} />, lista],
  [
    'ChartCombo',
    (props) => (
      <ChartCombo
        categories={categorias}
        series={series.map((serie) => ({ ...serie, kind: 'bar' as const }))}
        title="Gráfico"
        {...props}
      />
    ),
    lista,
  ],
  ['ChartDonut', (props) => <ChartDonut slices={fatias} title="Gráfico" {...props} />, lista],
  [
    'ChartHeatmap',
    (props) => <ChartHeatmap cells={[{ value: 1, x: 'a', y: 'b' }]} title="Gráfico" valueLabel="Pedidos" {...props} />,
    escala,
  ],
  ['ChartLine', (props) => <ChartLine categories={categorias} series={series} title="Gráfico" {...props} />, lista],
  [
    'ChartMap',
    (props) => (
      <ChartMap data={[{ id: 'AA', value: 1 }]} geometry={quadrado} title="Gráfico" valueLabel="Pedidos" {...props} />
    ),
    escala,
  ],
  ['ChartPie', (props) => <ChartPie slices={fatias} title="Gráfico" {...props} />, lista],
  ['ChartRadial', (props) => <ChartRadial title="Gráfico" tracks={fatias} {...props} />, lista],
  [
    'ChartScatter',
    (props) => (
      <ChartScatter
        series={series.map(({ label }) => ({ label, points: [{ x: 1, y: 2 }] }))}
        title="Gráfico"
        {...props}
      />
    ),
    lista,
  ],
  ['ChartSunburst', (props) => <ChartSunburst nodes={fatias} title="Gráfico" {...props} />, lista],
  [
    'ChartTimeline',
    (props) => (
      <ChartTimeline
        rows={[{ key: 'a', label: 'Linha' }]}
        segments={[{ end: new Date(2026, 0, 2), row: 'a', series: 'Receita', start: new Date(2026, 0, 1) }]}
        series={[{ label: 'Receita' }, { label: 'Custo' }]}
        title="Gráfico"
        {...props}
      />
    ),
    lista,
  ],
  ['ChartTreemap', (props) => <ChartTreemap nodes={fatias} title="Gráfico" {...props} />, lista],
];

const conteiner = () => document.querySelector<HTMLElement>('[data-chart-legend-slot]');

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 640 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 320 });
});
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
});

describe.each(graficos)('%s com showLegend', (_, montar, legenda) => {
  it('por padrao, mostra a legenda sem elemento a mais', () => {
    render(montar({}));

    expect(legenda()).not.toBeNull();
    expect(conteiner()).toBeNull();
  });

  it('hidden nao monta a legenda', () => {
    render(montar({ showLegend: 'hidden' }));

    expect(legenda()).toBeNull();
    expect(conteiner()).toBeNull();
  });

  it('onHover guarda a legenda e a revela com o ponteiro', () => {
    render(montar({ showLegend: 'onHover' }));

    expect(legenda()).not.toBeNull();
    expect(conteiner()).toHaveStyle({ opacity: '0' });

    fireEvent.pointerEnter(document.querySelector('figure')!);

    expect(conteiner()!.style).toHaveLength(0);
  });

  it('onHover revela a legenda com o foco dentro da figura', () => {
    render(montar({ showLegend: 'onHover' }));

    act(() => document.querySelector<HTMLElement>('figure button')!.focus());

    expect(conteiner()!.style).toHaveLength(0);
  });
});

describe('ChartSunburst com a legenda ao lado', () => {
  const nos = [
    { children: [{ label: 'Equipamentos de escritório', value: 3 }], label: 'Eletrônicos' },
    { children: [{ label: 'Utensílios de cozinha', value: 2 }], label: 'Casa' },
  ];

  // A area da forma mede a base que o grafico pede a ela; o corpo, a largura do contêiner.
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get(this: HTMLElement) {
        return Number.parseFloat(this.style.flexBasis) || 640;
      },
    });
  });

  it.each(['left', 'right'] as const)('mantem a legenda e o anel com os rotulos em %s', (legend) => {
    render(<ChartSunburst height={260} legend={legend} nodes={nos} title="Gráfico" />);

    expect(screen.getByRole('button', { name: 'Eletrônicos' })).toBeInTheDocument();
    expect(document.querySelectorAll('svg polyline').length).toBeGreaterThan(0);
  });
});
