import { StrictMode, useState, type ComponentProps } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { violacoesDeAcessibilidade } from '../../../test/conformidade/axe';
import { Dialog } from '../../overlays/Dialog';
import { SortableList } from './SortableList';
import styles from './SortableList.module.css';
import { locate, moveTreeItem } from './tree';
import type { SortableListItem, SortableListMove, SortableListProps, SortableListTreeProps } from './types';

const documento: SortableListItem[] = [
  { key: 'capa', title: 'Capa' },
  {
    key: 'intro',
    title: 'Introdução',
    children: [
      { key: 'objetivo', title: 'Objetivo', excerpt: 'O que se decide' },
      { key: 'escopo', title: 'Escopo' },
    ],
  },
  { key: 'anexo a.1', title: 'Anexo', children: [] },
];

type Props = Partial<ComponentProps<typeof Arvore>>;

function Arvore({
  inicial = documento,
  onMove,
  recusa,
  ...props
}: Partial<SortableListTreeProps> & { inicial?: readonly SortableListItem[]; recusa?: boolean }) {
  const [itens, setItens] = useState(inicial);

  return (
    <SortableList
      items={itens}
      label="Estrutura"
      {...props}
      onMove={(move) => {
        onMove?.(move);
        if (!recusa) {
          setItens((atuais) => moveTreeItem(atuais, move));
        }
      }}
    />
  );
}

const retirar = (itens: readonly SortableListItem[], chave: string): SortableListItem[] =>
  itens
    .filter((item) => item.key !== chave)
    .map((item) => (item.children ? { ...item, children: retirar(item.children, chave) } : item));

const linha = (nome: string) => screen.getByRole('row', { name: nome });
const alca = (nome: string) => screen.getByRole('button', { name: new RegExp(`^(Reordenar|Mover) ${nome}$`) });
const titulos = (grade = 'Estrutura') =>
  within(screen.getByRole('treegrid', { name: grade }))
    .queryAllByRole('row')
    .map((row) => document.getElementById(row.getAttribute('aria-labelledby') ?? '')?.textContent);
const avisos = () => screen.getAllByRole('status').map((node) => node.textContent);
const tecla = (nome: string, key: string, altKey = false) => {
  act(() => linha(nome).focus());
  fireEvent.keyDown(linha(nome), { altKey, key });
};

function renderiza(props: Props = {}) {
  return render(<Arvore {...props} />);
}

describe('moveTreeItem', () => {
  const mover = (key: string, targetKey: string | null, position: SortableListMove['position']) =>
    moveTreeItem(documento, { key, targetKey, position });

  it('move antes, depois, dentro e para o fim, sem mutar', () => {
    const copia = JSON.stringify(documento);

    expect(mover('escopo', 'capa', 'before').map((item) => item.key)).toEqual(['escopo', 'capa', 'intro', 'anexo a.1']);
    expect(mover('capa', 'escopo', 'after')[0].children?.map((item) => item.key)).toEqual([
      'objetivo',
      'escopo',
      'capa',
    ]);
    expect(mover('capa', 'anexo a.1', 'inside')[1].children?.map((item) => item.key)).toEqual(['capa']);
    expect(mover('capa', null, 'inside').map((item) => item.key)).toEqual(['intro', 'anexo a.1', 'capa']);
    expect(JSON.stringify(documento)).toBe(copia);
  });

  it('devolve a mesma referência no movimento impossível ou sem mudança', () => {
    expect(mover('intro', 'intro', 'inside')).toBe(documento);
    expect(mover('intro', 'escopo', 'inside')).toBe(documento);
    expect(mover('intro', 'nada', 'after')).toBe(documento);
    expect(mover('nada', 'capa', 'after')).toBe(documento);
    expect(mover('capa', 'intro', 'before')).toBe(documento);
    expect(mover('intro', 'capa', 'after')).toBe(documento);
    expect(mover('escopo', 'intro', 'inside')).toBe(documento);
    expect(mover('anexo a.1', null, 'inside')).toBe(documento);
  });
});

