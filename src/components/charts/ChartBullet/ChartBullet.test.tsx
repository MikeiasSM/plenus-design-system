import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { formatNumber } from '../../../utils/formatters';
import type { ChartGaugeSegment } from '../ChartGauge';
import { ChartBullet, type ChartBulletProps } from './ChartBullet';
import styles from './ChartBullet.module.css';

const percent = (value: number) => `${formatNumber(value)}%`;

const segments: ChartGaugeSegment[] = [
  { to: 80, intent: 'negative', label: 'Crítico' },
  { to: 90, intent: 'warning', label: 'Atenção' },
  { intent: 'positive', label: 'Bom' },
];

function sla(props: Partial<ChartBulletProps> = {}) {
  return (
    <ChartBullet
      formatValue={percent}
      max={100}
      segments={segments}
      target={{ value: 95 }}
      title="SLA"
      value={87}
      {...props}
    />
  );
}

const query = (selector: string) => document.querySelector(selector);
const all = (selector: string) => [...document.querySelectorAll(selector)];
const tooltip = () => query('[class*="tooltip"]');
const hit = (key: number | string) => query(`.${styles.hits} [data-part="${key}"]`)!;
const over = (node: Element) => {
  fireEvent.pointerMove(node, { clientX: 10, clientY: 10 });
  fireEvent.mouseEnter(node);
};
const barRect = () => query(`.${styles.bar}`);

