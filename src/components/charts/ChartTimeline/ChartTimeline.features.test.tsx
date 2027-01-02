import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ChartTimeline, type ChartTimelineProps } from './ChartTimeline';
import styles from './ChartTimeline.module.css';
import layerStyles from './DependencyLayer.module.css';

const day = (date: number, hour = 0) => new Date(2027, 2, date, hour);

const project: ChartTimelineProps = {
  rows: [
    { key: 'mod', label: 'Modelagem' },
    { key: 'api', label: 'API' },
    { key: 'doc', label: 'Documentação' },
    { key: 'prd', label: 'Produção' },
  ],
  segments: [
    { key: 'modelagem', row: 'mod', series: 'Construção', start: day(1), end: day(12) },
    { key: 'api', row: 'api', series: 'Construção', start: day(2), end: day(20) },
    { row: 'doc', series: 'Construção', start: day(5), end: day(8) },
  ],
  series: [{ label: 'Construção' }, { label: 'Marco', intent: 'neutral' }],
  milestones: [{ key: 'virada', row: 'prd', series: 'Marco', time: day(25), label: 'Virada' }],
  dependencies: [
    { from: 'modelagem', to: 'api' },
    { from: 'api', to: 'virada' },
  ],
  title: 'Cronograma',
};

const chart = (props: Partial<ChartTimelineProps> = {}) => <ChartTimeline {...project} {...props} />;

const marks = () => [...document.querySelectorAll('svg g[aria-label]')];
const mark = (start: string) => marks().find((node) => node.getAttribute('aria-label')?.startsWith(start))!;
const arrows = () => document.querySelectorAll('svg path[data-mark]');
const status = () => screen.getByRole('status');

function mockSize(property: 'clientWidth' | 'clientHeight', value: number) {
  Object.defineProperty(HTMLElement.prototype, property, { configurable: true, value });
}

beforeEach(() => mockSize('clientWidth', 640));
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
});

describe('ChartTimeline: marcos', () => {
  it('descreve o marco, conta a linha como preenchida e o leva à tabela como instante', () => {
    render(chart({ dependencies: undefined }));

    expect(mark('Produção')).toHaveAttribute('aria-label', 'Produção, marco, Virada, 25/03');
    expect(mark('Produção')).toHaveAttribute('role', 'graphics-symbol');
    expect(mark('Produção').querySelector('text')).toHaveTextContent('Virada');
    expect(document.querySelector(`.${styles.emptyRowText}`)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));
    expect(screen.getByRole('table')).toHaveTextContent('Marco: Virada25/03—instante');
  });

  it('vira botão com onMilestoneClick, entra no teclado e some com a série desligada', () => {
    const onMilestoneClick = vi.fn();
    render(chart({ dependencies: undefined, onMilestoneClick }));
    const milestone = screen.getByRole('button', { name: /Virada/ });

    fireEvent.click(milestone);
    fireEvent.keyDown(milestone, { key: 'Enter' });
    expect(onMilestoneClick).toHaveBeenCalledTimes(2);
    expect(onMilestoneClick).toHaveBeenLastCalledWith({ milestone: project.milestones![0], row: project.rows[3] });
    expect(milestone).toHaveAttribute('tabindex', '0');

    fireEvent.click(screen.getByRole('button', { name: 'Marco' }));
    expect(screen.queryByRole('button', { name: /Virada/ })).toBeNull();
  });

  it('esconde o nome quando pedido e, em auto, mostra só no percurso', () => {
    const { rerender } = render(chart({ showMilestoneLabels: 'hidden' }));
    expect(mark('Produção').querySelector('text')).toBeNull();

    rerender(chart({ showMilestoneLabels: 'auto' }));
    expect(mark('Produção').querySelector('text')).toBeNull();

    fireEvent.mouseEnter(mark('API'));
    expect(mark('Produção').querySelector('text')).toHaveTextContent('Virada');
  });

  it('percorre intervalos e marcos da mesma linha pelo instante', () => {
    render(
      chart({
        milestones: [{ key: 'aceite', row: 'mod', series: 'Marco', time: day(1), label: 'Aceite' }],
        dependencies: undefined,
        onMarkClick: () => undefined,
        onMilestoneClick: () => undefined,
      }),
    );
    const segment = screen.getByRole('button', { name: /^Modelagem, Construção/ });

    act(() => segment.focus());
    fireEvent.keyDown(segment, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: /Aceite/ })).toHaveFocus();
  });
});

