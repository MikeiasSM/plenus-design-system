import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode, useState, type ComponentProps } from 'react';
import { renderToString } from 'react-dom/server';
import { esperarAviso } from '../../../test/avisos';
import { Dialog } from '../../overlays/Dialog';
import { Splitter } from './Splitter';
import { declaredSizes, distribute, fit, limitsOf, moveSeparator, parseSize, stepSeparator } from './splitterMath';
import type { PanelSize, SplitterPanelProps, SplitterProps } from './Splitter';

const observers = new Set<() => void>();
const size = { height: 301, width: 401 };

class Observer {
  constructor(private readonly callback: () => void) {}
  observe() {
    observers.add(this.callback);
  }
  unobserve() {}
  disconnect() {
    observers.delete(this.callback);
  }
}

function resize(width: number, height = size.height) {
  act(() => {
    size.width = width;
    size.height = height;
    observers.forEach((notify) => notify());
  });
}

const originals = ['clientWidth', 'clientHeight'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(Element.prototype, name)!] as const,
);

beforeEach(() => {
  size.width = 401;
  size.height = 301;
  vi.stubGlobal('ResizeObserver', Observer);
  Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get: () => size.width });
  Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => size.height });
});

afterEach(() => {
  vi.unstubAllGlobals();
  originals.forEach(([name, descriptor]) => Object.defineProperty(Element.prototype, name, descriptor));
  observers.clear();
});

interface DemoProps extends Partial<SplitterProps> {
  first?: Partial<SplitterPanelProps>;
  second?: Partial<SplitterPanelProps>;
}

function Demo({ first, second, ...props }: DemoProps) {
  return (
    <Splitter {...props}>
      <Splitter.Panel data-testid="a" defaultSize={100} label="lista" {...first}>
        <button type="button">Item</button>
      </Splitter.Panel>
      <Splitter.Panel data-testid="b" label="detalhe" {...second}>
        Detalhe
      </Splitter.Panel>
    </Splitter>
  );
}

const separator = (name = 'Redimensionar lista') => screen.getByRole('separator', { name });
const basis = (id: string) => screen.getByTestId(id).style.flexBasis;
const key = (name: string, init?: Parameters<typeof fireEvent.keyDown>[1]) =>
  fireEvent.keyDown(separator(), { key: name, ...init });

function drag(element: Element, from: number, to: number, axis: 'clientX' | 'clientY' = 'clientX') {
  fireEvent.pointerDown(element, { button: 0, pointerId: 1, [axis]: from });
  fireEvent.pointerMove(element, { pointerId: 1, [axis]: to });
}

const release = (element: Element) => fireEvent.pointerUp(element, { pointerId: 1 });

function Calls(props: DemoProps & { log: string[] }) {
  const { log, first, ...rest } = props;
  return (
    <Demo
      {...rest}
      first={{ onCollapsedChange: (collapsed) => log.push(`collapsed ${collapsed}`), ...first }}
      onSizesChange={(sizes) => log.push(`change ${JSON.stringify(sizes)}`)}
      onSizesCommit={(sizes) => log.push(`commit ${JSON.stringify(sizes)}`)}
    />
  );
}