describe('ChartBullet', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 480 });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 260 });
  });
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  it('é um medidor com a frase do valor, da faixa e da meta, sem parada de Tab', () => {
    render(sla({ delta: { label: 'vs. setembro', value: 3 } }));
    const meter = screen.getByRole('meter', { name: 'SLA' });

    expect(meter).toHaveAttribute('aria-valuenow', '87');
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '100');
    expect(meter).toHaveAttribute('aria-valuetext', '87%, faixa Atenção, meta 95%, variação +3 vs. setembro');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('classifica pelo valor real, mesmo com a faixa fora da escala', () => {
    render(
      <ChartBullet
        max={200}
        segmentUnit="percentOfTarget"
        segments={[{ to: 0.7, label: 'Crítica' }, { to: 1, label: 'Atenção' }, { label: 'Atingida' }]}
        target={{ value: 200 }}
        title="Vendas"
        value={254}
        valueDisplay="percentOfTarget"
      />,
    );
    const meter = screen.getByRole('meter');

    expect(meter.getAttribute('aria-valuetext')).toContain('127% da meta');
    expect(meter.getAttribute('aria-valuetext')).toContain('acima do máximo de 100%, faixa Atingida');
    expect(meter).toHaveAttribute('aria-valuenow', '200');
    expect(screen.getByText('acima do máximo')).toBeInTheDocument();

    over(hit('value'));
    expect(tooltip()).toHaveTextContent('Acima do máximo de 100%');
  });

  it('com min acima de zero usa o ponteiro, e a prop informada vence', () => {
    const { rerender } = render(sla({ min: 50 }));

    expect(query(`.${styles.needle}`)).not.toBeNull();
    expect(barRect()).toBeNull();

    rerender(sla({ indicator: 'fill', min: 50 }));
    expect(query(`.${styles.needle}`)).toBeNull();
    expect(barRect()).not.toBeNull();

    rerender(sla({ indicator: 'fillAndNeedle' }));
    expect(query(`.${styles.needle}`)).not.toBeNull();
    expect(barRect()).not.toBeNull();
  });

  it.each(['horizontal', 'vertical'] as const)(
    'na %s, a linha de faixas muda de lado com rimPosition',
    (orientation) => {
      const axis = orientation === 'horizontal' ? 'y' : 'x';
      const position = (node: Element) => Number(node.getAttribute(axis));
      const { rerender } = render(sla({ orientation }));
      const side = () => position(query(`[clip-path*="-rim"]`)!) - position(query(`.${styles.track}`)!);

      expect(side()).toBe(21);
      rerender(sla({ orientation, rimPosition: 'start' }));
      expect(side()).toBe(-8);
    },
  );

  it('em track a barra fica por dentro das faixas, e em hidden não há faixa desenhada', () => {
    const { rerender } = render(sla({ segmentStyle: 'track' }));

    expect(all(`.${styles.band}`)).toHaveLength(3);
    expect(query(`[clip-path*="-rim"]`)).toBeNull();
    expect(barRect()).toHaveAttribute('height', '8');

    rerender(sla({ segmentStyle: 'hidden' }));
    expect(all(`.${styles.band}, [clip-path*="-rim"]`)).toHaveLength(0);
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toContain('faixa Atenção');
  });

  it('pinta a barra pela faixa com intent segment, e color vence', () => {
    const { rerender } = render(sla());

    expect(barRect()).toHaveAttribute('fill', 'var(--pl-chart-series-1)');
    rerender(sla({ intent: 'segment' }));
    expect(barRect()).toHaveAttribute('fill', 'var(--pl-chart-warning)');
    rerender(sla({ color: '#123456', intent: 'segment' }));
    expect(barRect()).toHaveAttribute('fill', '#123456');
  });

  it('a legenda só aparece quando pedida, e informar o lado basta', () => {
    const { rerender } = render(sla());

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    rerender(sla({ showLegend: 'visible' }));
    expect(screen.getByRole('list')).toHaveTextContent('Crítico');
    expect(screen.getByRole('list')).toHaveTextContent('até 80%');
    expect(screen.getByRole('list')).toHaveTextContent('80% a 90%');
    expect(screen.getByRole('list')).toHaveTextContent('a partir de 90%');
    rerender(sla({ legend: 'none', showLegend: 'visible' }));
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    rerender(sla({ legend: 'bottom', showLegend: 'hidden' }));
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    rerender(sla({ showLegend: 'onHover' }));
    expect(screen.getByRole('list').closest('[data-chart-legend-slot]')).toHaveStyle({ opacity: '0' });
  });

  it.each(['top', 'bottom', 'left', 'right'] as const)('a legenda escondida no lado %s não guarda lugar', (legend) => {
    render(sla({ legend, showLegend: 'onHover' }));
    const slot = screen.getByRole('list').closest<HTMLElement>('[data-chart-legend-slot]')!;

    expect(slot.style[legend === 'left' || legend === 'right' ? 'width' : 'height']).toBe('0px');
  });

  it.each(['top', 'bottom', 'left', 'right'] as const)('põe a legenda no lado %s', (legend) => {
    render(sla({ legend }));
    const list = screen.getByRole('list');
    const plot = screen.getByRole('meter').closest(`[class*="plot"]`)!;
    const before = Boolean(list.compareDocumentPosition(plot) & Node.DOCUMENT_POSITION_FOLLOWING);

    expect(before).toBe(legend === 'top' || legend === 'left');
  });

  it('desce a legenda lateral quando a figura é estreita', () => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 300 });
    render(sla({ legend: 'left' }));

    expect(screen.getByRole('list').parentElement!.className).toContain('bodyColumn');
  });

  it('a entrada da legenda realça a faixa, abre o balão dela e avisa', () => {
    const onHover = vi.fn();
    render(sla({ legend: 'bottom', onHover }));
    const entry = within(screen.getByRole('list')).getByText('Bom').closest('li')!;

    fireEvent.pointerEnter(entry, { clientX: 5, clientY: 5 });
    expect(onHover).toHaveBeenLastCalledWith({
      current: false,
      from: 90,
      index: 2,
      kind: 'segment',
      label: 'Bom',
      to: 100,
    });
    expect(tooltip()).toHaveTextContent('Falta para entrar');
    expect(entry).toHaveAttribute('data-active');

    fireEvent.pointerLeave(screen.getByRole('list'));
    expect(onHover).toHaveBeenLastCalledWith(null);
  });

  it('cada parte responde sozinha, com balão próprio', () => {
    const onHover = vi.fn();
    render(sla({ onHover }));

    over(hit(0));
    expect(tooltip()).toHaveTextContent('Crítico');
    expect(tooltip()).toHaveTextContent('Passou do fim7%');
    expect(all(`.${styles.hot}`).length).toBeGreaterThan(0);
    expect(all(`.${styles.hot}[data-part="value"]`)).toHaveLength(0);
    fireEvent.mouseLeave(hit(0));
    expect(onHover).toHaveBeenLastCalledWith(null);

    over(hit('target'));
    expect(tooltip()).toHaveTextContent('Meta: 95%');
    expect(tooltip()).toHaveTextContent('O valor ainda não chegou aqui');
    expect(tooltip()).toHaveTextContent('Falta8%');
    expect(onHover).toHaveBeenLastCalledWith({ kind: 'target', label: undefined, value: 95 });
    fireEvent.mouseLeave(hit('target'));

    over(hit('value'));
    expect(tooltip()).toHaveTextContent('Faixa Atenção · 80% a 90%');
    expect(onHover).toHaveBeenLastCalledWith({ kind: 'value', value: 87 });
    expect(all(`.${styles.hot}`).length).toBeGreaterThan(0);
    expect(all(`.${styles.dimmed}`).length).toBeGreaterThan(0);
  });

  it('a meta fica por cima do valor, e o valor por cima das faixas', () => {
    render(sla());

    expect(all(`.${styles.hits} > [data-part]`).map((node) => node.getAttribute('data-part'))).toEqual([
      '0',
      '1',
      '2',
      'value',
      'target',
    ]);
  });

  it('com onMarkClick é um grupo de botões com uma parada de Tab, percorrido pelas setas', () => {
    const onMarkClick = vi.fn();
    render(sla({ onMarkClick }));
    const group = screen.getByRole('group', { name: 'SLA: 87%, faixa Atenção, meta 95%' });
    const value = within(group).getByRole('button', { name: /^Valor:/ });
    const target = within(group).getByRole('button', { name: 'Meta: 95%, o valor ainda não chegou aqui' });
    const first = within(group).getByRole('button', { name: 'Faixa Crítico, 0% a 80%' });

    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(
      within(group)
        .getAllByRole('button')
        .filter((node) => node.getAttribute('tabindex') === '0'),
    ).toEqual([value]);

    fireEvent.focus(value);
    expect(tooltip()).toHaveTextContent('Valor87%');
    fireEvent.keyDown(value, { key: 'ArrowRight' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(within(group).getByRole('button', { name: /^Faixa Atenção.*está aqui$/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'End' });
    expect(target).toHaveFocus();
    fireEvent.keyDown(target, { key: 'Enter' });
    expect(onMarkClick).toHaveBeenLastCalledWith({ kind: 'target', label: undefined, value: 95 });
    fireEvent.keyDown(target, { key: 'Home' });
    expect(value).toHaveFocus();
    fireEvent.keyDown(value, { key: ' ' });
    expect(onMarkClick).toHaveBeenLastCalledWith({ kind: 'value', value: 87 });

    expect(tooltip()).not.toBeNull();
    fireEvent.keyDown(value, { key: 'Escape' });
    expect(tooltip()).toBeNull();

    fireEvent.click(first);
    expect(onMarkClick).toHaveBeenLastCalledWith(expect.objectContaining({ index: 0, kind: 'segment' }));
    fireEvent.click(screen.getByText('87%'));
    expect(onMarkClick).toHaveBeenLastCalledWith({ kind: 'value', value: 87 });
  });

  it('na vertical, seta para cima avança e para baixo volta', () => {
    render(sla({ onMarkClick: vi.fn(), orientation: 'vertical' }));
    const value = screen.getByRole('button', { name: /^Valor:/ });
    const first = screen.getByRole('button', { name: /^Faixa Crítico/ });
    const second = screen.getByRole('button', { name: /^Faixa Atenção/ });
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

    act(() => value.focus());
    press('ArrowUp');
    expect(first).toHaveFocus();
    press('ArrowRight');
    expect(second).toHaveFocus();
    press('ArrowDown');
    expect(first).toHaveFocus();
    press('ArrowLeft');
    expect(value).toHaveFocus();
  });

  it('avisa uma vez por mudança, sem null entre partes encostadas', () => {
    const onHover = vi.fn();
    render(sla({ onHover }));
    const names = () => onHover.mock.calls.map(([part]) => part && (part.kind === 'segment' ? part.index : part.kind));

    fireEvent.mouseOver(hit(0));
    fireEvent.mouseOut(hit(0), { relatedTarget: hit('value') });
    fireEvent.mouseOut(hit('value'), { relatedTarget: screen.getByText('87%') });
    fireEvent.mouseOut(screen.getByText('87%'), { relatedTarget: document.body });

    expect(names()).toEqual([0, 'value', null]);
  });

  it('solta a parte ao passar para outro medidor', () => {
    const onHover = vi.fn();
    render(
      <>
        {sla({ onHover })}
        {sla({ title: 'Outro' })}
      </>,
    );
    const [first, second] = all(`.${styles.hits} [data-part="0"]`);

    fireEvent.mouseOver(first);
    fireEvent.mouseOut(first, { relatedTarget: second });

    expect(onHover).toHaveBeenLastCalledWith(null);
  });

  it('no teclado, a seta avisa só a parte nova, e a saída avisa null', () => {
    const onHover = vi.fn();
    render(sla({ onHover, onMarkClick: vi.fn() }));

    act(() => screen.getByRole('button', { name: /^Valor:/ }).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(onHover.mock.calls.map(([part]) => part?.kind)).toEqual(['value', 'segment']);
    act(() => (document.activeElement as SVGElement).blur());
    expect(onHover).toHaveBeenLastCalledWith(null);
    expect(tooltip()).toBeNull();
  });

  it('o ponteiro que salta do desenho para a legenda mantém o realce da entrada', () => {
    const onHover = vi.fn();
    render(sla({ legend: 'bottom', onHover }));
    const entry = within(screen.getByRole('list')).getByText('Bom').closest('li')!;

    fireEvent.mouseOver(hit(0));
    fireEvent.pointerEnter(entry, { clientX: 5, clientY: 5 });
    fireEvent.mouseOut(hit(0), { relatedTarget: entry });

    expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ index: 2 }));
    expect(entry).toHaveAttribute('data-active');
  });

  it.each<[string, number | string, Partial<ChartBulletProps>]>([
    ['o valor some', 'value', { value: null }],
    ['começa a carregar', 1, { loading: true }],
    ['a faixa deixa de existir', 2, { segments: segments.slice(0, 2) }],
    ['a meta sai', 'target', { target: undefined }],
  ])('solta a parte realçada quando %s', (_, key, props) => {
    const onHover = vi.fn();
    const { rerender } = render(sla({ onHover }));

    fireEvent.mouseOver(hit(key));
    rerender(sla({ onHover, ...props }));
    expect(onHover).toHaveBeenCalledTimes(2);
    expect(onHover).toHaveBeenLastCalledWith(null);

    rerender(sla({ onHover }));
    expect(all(`.${styles.hot}, .${styles.dimmed}`)).toHaveLength(0);
  });

  it('o toque numa faixa realça de novo depois de recarregar com ela fixada', () => {
    const onHover = vi.fn();
    const touch = { clientX: 40, clientY: 40, isPrimary: true, pointerType: 'touch' };
    const tap = () => {
      fireEvent.pointerDown(hit(1), touch);
      fireEvent.pointerUp(hit(1), touch);
    };
    const { rerender } = render(sla({ onHover }));

    tap();
    rerender(sla({ loading: true, onHover }));
    rerender(sla({ onHover }));
    expect(onHover).toHaveBeenLastCalledWith(null);

    tap();
    expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ index: 1, kind: 'segment' }));
  });

  it.each<[string, () => Element, () => Element, Partial<ChartBulletProps>, Partial<ChartBulletProps>]>([
    [
      'o número, com uma linha a mais na volta',
      () => query(`.${styles.headHit}`)!,
      () => query(`.${styles.headHit}`)!,
      {},
      { value: 127 },
    ],
    [
      'o texto ao lado, que ocupa o lugar do de carregamento',
      () => screen.getByText('no mês'),
      () => screen.getByText('no mês'),
      { showValue: true, valueLabel: 'no mês' },
      {},
    ],
    [
      'a barra, e depois o ponteiro',
      () => hit('value').querySelector('rect')!,
      () => hit('value').querySelector('rect:last-of-type')!,
      { indicator: 'fillAndNeedle' },
      {},
    ],
  ])('o toque realça em qualquer elemento da parte depois de recarregar: %s', (_, first, second, props, after) => {
    const onHover = vi.fn();
    const touch = { clientX: 40, clientY: 40, isPrimary: true, pointerType: 'touch' };
    const { rerender } = render(sla({ ...props, onHover }));

    fireEvent.pointerDown(first(), touch);
    fireEvent.pointerUp(first(), touch);
    rerender(sla({ ...props, loading: true, onHover }));
    rerender(sla({ ...props, ...after, onHover }));
    fireEvent.pointerDown(second(), touch);
    fireEvent.pointerUp(second(), touch);

    expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'value' }));
    expect(all(`.${styles.hot}`).length).toBeGreaterThan(0);
  });

  it.each(['Atenção', 'Meta 95%'])('o toque em "%s" realça de novo depois de o valor sumir e voltar', (name) => {
    const onHover = vi.fn();
    const touch = { clientX: 40, clientY: 40, isPrimary: true, pointerType: 'touch' };
    const props = { onHover, showSegmentLabels: 'visible' as const };
    const tap = () => {
      fireEvent.pointerDown(screen.getByText(name), touch);
      fireEvent.pointerUp(screen.getByText(name), touch);
    };
    const { rerender } = render(sla(props));

    tap();
    rerender(sla({ ...props, value: null }));
    rerender(sla(props));
    expect(onHover).toHaveBeenLastCalledWith(null);

    tap();
    expect(onHover).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: expect.stringMatching(/segment|target/) }),
    );
  });

  it('a carga que termina sem valor mantém a altura, com ponteiro', () => {
    const height = () => query(`.${styles.canvas}`)!.getAttribute('height');
    const { rerender } = render(sla({ indicator: 'needle', loading: true, value: null }));
    const loading = height();

    rerender(sla({ indicator: 'needle', value: null }));
    expect(height()).toBe(loading);
  });

  it('o texto de carregamento que não cabe na largura fica de fora', () => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 24 });
    render(sla({ loading: true, size: 'compact' }));

    expect(query(`.${styles.canvas}`)).not.toBeNull();
    expect(screen.queryByText('Carregando…')).not.toBeInTheDocument();
  });

  it.each<[string, Partial<ChartBulletProps>]>([
    ['padrão', {}],
    ['sem valor ainda', { value: null }],
    ['sem meta', { target: undefined }],
    ['sem o número', { showValue: false }],
    ['ponteiro e marcas', { indicator: 'needle', ticks: 'major' }],
    ['faixas acima, com nomes', { rimPosition: 'start', showSegmentLabels: 'visible' }],
    ['faixas abaixo, com nomes', { showSegmentLabels: 'visible' }],
    ['variação', { delta: { label: 'vs. setembro', value: 3 }, valueLabel: 'no mês' }],
    ['compacto', { size: 'compact' }],
    ['vertical', { indicator: 'fillAndNeedle', orientation: 'vertical', showSegmentLabels: 'visible' }],
  ])('carregando ocupa o mesmo espaço e deixa o trilho no mesmo lugar: %s', (_, props) => {
    const place = () => {
      const svg = query(`.${styles.canvas}`)!;
      const track = query(`.${styles.track}`)!;

      return [svg, track].map((node) => ['x', 'y', 'width', 'height'].map((name) => node.getAttribute(name)));
    };
    const { rerender } = render(sla({ ...props, loading: true }));
    const loading = place();

    rerender(sla({ ...props, value: 87 }));
    expect(loading).toEqual(place());
  });

  it('a parte leva a posição em segments quando uma faixa não é desenhada', () => {
    const onHover = vi.fn();
    render(
      sla({
        legend: 'bottom',
        min: 20,
        onHover,
        segments: [
          { to: 10, label: 'Fora' },
          { to: 50, label: 'Igual' },
          { to: 50, label: 'Vazia' },
          { label: 'Igual' },
        ],
      }),
    );
    const entries = within(screen.getByRole('list')).getAllByRole('listitem');

    expect(entries).toHaveLength(2);
    fireEvent.pointerEnter(entries[1], { clientX: 5, clientY: 5 });
    expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ current: true, from: 50, index: 3, to: 100 }));
    expect(entries[0]).not.toHaveAttribute('data-active');
  });

  it('abaixo do mínimo, a faixa diz quanto falta para entrar nela', () => {
    render(sla({ min: 20, segments: [{ to: 10, label: 'Fora' }, { label: 'Dentro' }], value: 5 }));

    over(hit(1));
    expect(tooltip()).toHaveTextContent('Falta para entrar15%');
  });

  it('a legenda só diz "a partir de" na faixa que segue sem limite', () => {
    const { rerender } = render(
      sla({
        legend: 'bottom',
        segments: [
          { to: 50, label: 'A' },
          { to: 80, label: 'B' },
        ],
      }),
    );
    const entries = () =>
      within(screen.getByRole('list'))
        .getAllByRole('listitem')
        .map((item) => item.textContent);

    expect(entries()).toEqual(['Aaté 50%', 'B50% a 80%']);
    rerender(
      sla({ legend: 'bottom', segments: [{ to: 50, label: 'A' }, { to: 100, label: 'B' }, { label: 'Passou' }] }),
    );
    expect(entries()).toEqual(['Aaté 50%', 'B50% a 100%']);
    rerender(sla({ legend: 'bottom', segments: [{ label: 'Toda' }] }));
    expect(entries()).toEqual(['Toda0% a 100%']);
  });

  it('no toque, o primeiro fixa e o segundo ativa', () => {
    const onMarkClick = vi.fn();
    render(sla({ onMarkClick }));
    const finger = { clientX: 20, clientY: 20, isPrimary: true, pointerType: 'touch' };
    const tap = () => {
      fireEvent.pointerDown(hit('target'), finger);
      fireEvent.pointerUp(hit('target'), finger);
      fireEvent.click(hit('target'));
    };

    tap();
    expect(onMarkClick).not.toHaveBeenCalled();
    tap();
    expect(onMarkClick).toHaveBeenCalledTimes(1);
  });

  it('compacto dispensa escala, nomes, rótulo da meta e variação', () => {
    render(sla({ delta: { value: 3 }, showSegmentLabels: 'visible', size: 'compact', thickness: 30 }));

    expect(all('svg text').map((node) => node.textContent)).toEqual(['87%']);
    expect(query(`.${styles.track}`)).toHaveAttribute('height', '12');
  });

  it('mostra os nomes das faixas, o rótulo do valor, as marcas e esconde o número', () => {
    const { rerender } = render(sla({ showSegmentLabels: 'onHover', ticks: 'majorAndMinor', valueLabel: 'no prazo' }));

    expect(screen.getByText('no prazo')).toBeInTheDocument();
    expect(screen.getByText('Bom')).toHaveClass(styles.segmentLabelOnHover);
    expect(all(`.${styles.tickMajor}`)).toHaveLength(6);

    rerender(sla({ showValue: false }));
    expect(screen.queryByText('87%')).not.toBeInTheDocument();
  });

  it('sem o balão, o desenho leva o título nativo', () => {
    render(sla({ showTooltip: false }));

    over(hit('target'));
    expect(tooltip()).toBeNull();
    expect(query(`.${styles.hits} title`)).not.toBeNull();
  });

  it('carregando é imagem ocupada, sem faixas, meta nem botões', () => {
    render(sla({ loading: true, onMarkClick: vi.fn() }));

    expect(screen.getByRole('img', { name: 'SLA: carregando' })).toHaveAttribute('aria-busy', 'true');
    expect(all(`[clip-path*="-rim"], .${styles.targetLine}, .${styles.hits}`)).toHaveLength(0);
    expect(screen.getByText('Carregando…')).toBeInTheDocument();
  });

  it('sem dado é imagem que diz a ausência, com a escala legível', () => {
    render(sla({ value: null }));

    expect(screen.getByRole('img', { name: 'SLA: sem dados no período' })).toBeInTheDocument();
    expect(all(`[clip-path*="-rim"]`)).toHaveLength(3);
    expect(barRect()).toBeNull();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('número não finito vira ausência, sem geometria inválida', () => {
    render(
      sla({
        delta: { value: Number.NaN },
        max: Number.NaN,
        segments: [{ to: Number.NaN, label: 'Quebrada' }, { label: 'Toda' }],
        target: { value: Number.POSITIVE_INFINITY },
        value: Number.NaN,
      }),
    );

    expect(screen.getByRole('img', { name: /sem dados/ })).toBeInTheDocument();
    expect(all(`[clip-path*="-rim"]`)).toHaveLength(1);
    expect(query(`.${styles.targetLine}`)).toBeNull();
    expect(document.querySelector('svg')!.outerHTML).not.toMatch(/NaN|Infinity/);
  });

  it('parte do zero quando a escala o cruza, e marca a origem', () => {
    render(<ChartBullet max={100} min={-100} indicator="fill" title="NPS" value={-50} />);
    const bar = barRect()!;

    expect(query(`.${styles.origin}`)).not.toBeNull();
    expect(Number(bar.getAttribute('x'))).toBe(120);
    expect(Number(bar.getAttribute('width'))).toBe(120);
  });

  it('a altura informada reserva espaço na horizontal', () => {
    render(sla({ height: 200 }));

    expect(screen.getByRole('meter')).toHaveAttribute('height', '200');
  });

  const marks: Partial<ChartBulletProps> = {
    comparison: { label: 'Ano anterior', value: 70 },
    projection: { value: 98 },
  };

  it('sem as propriedades novas, o padrão delas não muda o desenho', () => {
    const { container, rerender } = render(sla());
    const before = container.innerHTML;

    rerender(sla({ segmentGap: 0, segmentPalette: 'series' }));
    expect(container.innerHTML).toBe(before);
    expect(all(`.${styles.comparison}, .${styles.projection}, pattern, [clip-path*="-blocks"]`)).toHaveLength(0);
  });

  it.each(['horizontal', 'vertical'] as const)('na %s, segmentGap corta trilho, faixas e barra', (orientation) => {
    const size = orientation === 'horizontal' ? 'width' : 'height';
    render(sla({ orientation, segmentGap: 4 }));
    const blocks = all('clipPath[id$="-blocks"] rect').map((node) => Number(node.getAttribute(size)));

    expect(blocks).toHaveLength(3);
    expect(all(`.${styles.track} rect`)).toHaveLength(3);
    expect(all(`.${styles.separator}`)).toHaveLength(0);
    expect(barRect()!.closest('[clip-path*="-blocks"]')).not.toBeNull();
  });

  it('a faixa estreita não some com um vão maior que ela', () => {
    render(sla({ segmentGap: 40, segments: [{ to: 50 }, { to: 51 }, { label: 'Resto' }] }));
    const blocks = all('clipPath[id$="-blocks"] rect').map((node) => Number(node.getAttribute('width')));

    expect(blocks.every((width) => width > 0)).toBe(true);
  });

  it('em tons, as faixas vão do mais forte ao mais fraco e a barra fica na cor do texto', () => {
    const plain = [{ to: 50 }, { to: 80 }, {}];
    const { rerender } = render(sla({ segmentPalette: 'tones', segments: plain }));
    const fills = () => all('[clip-path*="-rim"]').map((node) => node.getAttribute('fill'));

    expect(fills()).toEqual(
      [80, 51, 22].map((share) => `color-mix(in srgb, var(--pl-color-text) ${share}%, var(--pl-color-surface))`),
    );
    expect(barRect()).toHaveAttribute('fill', 'var(--pl-color-text)');

    rerender(sla({ accent: '#6e2a92', intent: 'positive', segmentPalette: 'tones', segments }));
    expect(fills()).toEqual(['negative', 'warning', 'positive'].map((tone) => `var(--pl-chart-${tone})`));
    expect(barRect()).toHaveAttribute('fill', 'var(--pl-chart-positive)');
  });

  it.each(['horizontal', 'vertical'] as const)('na %s, desenha a segunda marca e a projeção', (orientation) => {
    render(sla({ ...marks, orientation }));

    expect(query(`.${styles.comparison}`)).not.toBeNull();
    expect(query(`.${styles.projectionEnd}`)).not.toBeNull();
    expect(screen.getByText('Projeção 98%')).toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute(
      'aria-valuetext',
      '87%, faixa Atenção, meta 95%, Ano anterior 70%, projeção 98%',
    );
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuemax', '100');
  });

  it('a projeção aquém do valor é riscada na cor da superfície sobre a barra', () => {
    render(sla({ projection: { value: 60 } }));

    expect(query(`.${styles.projectionOnBar}`)).toHaveAttribute('stroke', 'var(--pl-color-surface)');
    expect(all(`.${styles.projection}`)).toHaveLength(1);
  });

  it('as marcas novas respondem ao ponteiro, com balão e aviso', () => {
    const onHover = vi.fn();
    render(sla({ ...marks, onHover }));

    over(hit('comparison'));
    expect(onHover).toHaveBeenLastCalledWith({ kind: 'comparison', label: 'Ano anterior', value: 70 });
    expect(tooltip()).toHaveTextContent('Ano anterior: 70%');
    expect(tooltip()).toHaveTextContent('Acima17%');
    fireEvent.mouseLeave(hit('comparison'));

    over(hit('projection'));
    expect(onHover).toHaveBeenLastCalledWith({ kind: 'projection', label: undefined, value: 98 });
    expect(tooltip()).toHaveTextContent('Passa da meta3%');
  });

  it('o teclado percorre valor, projeção, faixas, meta e segunda marca', () => {
    const onMarkClick = vi.fn();
    render(sla({ ...marks, onMarkClick }));
    const names: (string | null)[] = [];

    act(() => screen.getByRole('button', { name: /^Valor:/ }).focus());
    for (let step = 0; step < 6; step += 1) {
      fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
      names.push(document.activeElement!.getAttribute('aria-label'));
    }

    expect(names[0]).toBe('Projeção no fim do período: 98%');
    expect(names[4]).toMatch(/^Meta:/);
    expect(names[5]).toBe('Ano anterior: 70%');
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onMarkClick).toHaveBeenLastCalledWith({ kind: 'comparison', label: 'Ano anterior', value: 70 });
  });

  it.each(['horizontal', 'vertical'] as const)(
    'na %s, carregando com as marcas guarda a altura do estado com valor',
    (orientation) => {
      const height = () => query(`.${styles.canvas}`)!.getAttribute('height');
      const { rerender } = render(sla({ ...marks, loading: true, orientation, target: undefined }));
      const loading = height();

      expect(query(`.${styles.comparison}, .${styles.projection}`)).toBeNull();
      rerender(sla({ ...marks, orientation, target: undefined }));
      expect(height()).toBe(loading);
    },
  );

  it('compacto mantém as marcas e dispensa os textos delas', () => {
    render(sla({ ...marks, size: 'compact' }));

    expect(query(`.${styles.comparison}`)).not.toBeNull();
    expect(all('svg text').map((node) => node.textContent)).toEqual(['87%']);
  });
});
