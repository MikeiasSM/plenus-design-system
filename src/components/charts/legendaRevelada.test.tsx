import type { ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { MarkVisibility } from './core';
import { ChartDonut } from './ChartDonut';
import { ChartGauge } from './ChartGauge';
import { ChartPie } from './ChartPie';
import { ChartRadial } from './ChartRadial';
import { ChartSunburst } from './ChartSunburst';

const MEDIDAS = ['clientHeight', 'clientWidth', 'offsetHeight', 'offsetWidth'] as const;
const observadores = new Set<() => void>();
let largura = 640;

const medir = (nome: (typeof MEDIDAS)[number], valor: (elemento: HTMLElement) => number) =>
  Object.defineProperty(HTMLElement.prototype, nome, {
    configurable: true,
    get(this: HTMLElement) {
      return valor(this);
    },
  });

beforeEach(() => {
  largura = 640;
  medir('clientWidth', () => largura);
  medir('clientHeight', () => 260);
  medir('offsetHeight', () => 40);
  medir('offsetWidth', (elemento) => (elemento.className.includes('legendSlotContent') ? 100 : largura));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      avisar: () => void;
      constructor(avisar: () => void) {
        this.avisar = avisar;
      }
      observe() {
        observadores.add(this.avisar);
      }
      disconnect() {
        observadores.delete(this.avisar);
      }
    },
  );
  // A folha não é processada no teste: a direção do corpo vem da classe.
  const original = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((elemento, pseudo) => {
    const estilo = original(elemento, pseudo);
    const corpo = /body(Row|Column)/.exec(elemento.getAttribute('class') ?? '')?.[1];

    if (corpo) {
      Object.defineProperty(estilo, 'flexDirection', { configurable: true, value: corpo.toLowerCase() });
    }

    return estilo;
  });
});

afterEach(() => {
  MEDIDAS.forEach((nome) => Reflect.deleteProperty(HTMLElement.prototype, nome));
  observadores.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function redimensionar(nova: number) {
  for (let volta = 0; volta < 3; volta += 1) {
    act(() => {
      largura = nova;
      [...observadores].forEach((avisar) => avisar());
    });
  }
}

const fatias = [
  { label: 'Receita', value: 3 },
  { label: 'Custo', value: 2 },
];
const faixas = [{ label: 'Baixo', to: 50 }, { label: 'Alto' }];
const legenda = () => document.querySelector('[data-chart-legend]');
const contentor = () => document.querySelector<HTMLElement>('[data-chart-legend-slot]')!;
const comum = { height: 260, legend: 'right', title: 'Gráfico' } as const;

const radiais: [string, number, (showLegend: MarkVisibility) => ReactElement][] = [
  ['ChartPie', 90, (showLegend) => <ChartPie slices={fatias} {...comum} showLegend={showLegend} />],
  ['ChartDonut', 90, (showLegend) => <ChartDonut slices={fatias} {...comum} showLegend={showLegend} />],
  ['ChartRadial', 90, (showLegend) => <ChartRadial tracks={fatias} {...comum} showLegend={showLegend} />],
  ['ChartSunburst', 250, (showLegend) => <ChartSunburst nodes={fatias} {...comum} showLegend={showLegend} />],
];

describe.each(radiais)('%s com a legenda ao lado', (_, estreito, grafico) => {
  it.each(['onHover', 'visible'] as const)(
    'em `%s`, a legenda que não coube volta quando a largura volta',
    (quando) => {
      render(grafico(quando));
      expect(legenda()).toBeInTheDocument();

      redimensionar(estreito);
      expect(legenda()).not.toBeInTheDocument();

      redimensionar(800);
      expect(legenda()).toBeInTheDocument();
    },
  );
});

describe('ChartGauge e a legenda', () => {
  const medidor = { segments: faixas, title: 'Medidor', value: 30 };

  it('solta a legenda quando a parte em foco sai do desenho', () => {
    const props = { ...medidor, onMarkClick: () => {}, showLegend: 'onHover' } as const;
    const { rerender } = render(<ChartGauge {...props} />);

    act(() => screen.getAllByRole('button')[0].focus());
    expect(contentor().style.opacity).toBe('');

    rerender(<ChartGauge {...props} loading />);
    rerender(<ChartGauge {...props} />);
    expect(contentor().style.opacity).toBe('0');
  });

  it('abaixo de 360px, a legenda ao lado só desce com `showLegend` informado', () => {
    largura = 300;
    const corpo = () => legenda()!.closest('[class*="body"]')!.className;
    const { rerender } = render(<ChartGauge {...medidor} legend="right" />);
    expect(corpo()).toContain('bodyRow');

    rerender(<ChartGauge {...medidor} legend="right" showLegend="visible" />);
    expect(corpo()).not.toContain('bodyRow');
  });

  it('com as faixas escondidas, o ponteiro não atenua o valor, e elas não viram botões', () => {
    const { rerender } = render(<ChartGauge {...medidor} segmentStyle="hidden" />);

    fireEvent.mouseOver(document.querySelector('[data-part="0"]')!);
    expect(document.querySelectorAll('[class*="dimmed"]')).toHaveLength(0);

    rerender(<ChartGauge {...medidor} onMarkClick={() => {}} segmentStyle="hidden" />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('o balão do teclado acompanha a parte que anda', () => {
    let x = 100;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(x, 50, 20, 20));
    const props = { ...medidor, onMarkClick: () => {} };
    const { rerender } = render(<ChartGauge {...props} />);
    const balao = () => document.querySelector<HTMLElement>('[class*="tooltip"]')!.getAttribute('style');

    act(() => screen.getAllByRole('button')[0].focus());
    const antes = balao();
    x = 160;
    rerender(<ChartGauge {...props} />);
    expect(balao()).not.toBe(antes);
  });
});
