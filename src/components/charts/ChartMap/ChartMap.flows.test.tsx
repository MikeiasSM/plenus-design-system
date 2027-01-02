import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ChartMap, type ChartMapProps } from './ChartMap';
import type { ChartMapFlowSeries } from './mapFlows';
import type { ChartMapFeature } from './mapGeometry';
import { FLOW_RAMP } from './useMapFlows';
import flowStyles from './MapFlowLayer.module.css';
import styles from './ChartMap.module.css';

const box = (x: number, y: number, size: number) => [
  [x, y],
  [x, y + size],
  [x + size, y + size],
  [x + size, y],
  [x, y],
];

const geometry = {
  features: [
    { geometry: { coordinates: [box(0, 0, 10)], type: 'Polygon' }, id: 'AA', properties: { name: 'Alfa' } },
    { geometry: { coordinates: [box(10, 0, 10)], type: 'Polygon' }, id: 'BB', properties: { name: 'Beta' } },
  ] satisfies ChartMapFeature[],
};

const point = (id: string, label: string, latitude: number, longitude: number) => ({
  id,
  label,
  latitude,
  longitude,
  value: 10,
});

const markers = [
  { id: 'hubs', label: 'Centros', points: [point('a', 'Alto', 8, 2), point('b', 'Baixo', 2, 10)] },
  { id: 'lojas', label: 'Lojas', points: [point('c', 'Canto', 8, 18), point('d', 'Distante', 2, 18)] },
];

const flows: ChartMapFlowSeries[] = [
  {
    id: 'entregas',
    label: 'Entregas',
    links: [
      { source: 'a', target: 'b', value: 1240 },
      { source: 'b', target: 'a', value: 310 },
      { source: 'a', target: 'c', value: 620 },
    ],
  },
  { id: 'retornos', label: 'Retornos', links: [{ source: 'c', target: 'b', value: 100 }] },
];

function map(props: Partial<ChartMapProps> = {}) {
  return (
    <ChartMap
      colorScale={{ type: 'none' }}
      flows={flows}
      geometry={geometry}
      markers={markers}
      title="Malha"
      {...props}
    />
  );
}

const routes = () => [...document.querySelectorAll<SVGPathElement>(`path.${flowStyles.hit}`)];
const route = (name: string) => routes().find((path) => path.getAttribute('aria-label')!.startsWith(name))!;
const marker = (name: string) =>
  [...document.querySelectorAll(`circle.${styles.marker}`)].find((circle) =>
    circle.getAttribute('aria-label')!.startsWith(name),
  )!;
const dimmedRoutes = () => document.querySelectorAll(`g.${flowStyles.dimmed}`);
const tooltip = () => document.querySelector('[class*="tooltip"]');
const widthOf = (name: string) =>
  Number(route(name).parentElement!.querySelector(`.${flowStyles.line}`)!.getAttribute('stroke-width'));

function hover(element: Element) {
  fireEvent.pointerMove(element, { clientX: 10, clientY: 10 });
  fireEvent.mouseOver(element);
}