describe('splitterMath', () => {
  it('recusa o que não é tamanho', () => {
    for (const value of [Number.NaN, -1, Infinity, '10px', '%', '', undefined, null]) {
      expect(parseSize(value)).toBeNull();
    }
  });

  it('px é fixo e % divide o que sobra', () => {
    expect(distribute([100, '25%', '75%'], 500)).toEqual([100, 100, 300]);
    expect(distribute([100, 300], 800)).toEqual([200, 600]);
    expect(declaredSizes([150, '40%', undefined])).toEqual([150, '40%', '60%']);
  });

  it('sem caber os mínimos, reparte sem negativo nem estouro', () => {
    const limits = [300, 100].map((minSize) => limitsOf({ collapsible: false, minSize }, 200));
    expect(fit([300, 100], limits, [false, true], 200)).toEqual([150, 50]);
  });

  it('o que sobra dos máximos vai ao último painel', () => {
    const limits = [50, 50].map((maxSize) => limitsOf({ collapsible: false, maxSize }, 200));
    expect(fit([50, 50], limits, [true, true], 200)).toEqual([50, 150]);
  });

  it('a seta não anda para o lado contrário quando o tamanho já está fora do limite', () => {
    const limits = [limitsOf({ collapsible: false, maxSize: 50 }, 200), limitsOf({ collapsible: false }, 200)];
    expect(stepSeparator([80, 120], limits, 0, 10)).toEqual([80, 120]);
    expect(moveSeparator([80, 120], limits, 0, 40)).toEqual([40, 160]);
  });
});