describe('SortableList em árvore', () => {
  it('é uma treegrid com nível, posição, abertura e uma parada de Tab, sem violações', async () => {
    const { container } = renderiza({ defaultSelectedKey: 'objetivo' });

    expect(screen.getByRole('treegrid', { name: 'Estrutura' })).toBeInTheDocument();
    expect(linha('Objetivo')).toHaveAttribute('aria-level', '2');
    expect(linha('Objetivo')).toHaveAttribute('aria-posinset', '1');
    expect(linha('Objetivo')).toHaveAttribute('aria-setsize', '2');
    expect(linha('Objetivo')).toHaveAccessibleDescription('O que se decide');
    expect(linha('Introdução')).toHaveAttribute('aria-expanded', 'true');
    expect(linha('Capa')).not.toHaveAttribute('aria-expanded');
    expect(linha('Anexo')).not.toHaveAttribute('aria-expanded');
    expect(screen.getAllByRole('row').filter((row) => row.tabIndex === 0)).toEqual([linha('Objetivo')]);
    expect(alca('Capa')).toHaveAttribute('tabindex', '-1');
    expect(await violacoesDeAcessibilidade(container)).toEqual([]);
  });

  it('level é ignorado', () => {
    renderiza({ inicial: [{ key: 'a', level: 4, title: 'A' }] });

    expect(linha('A')).toHaveAttribute('aria-level', '1');
    expect(linha('A').style.getPropertyValue('--tree-depth')).toBe('0');
  });

  it('teclado abre, fecha, vai ao pai e percorre os controles', () => {
    const onExpandedKeysChange = vi.fn();
    renderiza({ onExpandedKeysChange });

    tecla('Objetivo', 'ArrowLeft');
    expect(linha('Introdução')).toHaveFocus();

    fireEvent.keyDown(linha('Introdução'), { key: 'ArrowLeft' });
    expect(linha('Introdução')).toHaveAttribute('aria-expanded', 'false');
    expect(onExpandedKeysChange).toHaveBeenLastCalledWith(['anexo a.1']);

    fireEvent.keyDown(linha('Introdução'), { key: 'ArrowRight' });
    expect(linha('Objetivo')).toBeInTheDocument();
    expect(onExpandedKeysChange).toHaveBeenLastCalledWith(['anexo a.1', 'intro']);

    fireEvent.keyDown(linha('Introdução'), { key: 'ArrowRight' });
    expect(alca('Introdução')).toHaveFocus();

    tecla('Introdução', 'End');
    expect(linha('Anexo')).toHaveFocus();
    fireEvent.keyDown(linha('Anexo'), { key: 'ArrowUp' });
    expect(linha('Escopo')).toHaveFocus();
    expect(linha('Escopo')).toHaveAttribute('aria-selected', 'true');
  });

  it('defaultExpandedKeys e expandedKeys controlado', () => {
    const onExpandedKeysChange = vi.fn();
    const { unmount } = renderiza({ defaultExpandedKeys: [] });
    expect(titulos()).toEqual(['Capa', 'Introdução', 'Anexo']);
    unmount();

    renderiza({ expandedKeys: [], onExpandedKeysChange });
    fireEvent.click(screen.getByRole('button', { name: 'Expandir Introdução' }));

    expect(onExpandedKeysChange).toHaveBeenCalledWith(['intro']);
    expect(titulos()).toEqual(['Capa', 'Introdução', 'Anexo']);
  });

  it('recolher um pai com o foco dentro leva o foco ao pai, pela própria lista ou pelo produto', async () => {
    function Controlada({ abertas }: { abertas: string[] }) {
      return <SortableList expandedKeys={abertas} items={documento} label="Estrutura" onMove={vi.fn()} />;
    }
    const { rerender } = render(<Controlada abertas={['intro']} />);

    await act(async () => linha('Escopo').focus());
    rerender(<Controlada abertas={[]} />);

    expect(linha('Introdução')).toHaveFocus();
  });

  it.each([
    ['ArrowUp', 'Escopo', ['Capa', 'Introdução', 'Escopo', 'Objetivo', 'Anexo']],
    ['ArrowDown', 'Objetivo', ['Capa', 'Introdução', 'Escopo', 'Objetivo', 'Anexo']],
    ['ArrowRight', 'Escopo', ['Capa', 'Introdução', 'Objetivo', 'Escopo', 'Anexo']],
    ['ArrowLeft', 'Objetivo', ['Capa', 'Introdução', 'Escopo', 'Objetivo', 'Anexo']],
  ])('Alt+%s move %s e mantém o foco', (key, nome, ordem) => {
    renderiza();

    tecla(nome, key, true);

    expect(titulos()).toEqual(ordem);
    expect(linha(nome)).toHaveFocus();
  });

  it('anuncia o lugar novo', () => {
    const onMove = vi.fn();
    renderiza({ onMove });

    tecla('Escopo', 'ArrowRight', true);

    expect(onMove).toHaveBeenCalledWith({ key: 'escopo', targetKey: 'objetivo', position: 'inside' });
    expect(avisos()).toContain('Escopo movido para dentro de Objetivo. Nível 3, posição 1 de 1.');
    expect(linha('Objetivo')).toHaveAttribute('aria-expanded', 'true');
  });

  it('movimento inválido ou recusado por canDrop não chega ao onMove', () => {
    const onMove = vi.fn();
    renderiza({ onMove, canDrop: (move) => move.position !== 'inside' });

    tecla('Capa', 'ArrowUp', true);
    tecla('Escopo', 'ArrowRight', true);

    expect(onMove).not.toHaveBeenCalled();
    expect(avisos()).toContain('Não é possível mover Escopo para esse lugar.');
  });

  it('recusado pelo produto, mantém o foco e não anuncia movimento', () => {
    const onMove = vi.fn();
    renderiza({ onMove, recusa: true });

    tecla('Escopo', 'ArrowUp', true);

    expect(onMove).toHaveBeenCalled();
    expect(linha('Escopo')).toHaveFocus();
    expect(avisos()).toEqual(['']);
  });

  it('moveTreeItem não é necessário na lista plana: sem onMove, segue grid com onReorder', () => {
    render(<SortableList items={documento} label="Estrutura" onReorder={vi.fn()} />);

    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Recolher Introdução' })).toBeNull();
  });

  it('o menu lista só destinos válidos e move; Enter na alça abre', () => {
    const onMove = vi.fn();
    renderiza({
      moveMenu: true,
      onMove,
      canDrop: (move) => move.targetKey !== 'anexo a.1' || move.position !== 'inside',
    });

    fireEvent.click(alca('Objetivo'));
    const menu = screen.getByRole('menu', { name: 'Mover Objetivo' });
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Mover para baixo', 'Mover para dentro de', 'Mover para fora de Introdução']);

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Mover para fora de Introdução' }));

    expect(onMove).toHaveBeenCalledWith({ key: 'objetivo', targetKey: 'intro', position: 'after' });
    expect(titulos()).toEqual(['Capa', 'Introdução', 'Escopo', 'Objetivo', 'Anexo']);
    expect(linha('Objetivo')).toHaveFocus();
    expect(avisos()).toContain('Objetivo movido para fora. Nível 1, posição 3 de 4.');
  });

  it('menu sem destino explica o vazio', () => {
    renderiza({ moveMenu: true, canDrop: () => false });

    fireEvent.click(alca('Capa'));

    expect(screen.getByRole('menuitem', { name: 'Nenhum destino disponível' })).toHaveFocus();
  });

  it('labels trocam os textos', () => {
    renderiza({ moveMenu: true, labels: { move: (t) => `Move ${t}`, up: 'Move up' } });

    fireEvent.click(screen.getByRole('button', { name: 'Move Escopo' }));

    expect(screen.getByRole('menuitem', { name: 'Move up' })).toBeInTheDocument();
  });

  it('dentro de um Dialog, o Esc do menu não fecha o diálogo', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog onOpenChange={onOpenChange} open title="Ordem">
        <Arvore moveMenu />
      </Dialog>,
    );

    fireEvent.click(alca('Capa'));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

    expect(screen.queryByRole('menu')).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('renderiza no servidor e em StrictMode sem erro', () => {
    expect(renderToString(<Arvore group="g" moveMenu />)).toContain('treegrid');
    render(
      <StrictMode>
        <Arvore group="g" />
      </StrictMode>,
    );
  });
});