describe('ChartTimeline: dependências', () => {
  it('desenha as setas, o aviso e a legenda da violação, mesmo com uma série só', () => {
    render(chart({ milestones: undefined, series: [{ label: 'Construção' }] }));

    expect(arrows()).toHaveLength(1);
    expect(screen.getByText('! 10 d')).toBeInTheDocument();
    expect(screen.getByText('Dependência violada')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dependência violada' })).toBeNull();
  });

  it('diz as dependências na descrição, também sem setas', () => {
    render(chart({ showDependencies: 'hidden' }));

    expect(arrows()).toHaveLength(0);
    expect(screen.queryByText('Dependência violada')).toBeNull();
    expect(mark('API').getAttribute('aria-label')).toContain(
      'depende de Modelagem, fim–início, violada em 10 dias; libera Virada, fim–início',
    );
  });

  it('em onHover, desenha só o percurso apontado', () => {
    render(chart({ showDependencies: 'onHover' }));

    expect(arrows()).toHaveLength(0);
    fireEvent.mouseEnter(mark('API'));
    expect(arrows()).toHaveLength(2);
  });

  it('fixa o percurso no clique, com um contorno só, e solta no mesmo, na área vazia e no Esc', () => {
    const onMarkClick = vi.fn();
    render(chart({ onMarkClick }));
    const api = mark('API');

    expect(api).toHaveAttribute('aria-pressed', 'false');
    expect(mark('Documentação')).not.toHaveAttribute('aria-pressed');

    act(() => (api as SVGGElement).focus());
    fireEvent.click(api);
    expect(onMarkClick).toHaveBeenCalledTimes(1);
    expect(api).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll(`.${styles.pinRing}`)).toHaveLength(1);
    expect(document.querySelector(`.${styles.focusRing}`)).toBeNull();

    fireEvent.mouseEnter(mark('Documentação'));
    expect(mark('Documentação')).toHaveClass(styles.dimmed!);
    expect(mark('Modelagem')).not.toHaveClass(styles.dimmed!);

    fireEvent.mouseLeave(mark('Documentação'));

    const released = () => {
      expect(api).toHaveAttribute('aria-pressed', 'false');
      expect(api).toHaveFocus();
      expect(document.querySelector(`.${styles.dimmed}`)).toBeNull();
    };

    fireEvent.click(api);
    released();

    fireEvent.click(api);
    fireEvent.click(document.querySelector('svg')!);
    released();

    fireEvent.click(api);
    fireEvent.keyDown(api, { key: 'Escape' });
    released();

    act(() => (mark('Modelagem') as SVGGElement).focus());
    expect(mark('Documentação')).toHaveClass(styles.dimmed!);
  });

  it('solta com Esc antes de quem está em volta, como a gaveta', () => {
    const around = vi.fn();
    render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- ouvinte de teclado do teste
      <div onKeyDown={around}>{chart()}</div>,
    );

    fireEvent.click(mark('API'));
    fireEvent.keyDown(mark('API'), { key: 'Escape' });
    expect(mark('API')).toHaveAttribute('aria-pressed', 'false');
    expect(around).not.toHaveBeenCalled();

    fireEvent.keyDown(mark('API'), { key: 'Escape' });
    expect(around).toHaveBeenCalledTimes(1);
  });

  it('guarda na área do desenho o foco do clique na seta, e o Esc dali a solta', () => {
    const { rerender } = render(chart());
    const area = document.querySelector<HTMLElement>(`.${styles.scroll}`)!;

    act(() => area.focus());
    expect(area).toHaveFocus();
    fireEvent.click([...arrows()].at(-1)!);
    fireEvent.keyDown(area, { key: 'Escape' });
    expect(document.querySelector(`.${styles.dimmed}`)).toBeNull();

    rerender(chart({ dependencies: undefined }));
    expect(area).not.toHaveAttribute('tabindex');
  });

  it('não dá a dica de teclado quando nenhum item ligado está desenhado', () => {
    const { rerender } = render(chart({ hidden: ['Construção', 'Marco'] }));
    expect(screen.queryByText(/^Use as setas/)).toBeNull();

    rerender(chart({ dependencies: [project.dependencies![0]], visibleRange: { start: day(21), end: day(24) } }));
    expect(screen.queryByText(/^Use as setas/)).toBeNull();
  });

  it('mantém a seta fixada quando a lista muda de ordem e solta quando a série sai', () => {
    const { rerender } = render(chart());
    const api = () => mark('API').classList.contains(styles.dimmed!);

    fireEvent.click([...arrows()].at(-1)!);
    expect(mark('Produção')).toHaveClass(styles.dimmed!);
    expect(api()).toBe(false);

    rerender(chart({ dependencies: [...project.dependencies!].reverse() }));
    expect(mark('Produção')).toHaveClass(styles.dimmed!);
    expect(api()).toBe(false);

    rerender(chart({ hidden: ['Construção'] }));
    rerender(chart({ hidden: [] }));
    expect(document.querySelector(`.${styles.dimmed}`)).toBeNull();
  });

  it('avisa a saída quando a seta some sob o ponteiro', () => {
    const onDependencyHover = vi.fn();
    const { rerender } = render(chart({ onDependencyHover }));

    fireEvent.mouseEnter([...arrows()].at(-1)!);
    rerender(chart({ dependencies: [], onDependencyHover }));
    expect(onDependencyHover).toHaveBeenLastCalledWith(null);
  });

  it('pontilha só a seta violada', () => {
    render(chart());
    const violated = [...arrows()].filter((arrow) => arrow.parentElement!.classList.contains(layerStyles.violated!));

    expect(arrows()).toHaveLength(2);
    expect(violated).toHaveLength(1);
  });

  it('não legenda nem descreve a dependência de linha ausente ou dentro de um grupo recolhido', () => {
    const { rerender } = render(chart({ rows: project.rows.filter((row) => row.key !== 'mod') }));

    expect(screen.queryByText('Dependência violada')).toBeNull();
    expect(mark('API').getAttribute('aria-label')).not.toContain('depende de');

    rerender(
      chart({
        collapsedGroups: ['g'],
        groups: [{ key: 'g', label: 'Base' }],
        rows: project.rows.map((row) => (['mod', 'api'].includes(row.key) ? { ...row, group: 'g' } : row)),
      }),
    );
    expect(screen.queryByText('Dependência violada')).toBeNull();
  });

  it('faz botões só dos itens ligados, sem onMarkClick, e nenhum com o realce desligado', () => {
    const { rerender } = render(chart());
    expect(mark('API')).toHaveAttribute('role', 'button');
    expect(mark('Documentação')).toHaveAttribute('role', 'graphics-symbol');
    expect(screen.getByText('Use as setas para percorrer os intervalos e os marcos.')).toBeInTheDocument();

    rerender(chart({ highlightDependencies: 'none' }));
    expect(mark('API')).toHaveAttribute('role', 'graphics-symbol');
  });

  it('avisa o clique e o ponteiro na seta e mostra o balão dela', () => {
    const onDependencyClick = vi.fn();
    const onDependencyHover = vi.fn();
    render(chart({ onDependencyClick, onDependencyHover }));
    const arrow = [...arrows()].at(-1)!;
    const violated = { dependency: project.dependencies![0], violated: true };

    fireEvent.pointerMove(arrow, { clientX: 10, clientY: 10 });
    fireEvent.mouseEnter(arrow);
    expect(onDependencyHover).toHaveBeenLastCalledWith(violated);
    expect(document.querySelector('[class*="tooltip"]')).toHaveTextContent('Modelagem → API');
    expect(document.querySelector('[class*="tooltip"]')).toHaveTextContent('Violada: 10 dias antes do permitido');

    fireEvent.click(arrow);
    expect(onDependencyClick).toHaveBeenLastCalledWith(violated);
    fireEvent.mouseLeave(arrow);
    expect(onDependencyHover).toHaveBeenLastCalledWith(null);
    expect(mark('Documentação')).toHaveClass(styles.dimmed!);
  });

  it('tira a seta da série desligada e escreve "Depende de" na tabela', () => {
    render(chart());
    fireEvent.click(screen.getByRole('button', { name: 'Marco' }));
    expect(arrows()).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));
    expect(screen.getByRole('table')).toHaveTextContent('Depende de');
    expect(screen.getByRole('table')).toHaveTextContent('Modelagem (fim–início, violada em 10 dias)');
  });

  it('encosta a seta na barra do grupo recolhido', () => {
    render(
      chart({
        collapsedGroups: ['g'],
        groups: [{ key: 'g', label: 'Base' }],
        rows: project.rows.map((row) => (row.key === 'mod' ? { ...row, group: 'g' } : row)),
      }),
    );

    expect(arrows()).toHaveLength(2);
  });

  it('aceita propriedades em linha, novas a cada render, sem laço', () => {
    const error = vi.spyOn(console, 'error');
    const { rerender } = render(chart({ onVisibleRangeChange: () => undefined, zoomable: true }));

    rerender(chart({ dependencies: [...project.dependencies!], onVisibleRangeChange: () => undefined }));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('ChartTimeline: zoom', () => {
  const ticks = () => [...document.querySelectorAll('svg text')].map((node) => node.textContent);

  it('abre no período inicial sem zoomable, sem botões', () => {
    render(chart({ defaultVisibleRange: { start: day(10), end: day(15) }, dependencies: undefined }));

    expect(marks().some((node) => node.getAttribute('aria-label')?.startsWith('Documentação'))).toBe(false);
    expect(ticks()).toContain('Qua 10/03');
    expect(screen.queryByRole('button', { name: 'Aproximar' })).toBeNull();
  });

  it('aproxima pelos botões, avisa em Date e anuncia o período depois', () => {
    vi.useFakeTimers();
    const onVisibleRangeChange = vi.fn();
    render(chart({ onVisibleRangeChange, zoomable: true }));

    expect(status()).toHaveTextContent('');
    fireEvent.click(screen.getByRole('button', { name: 'Aproximar' }));
    expect(onVisibleRangeChange.mock.lastCall![0].start).toBeInstanceOf(Date);
    act(() => void vi.advanceTimersByTime(500));
    expect(status()).toHaveTextContent(/^Mostrando de .+ a .+$/);

    fireEvent.click(screen.getByRole('button', { name: 'Voltar à vista inteira' }));
    expect(onVisibleRangeChange).toHaveBeenLastCalledWith(null);
    act(() => void vi.advanceTimersByTime(500));
    expect(status()).toHaveTextContent('Vista inteira');
  });

  it('obedece ao período controlado e entrega a hora em dayHours', () => {
    const onVisibleRangeChange = vi.fn();
    render(
      <ChartTimeline
        domain={[0, 24]}
        onVisibleRangeChange={onVisibleRangeChange}
        rows={[{ key: 'a', label: 'Turno' }]}
        segments={[{ row: 'a', series: 'S', start: 8, end: 12 }]}
        series={[{ label: 'S' }]}
        timeScale="dayHours"
        title="Jornada"
        visibleRange={{ start: 8, end: 16 }}
        zoomable
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Aproximar' }));
    const next = onVisibleRangeChange.mock.lastCall![0];
    expect(typeof next.start).toBe('number');
    expect(ticks()).toContain('8h');
  });

  it('para no mínimo de 1 dia por padrão, e não tem zoom quando o gráfico não passa dele', () => {
    const onVisibleRangeChange = vi.fn();
    const { rerender } = render(
      chart({
        defaultVisibleRange: { start: day(10), end: day(11, 2) },
        dependencies: undefined,
        onVisibleRangeChange,
        zoomable: true,
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Aproximar' }));
    const { end, start } = onVisibleRangeChange.mock.lastCall![0];
    expect(end.getTime() - start.getTime()).toBe(86_400_000);
    expect(screen.getByRole('button', { name: 'Aproximar' })).toHaveAttribute('aria-disabled', 'true');

    rerender(chart({ dependencies: undefined, domain: [day(10), day(11)], visibleRange: null, zoomable: true }));
    expect(screen.getByRole('button', { name: 'Aproximar' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('em dayHours, o período que termina antes do início cruza a meia-noite', () => {
    render(
      <ChartTimeline
        domain={[18, 30]}
        rows={[{ key: 'a', label: 'Turno' }]}
        segments={[{ row: 'a', series: 'S', start: 22, end: 2 }]}
        series={[{ label: 'S' }]}
        timeScale="dayHours"
        title="Jornada"
        visibleRange={{ start: 21, end: 3 }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));

    expect(screen.getByRole('table').querySelector('caption')).toHaveTextContent('Jornada, de 21:00 a 03:00');
  });

  it('tira só os botões com showZoomControls falso e estreita o mínimo a 200', () => {
    mockSize('clientWidth', 100);
    render(chart({ showZoomControls: false, zoomable: true }));

    expect(screen.queryByRole('button', { name: 'Aproximar' })).toBeNull();
    expect(document.querySelector('svg[role]')).toHaveAttribute('width', '200');
  });

  it('dá o teclado à área sem item focável', () => {
    const onVisibleRangeChange = vi.fn();
    render(chart({ dependencies: undefined, onVisibleRangeChange, zoomable: true }));
    const area = screen.getByRole('group', { name: /^Zoom de Cronograma/ });

    expect(area).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(area, { key: '+' });
    expect(onVisibleRangeChange).toHaveBeenCalledTimes(1);
  });

  it('com marca em foco, Shift com as setas desloca sem mover o foco, e o foco não se perde fora da tela', () => {
    const onVisibleRangeChange = vi.fn();
    const props = { dependencies: undefined, onMarkClick: () => undefined, onVisibleRangeChange, zoomable: true };
    const { rerender } = render(chart({ ...props, visibleRange: { start: day(1), end: day(10) } }));
    const documentation = screen.getByRole('button', { name: /^Documentação/ });

    act(() => documentation.focus());
    fireEvent.keyDown(documentation, { key: 'ArrowRight', shiftKey: true });
    expect(onVisibleRangeChange).toHaveBeenCalledTimes(1);
    expect(documentation).toHaveFocus();

    rerender(chart({ ...props, visibleRange: { start: day(15), end: day(20) } }));
    expect(screen.getByRole('group', { name: /^Zoom de Cronograma/ })).toHaveFocus();
  });

  it('na tabela, deixa só o que cruza o período e marca a linha sem nada nele', () => {
    render(chart({ visibleRange: { start: day(14), end: day(18) } }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));
    const table = screen.getByRole('table');

    expect(within(table).getAllByText('Fora da faixa')).toHaveLength(3);
    expect(table.querySelector('caption')).toHaveTextContent('Cronograma, de 14/03 a 18/03');
  });
});

describe('ChartTimeline: leituras', () => {
  const readings: ChartTimelineProps = {
    readings: [
      { row: 'a', time: day(1), value: 40 },
      { row: 'a', time: day(2), value: 50 },
      { row: 'a', time: day(3), value: 85 },
      { row: 'a', time: day(4), value: null },
      { row: 'a', time: day(5), value: 60 },
    ],
    rows: [{ key: 'a', label: 'API' }],
    statesEnd: day(6),
    thresholds: [
      { to: 60, label: 'Normal', intent: 'positive' },
      { to: 80, label: 'Atenção', intent: 'warning' },
      { label: 'Crítico', intent: 'negative' },
    ],
    title: 'Latência',
  };

  it('gera os intervalos e as séries das faixas, sem series', () => {
    render(<ChartTimeline {...readings} formatReading={(value) => `${value} ms`} />);

    expect(marks().map((node) => node.getAttribute('aria-label'))).toEqual([
      'API, Normal · abaixo de 60 ms, leituras de 40 ms a 50 ms, 01/03 a 03/03, 48h',
      'API, Crítico · 80 ms ou mais, leitura 85 ms, 03/03 a 04/03, 24h',
      'API, Atenção · 60 ms até antes de 80 ms, leitura 60 ms, 05/03 a 06/03, 24h',
    ]);
    expect(screen.getByRole('button', { name: 'Normal · abaixo de 60 ms' })).toBeInTheDocument();
  });

  it('vale mais que states e segments, e series se soma', () => {
    render(
      <ChartTimeline
        {...readings}
        markers={[{ row: 'a', series: 'Deploy', time: day(2) }]}
        segments={[{ row: 'a', series: 'Deploy', start: day(1), end: day(6) }]}
        series={[{ label: 'Deploy' }]}
        thresholdRanges={false}
      />,
    );

    expect(marks()).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Deploy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Normal' })).toBeInTheDocument();
  });
});

describe('ChartTimeline: muitas linhas', () => {
  const rows = Array.from({ length: 5000 }, (_, index) => ({ key: `r${index}`, label: `Linha ${index + 1}` }));
  const segments = rows.map((row) => ({ row: row.key, series: 'S', start: day(1), end: day(2) }));
  const list = (props: Partial<ChartTimelineProps> = {}) => (
    <ChartTimeline
      height={400}
      onMarkClick={() => undefined}
      rows={rows}
      segments={segments}
      series={[{ label: 'S' }]}
      title="Lista"
      virtualized
      {...props}
    />
  );
  const scroller = () => document.querySelector<HTMLDivElement>(`.${styles.scrollSized}`)!;
  const first = () => marks()[0] as SVGGElement;
  const press = (key: string, extra = {}) => fireEvent.keyDown(document.activeElement!, { key, ...extra });

  beforeEach(() => mockSize('clientHeight', 400));

  it('monta só a janela, diz a posição da linha e acompanha a rolagem', () => {
    render(list());

    expect(marks().length).toBeLessThan(20);
    expect(first().getAttribute('aria-label')).toContain('linha 1 de 5.000');

    fireEvent.scroll(scroller(), { target: { scrollTop: 40_000 } });
    expect(screen.queryByText('Linha 1', { selector: '[title]' })).toBeNull();
    expect(first().getAttribute('aria-label')).toMatch(/linha 99\d de 5\.000/);
  });

  it('leva o teclado a linhas fora da janela e mantém montada a que tem o foco', () => {
    render(list());
    act(() => first().focus());

    press('End', { ctrlKey: true });
    expect(document.activeElement?.getAttribute('aria-label')).toContain('linha 5.000 de 5.000');
    press('Home', { ctrlKey: true });
    press('ArrowDown');
    expect(document.activeElement?.getAttribute('aria-label')).toContain('linha 2 de');
    press('PageDown');
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/linha 1\d de/);

    const held = document.activeElement!;
    fireEvent.scroll(scroller(), { target: { scrollTop: 100_000 } });
    expect(held).toBeInTheDocument();
    expect(held).toHaveFocus();
  });

  it('volta da tabela com as linhas do topo à vista', () => {
    render(list());
    fireEvent.scroll(scroller(), { target: { scrollTop: 40_000 } });
    fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));

    expect(scroller().scrollTop).toBe(0);
    expect(first().getAttribute('aria-label')).toContain('linha 1 de 5.000');
  });

  it('rola até a linha focada fora da vista e reserva a altura das que não monta', () => {
    render(list());
    act(() => first().focus());
    press('End', { ctrlKey: true });

    expect(scroller().scrollTop).toBeGreaterThan(5000 * 30);
    const column = document.querySelector<HTMLElement>(`.${styles.labels}`)!;
    const spaced = [...column.querySelectorAll<HTMLElement>(`.${styles.spacer}`)];
    expect(spaced.length).toBeGreaterThan(0);

    const gap = parseFloat(column.style.rowGap || column.style.gap) || 0;
    const shown = [...column.children].filter((node) => !node.classList.contains(styles.sizer!)) as HTMLElement[];
    const total = shown.reduce((sum, node) => sum + parseFloat(node.style.height), 0) + gap * (shown.length - 1);
    expect(total).toBeCloseTo(5000 * 36 + gap * 4999);
  });

  it('mantém montados os cabeçalhos de grupo fora da vista, e a rolagem deles leva o desenho', () => {
    const groups = ['a', 'b', 'c'].map((key) => ({ key, label: `Grupo ${key}` }));
    const grouped = rows.slice(0, 300).map((row, index) => ({ ...row, group: groups[Math.floor(index / 100)].key }));
    render(list({ collapsibleGroups: true, groups, rows: grouped }));

    expect(screen.getByRole('button', { name: /^Grupo c/ })).toBeInTheDocument();
    const column = document.querySelector(`.${styles.labels}`)!;
    fireEvent.scroll(column, { target: { scrollTop: 3000 } });
    expect(scroller().scrollTop).toBe(0);

    act(() => screen.getByRole('button', { name: /^Grupo c/ }).focus());
    fireEvent.scroll(column, { target: { scrollTop: 5000 } });
    expect(scroller().scrollTop).toBe(5000);
    fireEvent.scroll(scroller());
    expect(first().getAttribute('aria-label')).toMatch(/linha 1\d\d de 300/);
  });

  it('com poucos itens ligados e sem onMarkClick, a área recebe o foco e a tecla sem destino rola', () => {
    const keyed = segments.slice(0, 300).map((segment) => ({ ...segment, key: segment.row }));
    const props = { onMarkClick: undefined, rows: rows.slice(0, 300), segments: keyed };
    const { rerender } = render(list({ ...props, dependencies: [{ from: 'r0', to: 'r2' }] }));
    const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(12_000);

    act(() => first().focus());
    expect(press('PageDown')).toBe(false);
    expect(document.activeElement?.getAttribute('aria-label')).toContain('linha 3 de 300');
    expect(press('PageDown')).toBe(true);
    expect(press('ArrowDown')).toBe(true);
    expect(press('End')).toBe(false);

    rerender(list({ ...props, dependencies: [{ from: 'r150', to: 'r152' }] }));
    expect(screen.getByRole('region', { name: 'Lista, área rolável' })).toHaveAttribute('tabindex', '0');
    scrollHeight.mockRestore();
  });

  it('não muda a largura das colunas ao rolar: mede as linhas mais largas de uma vez', () => {
    render(list({ rowSummary: (row) => ({ title: row.label }) }));

    expect(document.querySelectorAll(`.${styles.sizer}`)).toHaveLength(2);
    expect(document.querySelector(`.${styles.sizer}`)).toHaveTextContent(/Linha \d{4}/);
  });

  it('sem height, desenha tudo e avisa em desenvolvimento', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(list({ height: undefined, rows: rows.slice(0, 30), segments: segments.slice(0, 30) }));

    expect(marks()).toHaveLength(30);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`virtualized` exige `height`'));
    warn.mockRestore();
  });

  it('sem virtualized, Page Down continua da página e Ctrl+End fica na linha', () => {
    render(list({ height: undefined, rows: rows.slice(0, 30), segments, virtualized: false }));
    act(() => first().focus());

    expect(press('PageDown')).toBe(true);
    press('End', { ctrlKey: true });
    expect(first()).toHaveFocus();
  });
});