describe('Splitter', () => {
  it('mede, reparte e descreve a divisória', () => {
    render(<Demo />);

    expect(basis('a')).toBe('100px');
    expect(basis('b')).toBe('300px');
    const handle = separator();
    expect(handle).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle).toHaveAttribute('aria-valuenow', '25');
    expect(handle).toHaveAttribute('aria-valuemin', '0');
    expect(handle).toHaveAttribute('aria-valuemax', '100');
    expect(handle).toHaveAttribute('aria-valuetext', '100 pixels, 25%');
    expect(handle.getAttribute('aria-controls')).toBe(screen.getByTestId('a').id);
    expect(handle).toHaveAttribute('tabindex', '0');
  });

  it('aceita ref, className e style na raiz e no painel, e o id do painel', () => {
    const root = createRef<HTMLDivElement>();
    const panel = createRef<HTMLDivElement>();
    const { container } = render(
      <Demo className="x" first={{ className: 'y', id: 'nav', ref: panel, style: { color: 'red' } }} ref={root} />,
    );

    expect(root.current).toBe(container.firstChild);
    expect(root.current).toHaveClass('x');
    expect(panel.current).toHaveClass('y');
    expect(panel.current).toHaveAttribute('id', 'nav');
    expect(panel.current!.style.color).toBe('red');
    expect(separator()).toHaveAttribute('aria-controls', 'nav');
  });

  it('setas, Shift, step, Home e End, com mínimo e máximo', () => {
    const log: string[] = [];
    render(<Calls first={{ maxSize: 200, minSize: '20%' }} log={log} step={10} />);

    key('ArrowRight');
    expect(basis('a')).toBe('110px');
    expect(log).toEqual(['change [110,"100%"]', 'commit [110,"100%"]']);
    key('ArrowLeft', { shiftKey: true });
    expect(basis('a')).toBe('80px');
    key('Home');
    expect(basis('a')).toBe('80px');
    key('End');
    expect(basis('a')).toBe('200px');
    log.length = 0;
    key('ArrowRight');
    expect(log).toEqual([]);
  });

  it('ignora as setas da outra direção sem bloquear a rolagem, e os atalhos com modificador', () => {
    render(<Demo />);

    expect(key('ArrowDown')).toBe(true);
    expect(key('ArrowRight', { ctrlKey: true })).toBe(true);
    expect(basis('a')).toBe('100px');
    expect(key('ArrowRight')).toBe(false);
  });

  it('na vertical usa cima e baixo e a altura', () => {
    render(<Demo orientation="vertical" />);

    expect(separator()).toHaveAttribute('aria-orientation', 'horizontal');
    key('ArrowRight');
    key('ArrowDown');
    expect(basis('a')).toBe('116px');
    expect(basis('b')).toBe('184px');
    drag(separator(), 10, 30, 'clientY');
    expect(basis('a')).toBe('136px');
  });

  it('em rtl, inverte setas e arrasto', () => {
    render(<Demo style={{ direction: 'rtl' }} />);

    key('ArrowRight');
    expect(basis('a')).toBe('84px');
    drag(separator(), 200, 180);
    expect(basis('a')).toBe('104px');
  });

  it('Enter recolhe e restaura, e o conteúdo recolhido fica inert', () => {
    const log: string[] = [];
    render(<Calls first={{ collapsible: true, minSize: 60 }} log={log} />);

    key('Enter');
    expect(basis('a')).toBe('0px');
    expect(screen.getByTestId('a')).toHaveAttribute('data-collapsed');
    expect(screen.getByTestId('a').inert || screen.getByTestId('a').hasAttribute('inert')).toBe(true);
    expect(separator()).toHaveAttribute('aria-valuetext', 'lista recolhido');
    expect(log).toEqual(['collapsed true', 'change [0,"100%"]', 'commit [0,"100%"]']);

    log.length = 0;
    key('Enter', { repeat: true });
    expect(log).toEqual([]);
    key('Enter');
    expect(basis('a')).toBe('100px');
    expect(log[0]).toBe('collapsed false');
  });

  it('a seta não recolhe, e sai do recolhido direto para o mínimo', () => {
    render(<Demo first={{ collapsible: true, defaultSize: 60, minSize: 60 }} />);

    key('ArrowLeft');
    expect(basis('a')).toBe('60px');
    key('Enter');
    key('ArrowLeft');
    expect(basis('a')).toBe('0px');
    key('ArrowRight');
    expect(basis('a')).toBe('60px');
  });

  it('o trilho recolhido com collapsedSize continua alcançável', () => {
    render(<Demo first={{ collapsedSize: 48, collapsible: true, defaultSize: 48, minSize: 120 }} />);

    expect(screen.getByTestId('a')).toHaveAttribute('data-collapsed');
    expect(screen.getByTestId('a')).not.toHaveAttribute('inert');
    expect(separator()).toHaveAttribute('aria-valuemin', '12');
    key('Enter');
    expect(basis('a')).toBe('120px');
    key('Enter');
    expect(basis('a')).toBe('48px');
  });

  it('o principal é o de depois quando só ele recolhe', () => {
    render(<Demo second={{ collapsible: true }} />);

    const handle = separator('Redimensionar detalhe');
    expect(handle).toHaveAttribute('aria-valuenow', '75');
    fireEvent.keyDown(handle, { key: 'Enter' });
    expect(basis('b')).toBe('0px');
    expect(basis('a')).toBe('400px');
  });

  it('o foco de dentro do painel vai para a divisória quando ele fica inert', () => {
    function Controlled() {
      const [sizes, setSizes] = useState<readonly PanelSize[]>([100]);

      return (
        <Splitter sizes={sizes}>
          <Splitter.Panel collapsible label="lista">
            <button type="button" onClick={() => setSizes([0])}>
              Fechar
            </button>
          </Splitter.Panel>
          <Splitter.Panel label="detalhe" />
        </Splitter>
      );
    }

    render(<Controlled />);
    const button = screen.getByRole('button', { name: 'Fechar' });
    button.focus();
    fireEvent.click(button);
    expect(separator()).toHaveFocus();
  });

  it('arrasta, avisa a cada passo e grava uma vez ao soltar', () => {
    const log: string[] = [];
    const { container } = render(<Calls log={log} />);
    const handle = separator();

    drag(handle, 100, 150);
    expect(handle).toHaveFocus();
    expect(handle).toHaveAttribute('data-dragging');
    expect(container.firstChild).toHaveAttribute('data-dragging');
    fireEvent.pointerMove(handle, { clientX: 160, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 160, pointerId: 1 });
    release(handle);
    fireEvent.lostPointerCapture(handle, { pointerId: 1 });

    expect(log).toEqual(['change [150,"100%"]', 'change [160,"100%"]', 'commit [160,"100%"]']);
    expect(container.firstChild).not.toHaveAttribute('data-dragging');
    fireEvent.pointerMove(handle, { clientX: 300, pointerId: 1 });
    expect(basis('a')).toBe('160px');
  });

  it('clique sem mover não avisa; outro botão e outro ponteiro não movem', () => {
    const log: string[] = [];
    render(<Calls log={log} />);
    const handle = separator();

    drag(handle, 100, 100);
    release(handle);
    fireEvent.pointerDown(handle, { button: 2, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 150, pointerId: 1 });
    fireEvent.pointerDown(handle, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 150, pointerId: 2 });
    release(handle);

    expect(log).toEqual([]);
  });

  it('arrastar além de metade do mínimo recolhe, e volta', () => {
    const log: string[] = [];
    render(<Calls first={{ collapsible: true, minSize: 80 }} log={log} />);
    const handle = separator();

    drag(handle, 100, 50);
    expect(basis('a')).toBe('80px');
    fireEvent.pointerMove(handle, { clientX: 30, pointerId: 1 });
    expect(basis('a')).toBe('0px');
    fireEvent.pointerMove(handle, { clientX: 70, pointerId: 1 });
    expect(basis('a')).toBe('80px');
    release(handle);
    expect(log.filter((line) => line.startsWith('collapsed'))).toEqual(['collapsed true', 'collapsed false']);
  });

  it.each([
    ['Escape', (handle: Element) => fireEvent.keyDown(handle, { key: 'Escape' })],
    ['pointercancel', (handle: Element) => fireEvent.pointerCancel(handle, { pointerId: 1 })],
  ])('%s volta ao início sem gravar', (_, cancel) => {
    const log: string[] = [];
    render(<Calls first={{ collapsible: true }} log={log} />);
    const handle = separator();

    drag(handle, 100, 0);
    cancel(handle);
    fireEvent.lostPointerCapture(handle, { pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 300, pointerId: 1 });

    expect(basis('a')).toBe('100px');
    expect(log).toEqual(['collapsed true', 'change [0,"100%"]', 'collapsed false', 'change [100,"100%"]']);
  });

  it('o duplo clique volta o par à proporção declarada, se ligado', () => {
    const log: string[] = [];
    const { rerender } = render(<Calls log={log} />);

    key('ArrowRight');
    fireEvent.doubleClick(separator());
    expect(basis('a')).toBe('100px');
    log.length = 0;
    fireEvent.doubleClick(separator());
    expect(log).toEqual([]);

    rerender(<Calls log={log} resetOnDoubleClick={false} />);
    key('ArrowRight');
    fireEvent.doubleClick(separator());
    expect(basis('a')).toBe('116px');
  });

  it('o controlado sem atualizar não anda', () => {
    const onSizesChange = vi.fn();
    render(<Demo onSizesChange={onSizesChange} sizes={[120]} />);

    key('ArrowRight');
    drag(separator(), 0, 40);
    release(separator());

    expect(basis('a')).toBe('120px');
    expect(onSizesChange).toHaveBeenLastCalledWith([160, '100%']);
  });

  it('o controlado atualizado anda, e o parcial, inválido ou longo é ajustado', () => {
    function Controlled() {
      const [sizes, setSizes] = useState<PanelSize[]>([]);
      return <Demo onSizesChange={setSizes} sizes={sizes} />;
    }

    const { unmount } = render(<Controlled />);
    key('ArrowRight');
    expect(basis('a')).toBe('116px');
    unmount();

    render(<Demo sizes={[Number.NaN, 'x%' as PanelSize, 40]} />);
    expect(basis('a')).toBe('100px');
    expect(basis('b')).toBe('300px');
  });

  it('defaultSizes vale no início, e em % mantém a unidade', () => {
    const onSizesCommit = vi.fn();
    render(<Demo defaultSizes={['40%']} first={{ defaultSize: '20%' }} onSizesCommit={onSizesCommit} />);

    expect(Number.parseFloat(basis('a'))).toBeCloseTo(160, 2);
    key('Home');
    expect(onSizesCommit).toHaveBeenLastCalledWith(['0%', '100%']);
  });

  it('disabled sai do Tab e não responde', () => {
    const log: string[] = [];
    render(<Calls disabled log={log} />);
    const handle = separator();

    expect(handle).toHaveAttribute('tabindex', '-1');
    expect(handle).toHaveAttribute('aria-disabled', 'true');
    key('ArrowRight');
    drag(handle, 0, 50);
    fireEvent.doubleClick(handle);
    expect(log).toEqual([]);
  });

  it('withHandle desliga a pega', () => {
    const { rerender } = render(<Demo />);
    expect(separator().childElementCount).toBe(1);
    rerender(<Demo withHandle={false} />);
    expect(separator().childElementCount).toBe(0);
  });

  it('empilha abaixo de stackBelow e volta com os tamanhos', () => {
    const { container } = render(<Demo first={{ collapsible: true }} stackBelow={300} />);
    key('ArrowRight');
    const content = screen.getByRole('button', { name: 'Item' });

    resize(200);
    expect(container.firstChild).toHaveAttribute('data-orientation', 'stacked');
    expect(screen.queryByRole('separator')).toBeNull();
    expect(basis('a')).toBe('');

    resize(401);
    expect(basis('a')).toBe('116px');
    expect(screen.getByRole('button', { name: 'Item' })).toBe(content);
  });

  it('na mudança do contêiner, px fica e % acompanha; largura zero não estraga', () => {
    const log: string[] = [];
    render(<Calls log={log} second={{ minSize: 50 }} />);

    resize(601);
    expect([basis('a'), basis('b')]).toEqual(['100px', '500px']);
    resize(121);
    expect([basis('a'), basis('b')]).toEqual(['70px', '50px']);
    resize(0);
    expect(basis('a')).toBe('100px');
    resize(401);
    expect(basis('a')).toBe('100px');
    expect(log).toEqual([]);
  });

  it('o recolhido em % continua recolhido quando o contêiner cresce', () => {
    render(<Demo first={{ collapsedSize: 48, collapsible: true, defaultSize: '50%', minSize: 120 }} />);

    key('Enter');
    resize(1201);
    expect(basis('a')).toBe('48px');
  });

  it('o recolhido guardado pelo produto reabre recolhido noutra largura', () => {
    const commit = vi.fn();
    const first = { collapsedSize: 48, collapsible: true, defaultSize: '50%', minSize: 120 } as const;
    const { unmount } = render(<Demo first={first} onSizesCommit={commit} />);

    key('Enter');
    expect(commit).toHaveBeenCalledWith([48, '100%']);
    unmount();
    size.width = 1201;
    render(<Demo first={first} sizes={commit.mock.calls[0][0]} />);
    expect([basis('a'), basis('b')]).toEqual(['48px', '1152px']);
  });

  it.each([
    ['px ao lado de px', { collapsedSize: 48, defaultSize: 200, minSize: 120 }, { defaultSize: 200 }, 48],
    ['% ao lado de px', { collapsedSize: '5%', defaultSize: '50%', minSize: 120 }, { defaultSize: 200 }, 60],
  ] as const)('o recolhido guardado reabre recolhido: %s', (_, first, second, expected) => {
    const commit = vi.fn();
    const { unmount } = render(<Demo first={{ ...first, collapsible: true }} onSizesCommit={commit} second={second} />);

    key('Enter');
    unmount();
    size.width = 1201;
    render(<Demo first={{ ...first, collapsible: true }} second={second} sizes={commit.mock.calls[0][0]} />);
    expect(basis('a')).toBe(`${expected}px`);
  });

  it('defaultSizes parcial deixa o resto ao painel sem tamanho', () => {
    render(<Demo defaultSizes={['30%']} first={{ defaultSize: undefined }} />);
    expect([basis('a'), basis('b')]).toEqual(['120px', '280px']);
  });

  it('o painel que o produto tira no meio do arrasto encerra o gesto', () => {
    const commit = vi.fn();
    function Product() {
      const [nav, setNav] = useState(true);
      return (
        <Splitter onSizesCommit={commit}>
          {nav && (
            <Splitter.Panel
              collapsible
              defaultSize={100}
              label="nav"
              minSize={80}
              onCollapsedChange={(collapsed) => collapsed && setNav(false)}
            >
              Nav
            </Splitter.Panel>
          )}
          <Splitter.Panel data-testid="a" defaultSize={100} label="lista">
            Lista
          </Splitter.Panel>
          <Splitter.Panel label="detalhe">Detalhe</Splitter.Panel>
        </Splitter>
      );
    }

    const { container } = render(<Product />);
    drag(separator('Redimensionar nav'), 100, 0);
    expect(screen.queryByText('Nav')).not.toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveAttribute('data-dragging');
    fireEvent.pointerMove(separator(), { clientX: 50, pointerId: 1 });
    expect(commit).not.toHaveBeenCalled();
    key('ArrowRight');
    expect(basis('a')).toBe('216px');
  });

  it('empilhar no meio do arrasto encerra o gesto e guarda o tamanho', () => {
    const commit = vi.fn();
    render(<Demo onSizesCommit={commit} stackBelow={300} />);
    drag(separator(), 100, 130);
    resize(200);
    expect(commit).toHaveBeenCalledExactlyOnceWith([130, '100%']);
    resize(401);
    key('ArrowRight');
    expect(basis('a')).toBe('146px');
  });

  it('Enter devolve também o vizinho que esbarrou no máximo', () => {
    size.width = 1002;
    render(
      <Splitter>
        <Splitter.Panel collapsible data-testid="a" defaultSize={200} label="lista">
          Lista
        </Splitter.Panel>
        <Splitter.Panel data-testid="b" defaultSize={320} label="meio" maxSize={400} minSize={200}>
          Meio
        </Splitter.Panel>
        <Splitter.Panel data-testid="c" label="detalhe">
          Detalhe
        </Splitter.Panel>
      </Splitter>,
    );

    key('Enter');
    expect([basis('a'), basis('b'), basis('c')]).toEqual(['0px', '400px', '600px']);
    key('Enter');
    expect([basis('a'), basis('b'), basis('c')]).toEqual(['200px', '320px', '480px']);
  });

  it('depois de recolher arrastando aos poucos, Enter volta ao tamanho de antes do arrasto', () => {
    render(<Demo first={{ collapsible: true, defaultSize: 200 }} />);
    fireEvent.pointerDown(separator(), { button: 0, clientX: 200, pointerId: 1 });
    [120, 60, 1, 0].forEach((clientX) => fireEvent.pointerMove(separator(), { clientX, pointerId: 1 }));
    release(separator());
    expect(basis('a')).toBe('0px');
    key('Enter');
    expect(basis('a')).toBe('200px');
  });

  it('recolhido pelo produto, Enter volta ao último tamanho aberto', () => {
    const change = vi.fn();
    const panel = { collapsible: true, defaultSize: 200 };
    const { rerender } = render(<Demo first={panel} onSizesChange={change} sizes={[350]} />);
    rerender(<Demo first={panel} onSizesChange={change} sizes={[0]} />);
    key('Enter');
    expect(change).toHaveBeenLastCalledWith([350, '100%']);
  });

  it('outro dedo não encerra o arrasto, e a ref do painel não é refeita', () => {
    const commit = vi.fn();
    const ref = vi.fn();
    render(<Demo first={{ ref }} onSizesCommit={commit} />);
    drag(separator(), 100, 110);
    fireEvent.pointerUp(separator(), { pointerId: 2 });
    expect(commit).not.toHaveBeenCalled();
    fireEvent.pointerMove(separator(), { clientX: 130, pointerId: 1 });
    release(separator());
    expect(commit).toHaveBeenCalledExactlyOnceWith([130, '100%']);
    expect(ref).toHaveBeenCalledTimes(1);
  });

  it('desconta o respiro da raiz', () => {
    render(<Demo style={{ paddingLeft: 24, paddingRight: 24 }} />);
    expect(basis('b')).toBe('252px');
  });

  it('painéis condicionais e fragmentos não remontam os outros', () => {
    function Composed({ extra }: { extra: boolean }) {
      return (
        <Splitter>
          {extra && <Splitter.Panel label="extra">Extra</Splitter.Panel>}
          <>
            <Splitter.Panel label="lista">
              <input aria-label="Busca" />
            </Splitter.Panel>
            {null}
          </>
          <Splitter.Panel label="detalhe">Detalhe</Splitter.Panel>
        </Splitter>
      );
    }

    const { rerender } = render(<Composed extra={false} />);
    const input = screen.getByRole('textbox');
    expect(screen.getAllByRole('separator')).toHaveLength(1);
    rerender(<Composed extra />);
    expect(screen.getAllByRole('separator')).toHaveLength(2);
    expect(screen.getByRole('textbox')).toBe(input);
    rerender(<Composed extra={false} />);
    expect(screen.getByRole('textbox')).toBe(input);
  });

  it('avisa o filho que não é painel', () => {
    esperarAviso(/Splitter\.Panel/);
    render(
      <Splitter>
        <Splitter.Panel label="lista" />
        <p>solto</p>
        <Splitter.Panel label="detalhe" />
      </Splitter>,
    );

    expect(screen.queryByText('solto')).toBeNull();
  });

  it('no aninhado, o interno não mexe no externo', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <Splitter onSizesChange={outer}>
        <Splitter.Panel label="fora">Fora</Splitter.Panel>
        <Splitter.Panel label="meio">
          <Splitter orientation="vertical" onSizesChange={inner}>
            <Splitter.Panel label="editor">Editor</Splitter.Panel>
            <Splitter.Panel label="registro">Registro</Splitter.Panel>
          </Splitter>
        </Splitter.Panel>
      </Splitter>,
    );
    const handle = separator('Redimensionar editor');

    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    drag(handle, 0, 20, 'clientY');
    release(handle);
    fireEvent.doubleClick(handle);

    expect(inner).toHaveBeenCalled();
    expect(outer).not.toHaveBeenCalled();
  });

  it('dentro de um Dialog, o Esc do arrasto não fecha o diálogo; fora dele, fecha', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog onOpenChange={onOpenChange} open title="Painéis">
        <Demo />
      </Dialog>,
    );
    const handle = separator();

    drag(handle, 100, 150);
    fireEvent.keyDown(handle, { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(handle, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('a primeira pintura no servidor reparte px e % pelo flex', () => {
    const markup = renderToString(
      <Splitter>
        <Splitter.Panel defaultSize={140} label="lista" minSize={100} />
        <Splitter.Panel defaultSize="30%" label="detalhe" />
        <Splitter.Panel collapsible defaultSize={0} label="apoio" />
      </Splitter>,
    );

    expect(markup).toContain('flex:0 1 140px;min-width:100px');
    expect(markup).toContain('flex:100 1 0px');
    expect(markup).toContain('flex:0 0 0');
    expect(markup).toContain('inert');
    expect(markup).not.toContain('NaN');
  });

  it('sem ResizeObserver e sem medida, não quebra', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    size.width = 0;
    render(<Demo />);

    key('ArrowRight');
    drag(separator(), 0, 50);
    expect(separator()).toHaveAttribute('aria-valuenow', '50');
  });

  it('em StrictMode, solta o observador ao desmontar', () => {
    const props: ComponentProps<typeof Demo> = { first: { collapsible: true } };
    const { unmount } = render(
      <StrictMode>
        <Demo {...props} />
      </StrictMode>,
    );

    key('Enter');
    key('Enter');
    expect(basis('a')).toBe('100px');
    drag(separator(), 0, 10);
    unmount();
    expect(observers.size).toBe(0);
  });
});