describe('ChartMap com rotas', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 640 });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 440 });
  });
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
    vi.restoreAllMocks();
  });

  it('desenha sem data, antes dos marcadores, com o nome de cada rota e a contagem no resumo', () => {
    render(map());

    expect(routes().map((path) => path.getAttribute('aria-label'))).toContain('Alto para Baixo, Entregas, 1.240');
    expect(routes()).toHaveLength(4);
    expect(routes()[0]).toHaveAttribute('role', 'img');
    expect(route('Alto').compareDocumentPosition(marker('Alto'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole('img', { name: 'Malha' })).toHaveAccessibleDescription(/4 rotas\./);
    expect(widthOf('Alto para Baixo')).toBe(9);
    expect(widthOf('Canto')).toBeCloseTo(1.5);
  });

  it('ignora laço, avisa o id inexistente uma vez e não conta nenhum dos dois', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const odd = [
      {
        id: 'x',
        label: 'X',
        links: [
          { source: 'a', target: 'a', value: 1 },
          { source: 'a', target: 'zz', value: 1 },
          { source: 'a', target: 'b', value: null },
          { source: 'a', target: 'b', value: null },
        ],
      },
    ];
    const { rerender } = render(map({ flows: odd }));
    rerender(map({ flows: odd }));

    expect(routes().map((path) => path.getAttribute('aria-label'))).toEqual([
      'Alto para Baixo, X',
      'Alto para Baixo, X',
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/zz/);
  });

  it('desliga pela legenda a série de rotas e a de marcadores sem mudar a escala das demais', () => {
    const onHiddenChange = vi.fn();
    render(map({ onHiddenChange }));
    const narrow = widthOf('Canto');

    fireEvent.click(screen.getByRole('button', { name: 'Entregas' }));
    expect(onHiddenChange).toHaveBeenLastCalledWith(['entregas']);
    expect(routes()).toHaveLength(1);
    expect(widthOf('Canto')).toBe(narrow);

    fireEvent.click(screen.getByRole('button', { name: 'Entregas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lojas' }));
    expect(routes()).toHaveLength(2);
    expect(screen.getByText('Volume (a seta aponta o destino)')).toBeInTheDocument();
  });

  it('realça a rota e as pontas, ou as rotas do marcador, e apaga o restante', () => {
    render(map());

    hover(route('Alto para Canto'));
    expect(dimmedRoutes()).toHaveLength(3);
    expect(marker('Alto')).toHaveClass(styles.linkedMarker);
    expect(marker('Canto')).toHaveClass(styles.linkedMarker);
    expect(marker('Baixo')).toHaveClass(styles.dimmed);

    fireEvent.mouseOut(route('Alto para Canto'));
    hover(marker('Canto'));
    expect(dimmedRoutes()).toHaveLength(2);
    expect(marker('Distante')).toHaveClass(styles.dimmed);

    fireEvent.mouseOut(marker('Canto'));
    hover(marker('Distante'));
    expect(dimmedRoutes()).toHaveLength(0);
    expect(marker('Alto')).not.toHaveClass(styles.dimmed);
  });

  it('mostra no balão o título, a medida, a parte do total e o sentido contrário', () => {
    const { rerender } = render(map({ formatTooltipValue: (value) => `${value} un`, showShare: true }));

    hover(route('Alto para Baixo'));
    expect(tooltip()).toHaveTextContent('Alto → Baixo');
    expect(tooltip()).toHaveTextContent('Entregas');
    expect(tooltip()).toHaveTextContent('1240 un');
    expect(tooltip()).toHaveTextContent('54,6%');
    expect(tooltip()).toHaveTextContent('No sentido contrário310 un');

    rerender(map({ showTooltip: false }));
    hover(route('Alto para Baixo'));
    expect(tooltip()).toBeNull();
  });

  it('Home e End vão à rota de maior e à de menor medida', () => {
    render(map({ onFlowClick: vi.fn() }));

    const first = route('Alto para Canto');
    act(() => first.focus());
    fireEvent.keyDown(first, { key: 'End' });
    expect(route('Canto para Baixo')).toHaveFocus();
    fireEvent.keyDown(route('Canto para Baixo'), { key: 'Home' });
    expect(route('Alto para Baixo')).toHaveFocus();
  });

  it('o foco do ponteiro não mantém o realce', () => {
    const matches = vi.spyOn(Element.prototype, 'matches').mockImplementation((query) => query !== ':focus-visible');
    render(map({ onFlowClick: vi.fn() }));

    act(() => route('Alto para Baixo').focus());
    expect(dimmedRoutes()).toHaveLength(0);
    expect(document.querySelector(`.${flowStyles.focus}`)).toBeNull();
    matches.mockRestore();
  });

  it('com onFlowClick, as rotas viram botões no mesmo grupo de teclado', () => {
    const onFlowHover = vi.fn();
    const onFlowClick = vi.fn();
    render(map({ onFlowClick, onFlowHover }));

    const buttons = within(screen.getByRole('group', { name: 'Malha' })).getAllByRole('button');
    expect(buttons).toHaveLength(4);
    expect(buttons.filter((button) => button.getAttribute('tabindex') === '0')).toHaveLength(1);

    const first = route('Alto para Baixo');
    act(() => first.focus());
    expect(onFlowHover).toHaveBeenLastCalledWith({
      series: 'entregas',
      source: 'a',
      target: 'b',
      value: 1240,
    });
    expect(document.querySelector(`.${flowStyles.focus}`)).toBeInTheDocument();
    expect(tooltip()).toHaveTextContent('Alto → Baixo');

    fireEvent.keyDown(first, { key: 'Escape' });
    expect(tooltip()).toBeNull();

    fireEvent.keyDown(first, { key: 'Enter' });
    fireEvent.click(first);
    expect(onFlowClick).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).not.toBe(first);
    expect(routes()).toContain(document.activeElement);
  });

  it('as rotas não chegam a onMarkClick nem a onHover, e cada aviso fecha no próprio retorno', () => {
    const onFlowHover = vi.fn();
    const onHover = vi.fn();
    const onMarkClick = vi.fn();
    render(map({ onFlowHover, onHover, onMarkClick }));

    expect(route('Alto para Baixo')).toHaveAttribute('role', 'img');
    fireEvent.click(route('Alto para Baixo'));
    fireEvent.mouseOver(route('Alto para Baixo'));
    fireEvent.mouseOut(route('Alto para Baixo'));
    expect(onFlowHover.mock.calls.map(([flow]) => flow?.source)).toEqual(['a', undefined]);
    expect(onHover).not.toHaveBeenCalled();
    expect(onMarkClick).not.toHaveBeenCalled();

    fireEvent.mouseOver(marker('Alto'));
    fireEvent.mouseOut(marker('Alto'));
    expect(onHover.mock.calls.map(([mark]) => mark?.kind)).toEqual(['marker', undefined]);
    expect(onFlowHover).toHaveBeenCalledTimes(2);
  });

  it('no toque, o primeiro fixa o balão e o segundo ativa', () => {
    const onFlowClick = vi.fn();
    render(map({ onFlowClick }));
    const finger = { clientX: 40, clientY: 40, isPrimary: true, pointerType: 'touch' };
    const tap = () => {
      fireEvent.pointerDown(route('Alto para Canto'), finger);
      fireEvent.pointerUp(route('Alto para Canto'), finger);
      fireEvent.click(route('Alto para Canto'));
    };

    tap();
    expect(onFlowClick).not.toHaveBeenCalled();
    expect(tooltip()).toHaveTextContent('Alto → Canto');

    tap();
    expect(onFlowClick).toHaveBeenCalledWith({
      series: 'entregas',
      source: 'a',
      target: 'c',
      value: 620,
    });
  });

  it('lista as rotas visíveis na tabela, por medida, e a busca vale para origem e destino', () => {
    render(map({ showShare: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));

    const table = () => screen.getByRole('table', { name: 'Rotas' });
    const lines = () => within(table()).getAllByRole('row').slice(1);
    expect(lines().map((line) => line.textContent)).toEqual([
      'AltoBaixoEntregas1.24054,6%',
      'AltoCantoEntregas62027,3%',
      'BaixoAltoEntregas31013,7%',
      'CantoBaixoRetornos1004,4%',
    ]);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'canto' } });
    expect(lines()).toHaveLength(2);
  });

  it('pinta pela rampa, pela origem ou pela série, sem repetir as cores dos marcadores', () => {
    const color = () => route('Alto para Baixo').parentElement!.querySelector(`.${flowStyles.line}`)!;
    const { rerender } = render(map());
    expect(color()).toHaveAttribute('stroke', 'var(--pl-chart-series-3)');

    rerender(map({ flowColor: 'source' }));
    expect(color()).toHaveAttribute('stroke', 'var(--pl-chart-series-1)');

    rerender(map({ flowColor: 'value' }));
    expect(color()).toHaveAttribute('stroke', FLOW_RAMP.at(-1));
    expect(screen.getAllByText('100').length).toBeGreaterThan(0);
  });

  it('sem flows, não cria rota, legenda nem menção no resumo', () => {
    render(map({ flows: undefined }));

    expect(routes()).toHaveLength(0);
    expect(screen.queryByText(/Volume/)).toBeNull();
    expect(screen.getByRole('img', { name: 'Malha' })).not.toHaveAccessibleDescription(/rota/);
    hover(marker('Alto'));
    expect(marker('Baixo').getAttribute('class')).toBe(marker('Alto').getAttribute('class'));
  });

  it('a área de acerto chega ao destino, seta incluída', () => {
    render(map());
    const end = (path: Element) => path.getAttribute('d')!.split(' ').at(-1)!;
    const hit = route('Alto para Canto');
    const arrow = hit.parentElement!.querySelector(`.${flowStyles.arrow}`)!;

    expect(arrow.getAttribute('d')).toContain(`M${end(hit)}L`);
    expect(end(hit)).not.toBe(end(hit.parentElement!.querySelector(`.${flowStyles.line}`)!));
  });

  it('a rota sem medida não mostra zero no balão', () => {
    render(map({ flows: [{ id: 'x', label: 'Linhas', links: [{ source: 'a', target: 'b' }] }] }));

    hover(route('Alto para Baixo'));
    expect(tooltip()).toHaveTextContent(/Linhas$/);
  });

  it('a rota focada que sai do desenho solta o realce, e ele não volta com ela', () => {
    const onFlowHover = vi.fn();
    const props = { onFlowClick: vi.fn(), onFlowHover };
    const { rerender } = render(map(props));

    act(() => route('Alto para Baixo').focus());
    expect(dimmedRoutes().length).toBeGreaterThan(0);
    rerender(map({ ...props, flows: [] }));
    expect(onFlowHover).toHaveBeenLastCalledWith(null);
    rerender(map(props));
    expect(dimmedRoutes()).toHaveLength(0);
    expect(tooltip()).toBeNull();
  });

  it('sem clique na rota, o clique é da região embaixo', () => {
    const onMarkClick = vi.fn();
    const { rerender } = render(map({ onMarkClick }));
    const region = document.querySelector('[data-mark^="region:"]')!;
    document.elementsFromPoint = () => [route('Alto para Baixo'), region];

    fireEvent.click(route('Alto para Baixo'));
    expect(onMarkClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'AA', kind: 'region' }));

    const onFlowClick = vi.fn();
    rerender(map({ onFlowClick, onMarkClick }));
    fireEvent.click(route('Alto para Baixo'));
    expect(onFlowClick).toHaveBeenCalledTimes(1);
    expect(onMarkClick).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('em fill, a legenda alta que não deixa lugar ao mapa sai, e fica fora', () => {
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 240 });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, value: 180 });
    const { rerender } = render(map({ height: 'fill' }));
    const legend = () => screen.queryByText(/a seta aponta o destino/);

    expect(legend()).toBeNull();
    rerender(map({ height: 'fill', subtitle: 'Outubro' }));
    expect(legend()).toBeNull();
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, value: 60 });
    rerender(map({ flows: flows.slice(0, 1), height: 'fill' }));
    expect(legend()).not.toBeNull();
    Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
  });

  it('a rota que some sob o ponteiro avisa a saída, e o realce não volta com ela', () => {
    const onFlowHover = vi.fn();
    const { rerender } = render(map({ onFlowHover }));

    hover(route('Alto para Baixo'));
    rerender(map({ flows: [], onFlowHover }));
    expect(onFlowHover).toHaveBeenLastCalledWith(null);
    expect(onFlowHover).toHaveBeenCalledTimes(2);
    rerender(map({ onFlowHover }));
    expect(dimmedRoutes()).toHaveLength(0);
  });

  it('o foco que sai de um marcador não fecha a rota sob o ponteiro', () => {
    const onFlowHover = vi.fn();
    render(map({ onFlowHover, onMarkClick: vi.fn() }));

    act(() => (marker('Alto') as SVGElement).focus());
    hover(route('Alto para Baixo'));
    act(() => (document.activeElement as SVGElement).blur());
    expect(onFlowHover).toHaveBeenCalledTimes(1);
    expect(onFlowHover).not.toHaveBeenCalledWith(null);
  });

  it('no toque, tocar em outra marca troca o realce', () => {
    const onFlowHover = vi.fn();
    const onHover = vi.fn();
    render(map({ onFlowHover, onHover }));
    const finger = { clientX: 40, clientY: 40, isPrimary: true, pointerType: 'touch' };
    const tap = (element: Element) => {
      fireEvent.pointerDown(element, finger);
      fireEvent.pointerUp(element, finger);
    };

    tap(route('Alto para Canto'));
    tap(route('Canto para Baixo'));
    expect(tooltip()).toHaveTextContent('Canto → Baixo');
    expect(onFlowHover.mock.calls.map(([flow]) => flow?.source)).toEqual(['a', undefined, 'c']);
    tap(marker('Alto'));
    expect(tooltip()).toHaveTextContent('Alto');
    expect(onHover).toHaveBeenCalledTimes(1);
  });
});