describe('SortableList em árvore, arrasto', () => {
  let sob: Element | null;
  let quadros: Map<number, FrameRequestCallback>;

  // Linhas de 40px empilhadas na ordem do documento, uma lista depois da outra.
  beforeEach(() => {
    sob = null;
    quadros = new Map();
    let id = 0;
    HTMLElement.prototype.setPointerCapture = vi.fn();
    HTMLElement.prototype.scrollBy = function (this: HTMLElement, opcoes?: unknown) {
      this.scrollTop += (opcoes as ScrollToOptions).top!;
    } as typeof HTMLElement.prototype.scrollBy;
    vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    document.elementFromPoint = () => sob;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((quadro) => {
      quadros.set(++id, quadro);
      return id;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((chave) => void quadros.delete(chave));
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const indice = [...document.querySelectorAll('[role="row"]')].indexOf(this);
      return { top: 40 * indice, bottom: 40 * indice + 40, height: 40, left: 0, right: 200, width: 200 } as DOMRect;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollBy');
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  function arrastar(nome: string, sobre: Element, fracao: number) {
    const puxador = alca(nome);
    const indice = [...document.querySelectorAll('[role="row"]')].indexOf(sobre);
    fireEvent.pointerDown(puxador, { button: 0, clientY: -20, pointerId: 1 });
    sob = sobre;
    fireEvent.pointerMove(puxador, { clientY: 40 * indice + 40 * fracao, pointerId: 1 });
    return puxador;
  }

  const soltar = (puxador: Element) => {
    fireEvent.pointerUp(puxador, { pointerId: 1 });
    fireEvent.click(puxador, { detail: 1 });
  };

  it.each([
    [0.1, 'before', 'Antes', styles.dropBefore],
    [0.5, 'inside', 'Dentro de Capa', styles.dropInside],
    [0.9, 'after', 'Depois', styles.dropAfter],
  ])('na faixa %s solta %s, com indicador em texto', (fracao, position, texto, classe) => {
    const onMove = vi.fn();
    renderiza({ onMove });

    const puxador = arrastar('Escopo', linha('Capa'), fracao);
    expect(linha('Capa')).toHaveClass(classe);
    expect(linha('Capa')).toHaveTextContent(texto);
    expect(linha('Escopo')).toHaveClass(styles.dragging);
    soltar(puxador);

    expect(onMove).toHaveBeenCalledWith({ key: 'escopo', targetKey: 'capa', position });
  });

  it('recusa o descendente, ignora o segundo dedo, e Esc cancela sem fechar o Dialog', () => {
    const onMove = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Dialog onOpenChange={onOpenChange} open title="Ordem">
        <Arvore onMove={onMove} />
      </Dialog>,
    );

    const puxador = arrastar('Introdução', linha('Escopo'), 0.5);
    expect(linha('Escopo')).toHaveClass(styles.refused);
    expect(linha('Escopo')).toHaveTextContent('Não aceita');
    soltar(puxador);
    expect(onMove).not.toHaveBeenCalled();

    arrastar('Capa', linha('Escopo'), 0.9);
    fireEvent.pointerUp(alca('Capa'), { pointerId: 2 });
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.keyDown(puxador, { key: 'Escape' });
    soltar(alca('Capa'));

    expect(onMove).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(document.querySelector(`.${styles.dropAfter}, .${styles.refused}`)).toBeNull();
  });

  it('clique sem arrastar abre o menu; arrastar não abre', () => {
    renderiza({ moveMenu: true });

    soltar(arrastar('Escopo', linha('Capa'), 0.1));
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.pointerDown(alca('Capa'), { button: 0, pointerId: 1 });
    soltar(alca('Capa'));
    expect(screen.getByRole('menu', { name: 'Mover Capa' })).toBeInTheDocument();
  });

  it('abre o pai recolhido depois de 600ms sobre ele', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onExpandedKeysChange = vi.fn();
    renderiza({ defaultExpandedKeys: [], onExpandedKeysChange });

    arrastar('Capa', linha('Introdução'), 0.5);
    act(() => vi.advanceTimersByTime(599));
    expect(onExpandedKeysChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));

    expect(onExpandedKeysChange).toHaveBeenCalledWith(['intro']);
    expect(linha('Objetivo')).toBeInTheDocument();
  });

  it('o item arrastado que sai dos itens, a perda de foco da aba e a desmontagem encerram o arrasto', () => {
    const onMove = vi.fn();
    const { rerender, unmount } = render(<SortableList items={documento} label="Estrutura" onMove={onMove} />);

    arrastar('Capa', linha('Escopo'), 0.9);
    rerender(<SortableList items={documento.slice(1)} label="Estrutura" onMove={onMove} />);
    expect(quadros.size).toBe(0);
    expect(document.querySelector(`.${styles.dropAfter}`)).toBeNull();

    arrastar('Introdução', linha('Anexo'), 0.9);
    expect(quadros.size).toBe(1);
    fireEvent.blur(window);
    expect(quadros.size).toBe(0);

    arrastar('Introdução', linha('Anexo'), 0.9);
    unmount();
    expect(quadros.size).toBe(0);
    expect(onMove).not.toHaveBeenCalled();
  });

  it.each([
    [true, 8],
    [false, 0],
  ])('autoScroll %s rola o contêiner perto da borda', (autoScroll, esperado) => {
    render(
      <div data-testid="caixa" style={{ overflowY: 'auto' }}>
        <Arvore autoScroll={autoScroll} />
      </div>,
    );
    const caixa = screen.getByTestId('caixa');
    Object.defineProperties(caixa, { scrollHeight: { value: 500 }, clientHeight: { value: 100 } });
    caixa.getBoundingClientRect = () => ({ top: 0, bottom: 100 }) as DOMRect;
    const puxador = alca('Capa');

    fireEvent.pointerDown(puxador, { button: 0, clientY: 0, pointerId: 1 });
    sob = linha('Objetivo');
    fireEvent.pointerMove(puxador, { clientY: 90, pointerId: 1 });
    act(() => [...quadros.values()].forEach((quadro) => quadro(0)));

    expect(caixa.scrollTop).toBe(esperado);
    fireEvent.pointerCancel(puxador, { pointerId: 1 });
  });

  const quadro = () => act(() => [...quadros.values()].forEach((chamada) => chamada(0)));

  it('o pai recolhido pelo produto durante o gesto não prende o arrasto', () => {
    const onMove = vi.fn();
    const arvore = (abertas: string[]) => (
      <SortableList expandedKeys={abertas} items={documento} label="Estrutura" onMove={onMove} />
    );
    const { rerender } = render(arvore(['intro']));
    const grade = screen.getByRole('treegrid');

    const puxador = arrastar('Escopo', linha('Capa'), 0.1);
    rerender(arvore([]));
    expect(puxador).not.toBeInTheDocument();
    fireEvent(document, new PointerEvent('lostpointercapture', { pointerId: 1 }));
    expect(vi.mocked(HTMLElement.prototype.setPointerCapture).mock.contexts.at(-1)).toBe(grade);

    sob = linha('Anexo');
    fireEvent.pointerMove(grade, { clientY: 40 * 2 + 20, pointerId: 1 });
    fireEvent.pointerUp(grade, { pointerId: 1 });

    expect(onMove).toHaveBeenCalledExactlyOnceWith({ key: 'escopo', targetKey: 'anexo a.1', position: 'inside' });
    expect(quadros.size).toBe(0);
    expect(document.querySelector(`.${styles.dropInside}`)).toBeNull();
  });

  it('a captura que não se recupera encerra o arrasto', () => {
    renderiza();
    const puxador = arrastar('Escopo', linha('Capa'), 0.1);
    vi.mocked(HTMLElement.prototype.setPointerCapture).mockImplementation(() => {
      throw new DOMException('', 'NotFoundError');
    });

    fireEvent(puxador, new PointerEvent('lostpointercapture', { bubbles: true, pointerId: 1 }));

    expect(quadros.size).toBe(0);
    expect(linha('Escopo')).not.toHaveClass(styles.dragging);
  });

  it.each(['body', 'camada fixa', 'html travado'])('a rolagem da página no arrasto: %s', (caso) => {
    render(
      <div style={{ position: caso === 'camada fixa' ? 'fixed' : undefined }}>
        <Arvore />
      </div>,
    );
    document.documentElement.style.overflowY = caso === 'html travado' ? 'hidden' : '';

    const puxador = arrastar('Capa', linha('Objetivo'), 0.5);
    fireEvent.pointerMove(puxador, { clientY: window.innerHeight - 5, pointerId: 1 });
    quadro();
    document.documentElement.style.overflowY = '';

    if (caso === 'body') {
      expect(window.scrollBy).toHaveBeenCalledWith({ top: 8, behavior: 'instant' });
    } else {
      expect(window.scrollBy).not.toHaveBeenCalled();
    }
  });

  it('com o contêiner interno no fim, rola o de fora', () => {
    render(
      <div data-testid="fora" style={{ overflowY: 'auto' }}>
        <div data-testid="dentro" style={{ overflowY: 'auto' }}>
          <Arvore />
        </div>
      </div>,
    );
    const [fora, dentro] = ['fora', 'dentro'].map((nome) => {
      const caixa = screen.getByTestId(nome);
      Object.defineProperties(caixa, { scrollHeight: { value: 500 }, clientHeight: { value: 100 } });
      caixa.getBoundingClientRect = () => ({ top: 0, bottom: 100 }) as DOMRect;
      return caixa;
    });
    dentro.scrollBy = vi.fn();

    const puxador = arrastar('Capa', linha('Objetivo'), 0.5);
    fireEvent.pointerMove(puxador, { clientY: 90, pointerId: 1 });
    quadro();

    expect(dentro.scrollBy).toHaveBeenCalled();
    expect(fora.scrollTop).toBe(8);
  });

  it('com o ponteiro parado, o destino acompanha o que passa embaixo dele', () => {
    const onMove = vi.fn();
    renderiza({ onMove });

    const puxador = arrastar('Capa', linha('Objetivo'), 0.5);
    sob = linha('Escopo');
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue({ top: 80, height: 40 } as DOMRect);
    quadro();
    soltar(puxador);

    expect(onMove).toHaveBeenCalledWith({ key: 'capa', targetKey: 'escopo', position: 'inside' });
  });

  it('logo abaixo da última linha solta no fim da raiz, com o indicador no nível dela', () => {
    const onMove = vi.fn();
    renderiza({ inicial: documento.slice(0, 2), onMove });
    document.elementFromPoint = (_x, y) => (y < 160 ? linha('Escopo') : document.body);

    const puxador = arrastar('Capa', linha('Escopo'), 0.9);
    expect(linha('Escopo')).toHaveClass(styles.dropAfter);
    expect(linha('Escopo').style.getPropertyValue('--tree-mark-depth')).toBe('1');

    fireEvent.pointerMove(puxador, { clientX: 50, clientY: 200, pointerId: 1 });
    expect(document.querySelector(`.${styles.dropAfter}`)).toBeNull();

    fireEvent.pointerMove(puxador, { clientX: 50, clientY: 170, pointerId: 1 });
    expect(linha('Escopo')).toHaveClass(styles.dropAfter);
    expect(linha('Escopo').style.getPropertyValue('--tree-mark-depth')).toBe('0');
    soltar(puxador);

    expect(onMove).toHaveBeenCalledWith({ key: 'capa', targetKey: 'intro', position: 'after' });
    expect(titulos()).toEqual(['Introdução', 'Objetivo', 'Escopo', 'Capa']);
  });

  describe('grupo', () => {
    const inicio = { a: documento, b: [] as readonly SortableListItem[] };

    function Duas({
      grupoB = 'g',
      onMoveA,
      onMoveB,
      canDropB,
      recusa,
      semB,
    }: {
      semB?: boolean;
      grupoB?: string;
      onMoveA?: (move: SortableListMove) => void;
      onMoveB?: (move: SortableListMove) => void;
      canDropB?: () => boolean;
      recusa?: boolean;
    }) {
      const [listas, setListas] = useState(inicio);
      const aplica = (move: SortableListMove) => {
        if (recusa) {
          return;
        }
        setListas((atual) => {
          const de = move.from as 'a' | 'b';
          const para = move.to as 'a' | 'b';
          const { item } = locate(atual[de], move.key)!;
          const proximo = { ...atual, [de]: retirar(atual[de], move.key) };
          return { ...proximo, [para]: moveTreeItem([...proximo[para], item], move) };
        });
      };

      return (
        <>
          <SortableList
            group="g"
            items={listas.a}
            label="Estrutura"
            listId="a"
            onMove={(move) => {
              onMoveA?.(move);
              aplica(move);
            }}
          />
          {!semB && (
            <SortableList
              canDrop={canDropB}
              group={grupoB}
              items={listas.b}
              label="Rascunhos"
              listId="b"
              onMove={(move) => {
                onMoveB?.(move);
                aplica(move);
              }}
            />
          )}
        </>
      );
    }

    const vazia = () => within(screen.getByRole('treegrid', { name: 'Rascunhos' })).getByRole('row');

    it('arrasta para a lista vazia: onMove é o do destino, com from e to, e o foco vai junto', () => {
      const onMoveA = vi.fn();
      const onMoveB = vi.fn();
      render(<Duas onMoveA={onMoveA} onMoveB={onMoveB} />);
      expect(vazia()).toHaveTextContent('Lista vazia: solte um item aqui.');

      const puxador = arrastar('Capa', vazia(), 0.5);
      expect(vazia()).toHaveClass(styles.dropInside);
      soltar(puxador);

      expect(onMoveA).not.toHaveBeenCalled();
      expect(onMoveB).toHaveBeenCalledWith({ key: 'capa', targetKey: null, position: 'inside', from: 'a', to: 'b' });
      expect(titulos('Rascunhos')).toEqual(['Capa']);
      expect(linha('Capa')).toHaveFocus();
      expect(avisos()).toContain('Capa movido para a lista Rascunhos. Nível 1, posição 1 de 1.');
    });

    it('o menu oferece a outra lista, ligado por padrão, e valida com o canDrop dela', () => {
      const onMoveB = vi.fn();
      const { unmount } = render(<Duas onMoveB={onMoveB} />);
      fireEvent.click(screen.getByRole('button', { name: 'Mover Capa' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para a lista Rascunhos' }));
      expect(onMoveB).toHaveBeenCalled();
      expect(linha('Capa')).toHaveFocus();
      unmount();

      render(<Duas canDropB={() => false} />);
      fireEvent.click(screen.getByRole('button', { name: 'Mover Capa' }));
      expect(screen.queryByRole('menuitem', { name: /lista Rascunhos/ })).toBeNull();
    });

    it('o submenu separa os destinos por lista, e o anúncio entre listas não fala em sair do pai', () => {
      render(<Duas />);
      soltar(arrastar('Capa', vazia(), 0.5));

      fireEvent.click(screen.getByRole('button', { name: 'Mover Objetivo' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para dentro de' }));
      expect(within(screen.getByRole('group', { name: 'Rascunhos' })).getAllByRole('menuitem')).toHaveLength(1);
      expect(within(screen.getByRole('group', { name: 'Estrutura' })).getAllByRole('menuitem')).toHaveLength(3);

      fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para a lista Rascunhos' }));
      expect(avisos()).toContain('Objetivo movido para a lista Rascunhos. Nível 1, posição 2 de 2.');
      expect(linha('Objetivo')).toHaveFocus();
    });

    it('a lista de destino que saiu da tela não recebe o item, pelo arrasto nem pelo menu', () => {
      const onMoveB = vi.fn();
      const { rerender } = render(<Duas onMoveB={onMoveB} />);
      const puxador = arrastar('Capa', vazia(), 0.5);
      rerender(<Duas onMoveB={onMoveB} semB />);
      soltar(puxador);

      rerender(<Duas onMoveB={onMoveB} />);
      fireEvent.click(screen.getByRole('button', { name: 'Mover Capa' }));
      rerender(<Duas onMoveB={onMoveB} semB />);
      fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para a lista Rascunhos' }));

      expect(onMoveB).not.toHaveBeenCalled();
      expect(avisos()).toContain('Não é possível mover Capa para esse lugar.');
    });

    it('recusado pelo produto, o item fica onde está, sem anúncio', () => {
      render(<Duas recusa />);

      soltar(arrastar('Capa', vazia(), 0.5));

      expect(titulos()).toContain('Capa');
      expect(avisos()).toEqual(['', '']);
    });

    it('grupos diferentes não se misturam, e a lista desmontada sai do grupo', () => {
      const onMoveB = vi.fn();
      const { unmount } = render(<Duas grupoB="outro" onMoveB={onMoveB} />);
      soltar(arrastar('Capa', vazia(), 0.5));
      expect(onMoveB).not.toHaveBeenCalled();
      unmount();

      render(<SortableList group="g" items={documento} label="Estrutura" onMove={vi.fn()} />);
      fireEvent.click(alca('Capa'));
      expect(screen.queryByRole('menuitem', { name: /lista/ })).toBeNull();
    });
  });
});

describe('SortableList em árvore, foco e anúncio', () => {
  const arvore = (items: readonly SortableListItem[], extra?: Partial<SortableListTreeProps>) => (
    <SortableList items={items} label="Estrutura" onMove={vi.fn()} {...extra} />
  );
  const novo: SortableListItem = { key: 'novo', title: 'Novo' };

  it('recusado pelo produto, a mudança de outro item não é anunciada nem leva o foco', () => {
    const { rerender } = render(arvore(documento));
    tecla('Anexo', 'ArrowUp', true);
    act(() => linha('Capa').focus());

    rerender(arvore([novo, ...documento]));
    rerender(arvore(documento));
    rerender(arvore(documento.slice(0, 1).concat(documento.slice(2))));

    expect(avisos()).toEqual(['']);
    expect(linha('Capa')).toHaveFocus();
  });

  it('aplicado depois, junto de outra mudança, anuncia e não tira o foco de outra linha', () => {
    const { rerender } = render(arvore(documento));
    tecla('Anexo', 'ArrowUp', true);
    act(() => linha('Capa').focus());

    rerender(arvore([novo, ...documento]));
    rerender(arvore([novo, ...moveTreeItem(documento, { key: 'anexo a.1', targetKey: 'intro', position: 'before' })]));

    expect(avisos()).toEqual(['Anexo movido. Nível 1, posição 3 de 4.']);
    expect(linha('Capa')).toHaveFocus();
  });

  it('aplicado depois, mantém o foco no item que o tinha', () => {
    const { rerender } = render(arvore(documento));
    tecla('Anexo', 'ArrowUp', true);

    rerender(arvore(moveTreeItem(documento, { key: 'anexo a.1', targetKey: 'intro', position: 'before' })));

    expect(linha('Anexo')).toHaveFocus();
  });

  it('a mesma recusa é anunciada de novo', () => {
    render(arvore(documento));
    tecla('Capa', 'ArrowUp', true);
    const texto = screen.getByRole('status').firstChild;
    fireEvent.keyDown(linha('Capa'), { altKey: true, key: 'ArrowUp' });

    expect(screen.getByRole('status')).toHaveTextContent('Não é possível mover Capa para esse lugar.');
    expect(screen.getByRole('status').firstChild).not.toBe(texto);
  });

  it('a seta de abrir devolve o foco à linha', () => {
    render(arvore(documento));
    fireEvent.click(screen.getByRole('button', { name: 'Recolher Introdução' }));

    expect(linha('Introdução')).toHaveFocus();
    fireEvent.keyDown(linha('Introdução'), { key: 'ArrowDown' });
    expect(linha('Anexo')).toHaveFocus();
  });

  it('a linha removida com o foco o passa à próxima irmã, à anterior, ao pai e à primeira', () => {
    const filhos = (...chaves: string[]) => [
      documento[0],
      { ...documento[1], children: documento[1].children!.filter(({ key }) => chaves.includes(key)) },
      documento[2],
    ];
    const { rerender } = render(arvore(filhos('objetivo', 'escopo')));

    act(() => linha('Objetivo').focus());
    rerender(arvore(filhos('escopo')));
    expect(linha('Escopo')).toHaveFocus();

    rerender(arvore(filhos('objetivo', 'escopo')));
    act(() => alca('Escopo').focus());
    rerender(arvore(filhos('objetivo')));
    expect(linha('Objetivo')).toHaveFocus();

    rerender(arvore(filhos()));
    expect(linha('Introdução')).toHaveFocus();

    rerender(arvore([novo]));
    expect(linha('Novo')).toHaveFocus();
  });

  it('a linha removida sem o foco, ou com ele já levado a outro lugar, não o puxa', () => {
    const { rerender } = render(
      <>
        {arvore(documento)}
        <button type="button">Fora</button>
      </>,
    );
    act(() => linha('Capa').focus());
    act(() => screen.getByRole('button', { name: 'Fora' }).focus());
    rerender(
      <>
        {arvore(documento.slice(1))}
        <button type="button">Fora</button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Fora' })).toHaveFocus();

    act(() => screen.getByRole('button', { name: 'Fora' }).blur());
    rerender(arvore(documento.slice(2)));
    expect(document.body).toHaveFocus();
  });
});

describe('SortableList, tipos', () => {
  it('ComponentProps segue sendo o da lista plana, e um invólucro aceita os dois modos', () => {
    interface Plana extends ComponentProps<typeof SortableList> {
      extra?: string;
    }
    const Menos = (props: Omit<ComponentProps<typeof SortableList>, 'label'>) => <SortableList {...props} label="A" />;
    const Ambas = (props: SortableListProps | SortableListTreeProps) => <SortableList {...props} />;

    expectTypeOf<Plana['onReorder']>().toEqualTypeOf<(fromIndex: number, toIndex: number) => void>();
    // @ts-expect-error sem onReorder nem onMove
    expect(<SortableList items={[]} label="A" />).toBeTruthy();

    render(
      <>
        <Menos items={documento} onReorder={(de, para) => de + para} />
        <Ambas items={documento} label="B" onMove={(move) => move.key} />
        <Ambas items={documento} label="C" onReorder={vi.fn()} />
      </>,
    );
    expect(screen.getAllByRole('grid')).toHaveLength(2);
    expect(screen.getByRole('treegrid', { name: 'B' })).toBeInTheDocument();
  });
});

describe('SortableList plana com moveMenu', () => {
  it('o aperto que treme menos de 5px abre o menu, em qualquer metade da alça', () => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
    render(<SortableList items={documento} label="Estrutura" moveMenu onReorder={vi.fn()} />);
    const puxador = screen.getByRole('button', { name: 'Mover Capa' });

    fireEvent.pointerDown(puxador, { button: 0, clientY: 30, pointerId: 1 });
    fireEvent.pointerMove(puxador, { clientY: 34, pointerId: 1 });
    fireEvent.pointerUp(puxador, { pointerId: 1 });
    fireEvent.click(puxador, { detail: 1 });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.click(puxador);

    fireEvent.pointerDown(puxador, { button: 0, clientY: 30, pointerId: 1 });
    fireEvent.pointerMove(puxador, { clientY: 35, pointerId: 1 });
    fireEvent.pointerUp(puxador, { pointerId: 1 });
    fireEvent.click(puxador, { detail: 1 });
    expect(screen.queryByRole('menu')).toBeNull();
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
  });

  it('oferece subir, descer, início e fim pelo onReorder', () => {
    const onReorder = vi.fn();
    render(<SortableList items={documento} label="Estrutura" moveMenu onReorder={onReorder} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mover Capa' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Mover para baixo',
      'Mover para o fim',
    ]);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para o fim' }));

    expect(onReorder).toHaveBeenCalledWith(0, 2);
    expect(avisos()).toContain('Movido para a posição 3 de 3');
  });

  it('um item só explica o vazio', () => {
    render(<SortableList items={documento.slice(0, 1)} label="Estrutura" moveMenu onReorder={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mover Capa' }));

    expect(screen.getByRole('menuitem', { name: 'Nenhum destino disponível' })).toBeInTheDocument();
  });
});

describe('SortableList em árvore, produto que aplica depois', () => {
  it('anuncia quando o item muda de lugar, sem tirar o foco de onde ele está', () => {
    const { rerender } = render(
      <>
        <SortableList items={documento} label="Estrutura" onMove={vi.fn()} />
        <button type="button">Fora</button>
      </>,
    );
    tecla('Escopo', 'ArrowUp', true);
    act(() => screen.getByRole('button', { name: 'Fora' }).focus());

    rerender(
      <>
        <SortableList
          items={moveTreeItem(documento, { key: 'escopo', targetKey: 'objetivo', position: 'before' })}
          label="Estrutura"
          onMove={vi.fn()}
        />
        <button type="button">Fora</button>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Fora' })).toHaveFocus();
    expect(avisos()).toContain('Escopo movido. Nível 2, posição 1 de 2, em Introdução.');
  });

  it('entre listas, o foco segue o item mesmo depois de andar pelos controles da linha dele', () => {
    const tela = (a: readonly SortableListItem[], b: readonly SortableListItem[]) => (
      <>
        <SortableList group="g" items={a} label="Estrutura" listId="a" onMove={vi.fn()} />
        <SortableList group="g" items={b} label="Rascunhos" listId="b" onMove={vi.fn()} />
      </>
    );
    const { rerender } = render(tela(documento, []));
    act(() => alca('Capa').focus());
    fireEvent.click(alca('Capa'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mover para a lista Rascunhos' }));
    act(() => alca('Capa').focus());
    act(() => linha('Capa').focus());

    const capa = documento.find((item) => item.key === 'capa')!;
    rerender(tela(retirar(documento, 'capa'), [capa]));

    expect(titulos('Rascunhos')).toEqual(['Capa']);
    expect(linha('Capa')).toHaveFocus();
  });
});
