import { act, createEvent, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { MarkVisibility } from './cartesianLayout';
import type { ChartLegendPosition } from './ChartLegend';
import { plotRoom, useFit } from './decomposition';
import { LegendSlot } from './LegendSlot';
import { useLegendReveal } from './useLegendReveal';

function Figura({ interactive = true, position = 'bottom', showLegend = 'onHover' }: Partial<Props>) {
  const reveal = useLegendReveal({ fillHeight: false, hasLegend: true, position, showLegend });

  return (
    <>
      <figure
        data-testid="figura"
        style={{ display: 'flex', flexDirection: position === 'left' || position === 'right' ? 'row' : 'column' }}
        {...reveal.figureProps}
      >
        <LegendSlot reveal={reveal}>
          {reveal.position !== 'none' && (
            <ul>
              <li>{interactive ? <button type="button">Receita</button> : 'Receita'}</li>
            </ul>
          )}
        </LegendSlot>
      </figure>
      <output data-testid="progresso">{reveal.progress}</output>
      <output data-testid="extra">{reveal.extraHeight}</output>
    </>
  );
}

interface Props {
  interactive: boolean;
  position: ChartLegendPosition;
  showLegend: MarkVisibility;
}

const figura = () => screen.getByTestId('figura');
const progresso = () => Number(screen.getByTestId('progresso').textContent);
const conteiner = () => document.querySelector<HTMLElement>('[data-chart-legend-slot]');

function sair(pointerType: string) {
  const event = createEvent.pointerOut(figura());
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  Object.defineProperty(event, 'relatedTarget', { value: document.body });
  fireEvent(figura(), event);
}

describe('useLegendReveal', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, value: 20 });
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('em repouso, guarda a legenda sem lugar e soma a altura dela ao desenho', () => {
    render(<Figura />);

    expect(screen.getByRole('button', { name: 'Receita' })).toBeInTheDocument();
    expect(progresso()).toBe(0);
    expect(conteiner()).toHaveStyle({ height: '0px', opacity: '0' });
    expect(screen.getByTestId('extra')).toHaveTextContent('20');
  });

  it('revela com o ponteiro e esconde na saida dele', () => {
    render(<Figura />);

    fireEvent.pointerEnter(figura());
    expect(progresso()).toBe(1);
    expect(conteiner()!.style).toHaveLength(0);
    expect(screen.getByTestId('extra')).toHaveTextContent('0');

    sair('mouse');
    expect(progresso()).toBe(0);
  });

  it('revela com o foco e solta quando ele sai da figura', () => {
    render(<Figura />);
    const botao = screen.getByRole('button', { name: 'Receita' });

    act(() => botao.focus());
    expect(progresso()).toBe(1);

    act(() => botao.blur());
    expect(progresso()).toBe(0);
  });

  it('no toque, a saida do ponteiro nao esconde, e o toque fora solta', () => {
    render(<Figura />);

    fireEvent.pointerEnter(figura());
    sair('touch');
    expect(progresso()).toBe(1);

    fireEvent.pointerDown(document.body);
    expect(progresso()).toBe(0);
  });

  it('sem ponteiro que paire, fica a vista, e reage a mudanca da media', () => {
    let semPairar = true;
    let avisar = () => {};
    vi.stubGlobal('matchMedia', (query: string) => ({
      addEventListener: (_: string, ouvir: () => void) => {
        avisar = ouvir;
      },
      get matches() {
        return query === '(hover: none)' && semPairar;
      },
      removeEventListener: () => {},
    }));

    render(<Figura />);
    expect(progresso()).toBe(1);

    semPairar = false;
    act(() => avisar());
    expect(progresso()).toBe(0);
  });

  it.each<[string, Partial<Props>]>([
    ['showLegend="hidden"', { showLegend: 'hidden' }],
    ['legend="none"', { position: 'none' }],
  ])('com %s, nao ha legenda nem o que revelar', (_, props) => {
    render(<Figura {...props} />);
    fireEvent.pointerEnter(figura());

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(conteiner()).toBeNull();
    expect(progresso()).toBe(1);
  });

  it('sem nada focavel na figura, o conteiner e a parada de Tab que revela a legenda', () => {
    const { rerender } = render(<Figura interactive={false} />);

    act(() => screen.getByRole('group', { name: 'Legenda' }).focus());
    expect(progresso()).toBe(1);

    rerender(<Figura />);
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('visivel nao acrescenta elemento', () => {
    render(<Figura showLegend="visible" />);

    expect(conteiner()).toBeNull();
    expect(figura().firstElementChild?.tagName).toBe('UL');
  });

  it('a saida no meio da passagem volta do ponto em que esta', () => {
    const quadros: FrameRequestCallback[] = [];
    let agora = 0;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((passo) => quadros.push(passo));
    vi.spyOn(performance, 'now').mockImplementation(() => agora);
    const avancar = (ate: number) => {
      agora = ate;
      act(() => quadros.at(-1)?.(agora));
    };

    render(<Figura />);
    fireEvent.pointerEnter(figura());
    avancar(60);
    const meio = progresso();
    expect(meio).toBeGreaterThan(0);
    expect(meio).toBeLessThan(1);

    sair('mouse');
    expect(progresso()).toBe(meio);
    avancar(70);
    expect(progresso()).toBeLessThan(meio);
    expect(progresso()).toBeGreaterThan(0);
    avancar(1000);
    expect(progresso()).toBe(0);
  });
});

describe('decomposição com a legenda em passagem', () => {
  const legenda = { height: 40, width: 0 };

  it('desconta a parte da legenda que estava na tela', () => {
    expect(plotRoom({ height: 100, width: 300 }, legenda, 0, true).height).toBe(60);
    expect(plotRoom({ height: 80, width: 300 }, legenda, 0.5, true).height).toBe(60);
    expect(plotRoom({ height: 60, width: 300 }, legenda, 1, true).height).toBe(60);
  });

  it('mantem a decisao enquanto a legenda passa', () => {
    const { result, rerender } = renderHook(
      ({ altura, progresso }) =>
        useFit(['legend'], () => ({ height: altura, width: 300 }), { height: 96, width: 120 }, 'legend', progresso),
      { initialProps: { altura: 200, progresso: 0 } },
    );

    rerender({ altura: 40, progresso: 0.5 });
    expect(result.current.has('legend')).toBe(false);

    rerender({ altura: 40, progresso: 1 });
    rerender({ altura: 40, progresso: 1 });
    expect(result.current.has('legend')).toBe(true);
  });
});
