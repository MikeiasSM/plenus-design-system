/* eslint-disable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- alvos de teste do menu de contexto */
import { createRef, StrictMode, useState, type ComponentProps } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { Dialog } from '../Dialog';
import { SidePanel } from '../SidePanel';
import { Table } from '../../data-display/Table';
import { ContextMenu } from './ContextMenu';
import { Menu, type MenuItem } from '../Menu';

const editar = vi.fn();
const itens: MenuItem[] = [
  { key: 'editar', label: 'Editar', onSelect: editar },
  { key: 'mover', label: 'Mover para', items: [{ key: 'arquivo', label: 'Arquivo' }] },
];

type Props = Partial<ComponentProps<typeof ContextMenu>>;

function montar(props: Props = {}) {
  return render(
    <ContextMenu items={itens} label="Ações" {...props}>
      <div data-testid="alvo" tabIndex={0}>
        <p>Projeto</p>
        <input aria-label="Nome" />
        <a href="#x">Abrir</a>
        <button type="button">Mais</button>
      </div>
    </ContextMenu>,
  );
}

const direito = (elemento: Element, extra: object = {}) =>
  fireEvent.contextMenu(elemento, { button: 2, clientX: 40, clientY: 50, ...extra });
const menu = () => screen.queryByRole('menu', { name: 'Ações' });
const alvo = () => screen.getByTestId('alvo');
const toque = (elemento: Element, extra: object = {}) =>
  fireEvent.pointerDown(elemento, {
    pointerType: 'touch',
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: 10,
    clientY: 10,
    ...extra,
  });
const passar = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('ContextMenu', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.useRealTimers());

  it('abre no botão direito, nomeia o menu, foca o primeiro item e avisa a origem', () => {
    const aviso = vi.fn();
    montar({ onOpenChange: aviso });

    expect(direito(screen.getByText('Projeto'))).toBe(false);

    expect(menu()).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toHaveFocus();
    expect(aviso).toHaveBeenCalledWith(true, { source: 'pointer', target: screen.getByText('Projeto') });
    expect(alvo()).toHaveAttribute('data-context-open');
  });

  it.each([
    ['Shift+F10', { key: 'F10', shiftKey: true }],
    ['a tecla de menu', { key: 'ContextMenu' }],
  ])('abre com %s no canto inferior esquerdo do foco e devolve o foco com Esc', (_, tecla) => {
    const aviso = vi.fn();
    montar({ onOpenChange: aviso });
    const botao = screen.getByRole('button', { name: 'Mais' });
    botao.getBoundingClientRect = () => ({ left: 12, bottom: 34 }) as DOMRect;
    botao.focus();

    expect(fireEvent.keyDown(botao, tecla)).toBe(false);

    const ancora = document.querySelector<HTMLElement>('[aria-hidden="true"][style]');
    expect([ancora?.style.left, ancora?.style.top]).toEqual(['12px', '34px']);
    expect(aviso).toHaveBeenLastCalledWith(true, { source: 'keyboard', target: botao });

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    expect(menu()).not.toBeInTheDocument();
    expect(botao).toHaveFocus();
    expect(aviso.mock.calls).toHaveLength(2);
    expect(aviso).toHaveBeenLastCalledWith(false);
    expect(alvo()).not.toHaveAttribute('data-context-open');
  });

  it('trata o contextmenu sem ponteiro como teclado', () => {
    const aviso = vi.fn();
    montar({ onOpenChange: aviso });

    fireEvent.contextMenu(screen.getByText('Projeto'));

    expect(aviso.mock.calls[0][1].source).toBe('keyboard');
  });

  it('devolve o foco antes do onSelect, também depois do Tab', () => {
    montar();
    editar.mockImplementation(() => expect(alvo()).toHaveFocus());

    direito(screen.getByText('Projeto'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(editar).toHaveBeenCalledTimes(1);

    direito(screen.getByText('Projeto'));
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Tab' });
    expect(menu()).not.toBeInTheDocument();
    expect(alvo()).toHaveFocus();
  });

  it('usa o teclado do Menu no submenu', () => {
    montar();
    direito(screen.getByText('Projeto'));

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' });

    expect(screen.getByRole('menuitem', { name: 'Arquivo' })).toHaveFocus();
  });

  it('alvo sem nada focável não ganha tabindex, e o foco volta ao que o tinha', () => {
    render(
      <>
        <button type="button">Fora</button>
        <ContextMenu items={itens} label="Ações">
          <div data-testid="alvo">Texto</div>
        </ContextMenu>
      </>,
    );
    screen.getByRole('button').focus();

    direito(alvo());
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    expect(alvo()).not.toHaveAttribute('tabindex');
    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('reabre em outro ponto, avisando o fechamento antes', () => {
    const aviso = vi.fn();
    montar({ onOpenChange: aviso });
    direito(screen.getByText('Projeto'));

    fireEvent.pointerDown(alvo(), { button: 2, pointerType: 'mouse' });
    direito(alvo(), { clientX: 90 });

    expect(aviso.mock.calls.map(([aberto]) => aberto)).toEqual([true, false, true]);
    expect(screen.getAllByRole('menu')).toHaveLength(1);

    direito(alvo(), { clientX: 120 });
    expect(aviso.mock.calls.map(([aberto]) => aberto)).toEqual([true, false, true, false, true]);
  });

  it('fecha no clique fora e não abre o menu do navegador sobre o próprio menu', () => {
    const aviso = vi.fn();
    montar({ onOpenChange: aviso });
    direito(screen.getByText('Projeto'));

    expect(fireEvent.contextMenu(screen.getByRole('menuitem', { name: 'Editar' }), { button: 2 })).toBe(false);

    fireEvent.pointerDown(document.body, { button: 0, pointerType: 'mouse', pointerId: 1 });
    fireEvent.pointerUp(document.body, { button: 0, pointerType: 'mouse', pointerId: 1 });
    fireEvent.click(document.body, { button: 0 });

    expect(menu()).not.toBeInTheDocument();
    expect(aviso).toHaveBeenLastCalledWith(false);
  });

  it.each([
    ['campo', () => screen.getByRole('textbox')],
    ['link', () => screen.getByRole('link')],
  ])('deixa o menu do navegador sobre %s, a menos que native o tire', (_, elemento) => {
    const { unmount } = montar();
    expect(direito(elemento())).toBe(true);
    expect(menu()).not.toBeInTheDocument();
    unmount();

    montar({ native: [] });
    expect(direito(elemento())).toBe(false);
    expect(menu()).toBeInTheDocument();
  });

  it('pelo teclado, o campo fica com o menu do navegador e o link abre o de contexto', () => {
    montar();
    expect(fireEvent.keyDown(screen.getByRole('textbox'), { key: 'F10', shiftKey: true })).toBe(true);
    expect(menu()).not.toBeInTheDocument();
    expect(fireEvent.keyDown(screen.getByRole('link'), { key: 'F10', shiftKey: true })).toBe(false);
    expect(menu()).toBeInTheDocument();
  });

  it('deixa o menu do navegador com Shift e sobre a seleção', () => {
    montar();
    expect(direito(alvo(), { shiftKey: true })).toBe(true);

    const selecao = vi.spyOn(document, 'getSelection').mockReturnValue({
      isCollapsed: false,
      rangeCount: 1,
      getRangeAt: () => ({ getClientRects: () => [{ left: 0, right: 100, top: 0, bottom: 100 }] }),
    } as unknown as Selection);

    expect(direito(alvo())).toBe(true);
    expect(menu()).not.toBeInTheDocument();
    selecao.mockRestore();
  });

  it.each([null, [], [{ key: 'vazia', items: [] }]])('com items devolvendo %j, não intercepta', (lista) => {
    const aviso = vi.fn();
    montar({ items: () => lista, onOpenChange: aviso });

    expect(direito(alvo())).toBe(true);
    expect(menu()).not.toBeInTheDocument();
    expect(aviso).not.toHaveBeenCalled();
  });

  it('disabled não intercepta nada, e desligar com o menu aberto o fecha', () => {
    const aviso = vi.fn();
    const { rerender } = montar({ disabled: true, onOpenChange: aviso });
    expect(direito(alvo())).toBe(true);
    expect(fireEvent.keyDown(alvo(), { key: 'F10', shiftKey: true })).toBe(true);
    expect(alvo()).not.toHaveAttribute('data-context-longpress');

    const conteudo = (desligado: boolean) => (
      <ContextMenu disabled={desligado} items={itens} label="Ações" onOpenChange={aviso}>
        <div data-testid="alvo" tabIndex={0} />
      </ContextMenu>
    );
    rerender(conteudo(false));
    direito(alvo());
    rerender(conteudo(true));

    expect(menu()).not.toBeInTheDocument();
    expect(alvo()).not.toHaveAttribute('data-context-open');
    expect(aviso).toHaveBeenLastCalledWith(false);
  });

  it('mantém o ref e os manipuladores do filho, e o preventDefault dele impede a abertura', () => {
    const ref = createRef<HTMLDivElement>();
    const aoMenu = vi.fn((evento: React.MouseEvent) => evento.preventDefault());
    const aoTeclar = vi.fn();
    const aoApertar = vi.fn();
    render(
      <ContextMenu items={itens} label="Ações">
        <div
          data-testid="alvo"
          onContextMenu={aoMenu}
          onKeyDown={aoTeclar}
          onPointerDown={aoApertar}
          ref={ref}
          tabIndex={0}
        />
      </ContextMenu>,
    );

    direito(alvo());
    toque(alvo());
    fireEvent.keyDown(alvo(), { key: 'a' });

    expect(ref.current).toBe(alvo());
    expect([aoMenu, aoTeclar, aoApertar].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
    expect(menu()).not.toBeInTheDocument();
  });

  it('abre com o toque longo, no prazo, e engole só o clique de soltar', () => {
    vi.useFakeTimers();
    const aviso = vi.fn();
    const clique = vi.fn();
    render(
      <ContextMenu items={itens} label="Ações" longPressDelay={700} onOpenChange={aviso}>
        <div data-testid="alvo" onClick={clique} />
      </ContextMenu>,
    );

    toque(alvo(), { pointerType: 'pen' });
    passar(699);
    expect(menu()).not.toBeInTheDocument();
    passar(1);
    expect(menu()).toBeInTheDocument();
    expect(aviso).toHaveBeenCalledWith(true, { source: 'touch', target: alvo() });

    // O `contextmenu` do Android, depois de já aberto, não abre de novo.
    expect(direito(alvo())).toBe(false);
    expect(aviso).toHaveBeenCalledTimes(1);

    fireEvent.pointerUp(alvo(), { pointerId: 1 });
    fireEvent.click(alvo());
    expect(clique).not.toHaveBeenCalled();
    passar(50);
    fireEvent.click(alvo());
    expect(clique).toHaveBeenCalledTimes(1);
  });

  it('com o contextmenu do navegador antes do prazo, abre uma vez só, como toque', () => {
    vi.useFakeTimers();
    const aviso = vi.fn();
    montar({ onOpenChange: aviso });

    toque(alvo());
    direito(alvo());
    passar(600);

    expect(aviso).toHaveBeenCalledTimes(1);
    expect(aviso.mock.calls[0][1].source).toBe('touch');
  });

  it.each([
    ['o dedo anda mais de 10px', () => fireEvent.pointerMove(alvo(), { pointerId: 1, clientX: 30, clientY: 10 })],
    ['a página rola', () => fireEvent.scroll(document)],
    ['o dedo sai antes', () => fireEvent.pointerUp(alvo(), { pointerId: 1 })],
    ['o ponteiro é cancelado', () => fireEvent.pointerCancel(alvo(), { pointerId: 1 })],
    ['entra um segundo dedo', () => toque(alvo(), { pointerId: 2, isPrimary: false })],
  ])('desiste do toque longo quando %s', (_, acao) => {
    vi.useFakeTimers();
    montar();

    toque(alvo());
    acao();
    passar(600);

    expect(menu()).not.toBeInTheDocument();
  });

  it('conta o toque longo num botão de dentro, mas não num campo nem com o mouse', () => {
    vi.useFakeTimers();
    montar();

    toque(screen.getByRole('textbox'));
    passar(600);
    toque(alvo(), { pointerType: 'mouse' });
    passar(600);
    expect(menu()).not.toBeInTheDocument();

    toque(screen.getByRole('button'));
    passar(600);
    expect(menu()).toBeInTheDocument();
  });

  it('o mousedown que vem ao soltar o dedo não tira o foco do menu', () => {
    vi.useFakeTimers();
    montar();

    expect(fireEvent.mouseDown(alvo())).toBe(true);
    toque(alvo());
    passar(600);
    fireEvent.pointerUp(alvo(), { pointerId: 1 });
    expect(fireEvent.mouseDown(alvo())).toBe(false);

    passar(100);
    expect(fireEvent.mouseDown(alvo())).toBe(true);
  });

  it('o toque longo noutro ponto, com o menu aberto, o abre ali', () => {
    vi.useFakeTimers();
    const aviso = vi.fn();
    montar({ onOpenChange: aviso });

    toque(alvo());
    passar(600);
    fireEvent.pointerUp(alvo(), { pointerId: 1 });
    passar(100);
    aviso.mockClear();

    toque(screen.getByRole('button'), { clientX: 90, clientY: 90 });
    passar(600);

    expect(menu()).toBeInTheDocument();
    expect(aviso).toHaveBeenLastCalledWith(true, { source: 'touch', target: screen.getByRole('button') });
  });

  it('o toque longo usa os itens de agora, mudados pelo próprio toque', () => {
    vi.useFakeTimers();

    function Produto() {
      const [nome, setNome] = useState('Antes');
      return (
        <ContextMenu items={() => [{ key: 'a', label: nome }]} label="Ações">
          <div data-testid="alvo" onPointerDown={() => setNome('Depois')} />
        </ContextMenu>
      );
    }

    render(<Produto />);
    toque(alvo());
    passar(600);

    expect(screen.getByRole('menuitem', { name: 'Depois' })).toBeInTheDocument();
  });

  it('pelo teclado, o ponto fica na parte à vista do elemento', () => {
    montar();
    alvo().getBoundingClientRect = () => ({ left: -40, bottom: 9000 }) as DOMRect;
    alvo().focus();
    fireEvent.keyDown(alvo(), { key: 'ContextMenu' });

    const ancora = document.querySelector<HTMLElement>('[aria-hidden="true"][style]');
    expect([ancora?.style.left, ancora?.style.top]).toEqual(['0px', `${window.innerHeight}px`]);
  });

  it('a rolagem da página não conta como recorte do alvo', () => {
    montar();
    const pagina = document.documentElement;
    pagina.style.overflow = 'hidden';
    pagina.getBoundingClientRect = () => ({ bottom: -900, left: 0, right: 0, top: -1700 }) as DOMRect;
    alvo().getBoundingClientRect = () => ({ left: 12, bottom: 380 }) as DOMRect;
    alvo().focus();
    fireEvent.keyDown(alvo(), { key: 'ContextMenu' });

    const ancora = document.querySelector<HTMLElement>('[aria-hidden="true"][style]');
    expect([ancora?.style.left, ancora?.style.top]).toEqual(['12px', '380px']);
    pagina.style.overflow = '';
    Reflect.deleteProperty(pagina, 'getBoundingClientRect');
  });

  it('sem foco anterior, devolve ao primeiro focável do alvo', () => {
    render(
      <ContextMenu items={itens} label="Ações">
        <div data-testid="alvo">
          <p>Projeto</p>
          <input name="id" type="hidden" />
          <button type="button">Mais</button>
        </div>
      </ContextMenu>,
    );

    direito(screen.getByText('Projeto'));
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    expect(screen.getByRole('button', { name: 'Mais' })).toHaveFocus();
  });

  it('clicar com o direito noutro menu de contexto guarda o foco de antes do primeiro', () => {
    render(
      <>
        <button type="button">Fora</button>
        {['Um', 'Dois'].map((nome) => (
          <ContextMenu items={itens} key={nome} label={nome}>
            <p>{`alvo ${nome}`}</p>
          </ContextMenu>
        ))}
      </>,
    );
    const fora = screen.getByRole('button', { name: 'Fora' });
    fora.focus();

    for (const nome of ['Um', 'Dois']) {
      fireEvent.pointerDown(screen.getByText(`alvo ${nome}`), { button: 2, pointerType: 'mouse' });
      direito(screen.getByText(`alvo ${nome}`));
    }
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    fireEvent.keyDown(screen.getByRole('menu', { name: 'Dois' }), { key: 'Escape' });

    expect(fora).toHaveFocus();
  });

  it('fecha o Menu aberto ao abrir', () => {
    render(
      <>
        <Menu items={[{ key: 'x', label: 'Xis' }]} label="Outro">
          <button type="button">Abrir outro</button>
        </Menu>
        <ContextMenu items={itens} label="Ações">
          <p>Projeto</p>
        </ContextMenu>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Abrir outro' }));
    expect(screen.getByRole('menu', { name: 'Outro' })).toBeInTheDocument();

    direito(screen.getByText('Projeto'));

    expect(screen.queryByRole('menu', { name: 'Outro' })).not.toBeInTheDocument();
    expect(menu()).toBeInTheDocument();
  });

  it('fecha com Esc sem item que receba o foco, e quando a lista esvazia', () => {
    const parado: MenuItem[] = [{ key: 'a', label: 'Parado', disabled: true }];
    const { rerender } = render(
      <ContextMenu items={parado} label="Ações">
        <p>Projeto</p>
      </ContextMenu>,
    );

    direito(screen.getByText('Projeto'));
    (document.activeElement as HTMLElement | null)?.blur();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(menu()).not.toBeInTheDocument();

    direito(screen.getByText('Projeto'));
    expect(menu()).toBeInTheDocument();
    rerender(
      <ContextMenu items={[]} label="Ações">
        <p>Projeto</p>
      </ContextMenu>,
    );
    expect(menu()).not.toBeInTheDocument();
  });

  it('sem longPress, o toque fica com o navegador', () => {
    vi.useFakeTimers();
    montar({ longPress: false });

    toque(alvo());
    passar(600);

    expect(direito(alvo())).toBe(true);
    expect(menu()).not.toBeInTheDocument();
    expect(alvo()).not.toHaveAttribute('data-context-longpress');
  });

  it('desmontar limpa o temporizador, o contorno e os ouvintes', () => {
    vi.useFakeTimers();
    const aviso = vi.fn();
    const { unmount } = montar({ onOpenChange: aviso });
    toque(alvo());
    unmount();
    passar(600);
    expect(aviso).not.toHaveBeenCalled();

    const tirar = vi.spyOn(document, 'removeEventListener');
    const outro = montar();
    direito(alvo());
    const elemento = alvo();
    outro.unmount();

    expect(elemento).not.toHaveAttribute('data-context-open');
    expect(tirar).toHaveBeenCalledWith('contextmenu', expect.any(Function), true);
    tirar.mockRestore();
  });

  it('nos alvos aninhados vale o de dentro, mesmo quando ele deixa o menu do navegador', () => {
    const aninhado = (lista: MenuItem[]) => (
      <ContextMenu items={itens} label="Fora">
        <div data-testid="fora">
          <ContextMenu items={lista} label="Dentro">
            <div data-testid="dentro">Item</div>
          </ContextMenu>
        </div>
      </ContextMenu>
    );
    const { rerender } = render(aninhado(itens));
    direito(screen.getByTestId('dentro'));
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(screen.getByRole('menu', { name: 'Dentro' })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    rerender(aninhado([]));
    expect(direito(screen.getByTestId('dentro'))).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it.each([
    ['Dialog', Dialog],
    ['SidePanel', SidePanel],
  ] as const)('dentro de %s, o Esc fecha só o menu', (_, Camada) => {
    const fechar = vi.fn();
    render(
      <Camada onOpenChange={fechar} open title="Painel">
        <ContextMenu items={itens} label="Ações">
          <div data-testid="alvo" tabIndex={0} />
        </ContextMenu>
      </Camada>,
    );
    direito(alvo());

    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Editar' }), { key: 'Escape' });

    expect(menu()).not.toBeInTheDocument();
    expect(fechar).not.toHaveBeenCalled();
    expect(alvo()).toHaveFocus();
  });

  it('com items em função, atende cada linha da tabela e contorna só ela', () => {
    const linhas = [
      { id: '1', nome: 'Ana Prado' },
      { id: '2', nome: 'Bruno Dias' },
    ];
    render(
      <ContextMenu
        items={(elemento) => {
          const id = elemento.closest<HTMLElement>('[data-member]')?.dataset.member;
          return id ? [{ key: id, label: `Editar ${id}` }] : null;
        }}
        label="Ações"
      >
        <Table label="Membros" rows={linhas}>
          <Table.Header>
            <Table.Column id="nome">Nome</Table.Column>
          </Table.Header>
          <Table.Body emptyTitle="Vazio" items={linhas}>
            {(linha) => (
              <Table.Row data-member={linha.id} id={linha.id}>
                <Table.Cell>{linha.nome}</Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </ContextMenu>,
    );
    const [, ana, bruno] = screen.getAllByRole('row');

    expect(direito(screen.getByRole('columnheader'))).toBe(true);
    direito(screen.getByText('Ana Prado'));
    expect(screen.getByRole('menuitem', { name: 'Editar 1' })).toBeInTheDocument();
    expect(ana).toHaveAttribute('data-context-open');

    direito(screen.getByText('Bruno Dias'));
    expect(screen.getByRole('menuitem', { name: 'Editar 2' })).toBeInTheDocument();
    expect(bruno).toHaveAttribute('data-context-open');
    expect(ana).not.toHaveAttribute('data-context-open');
  });

  it('a rolagem de um contêiner que contém o alvo fecha; a da página não', () => {
    render(
      <div data-testid="rolagem">
        <ContextMenu items={itens} label="Ações">
          <div data-testid="alvo" tabIndex={0} />
        </ContextMenu>
      </div>,
    );
    direito(alvo());

    fireEvent.scroll(document);
    expect(menu()).toBeInTheDocument();

    fireEvent.scroll(screen.getByTestId('rolagem'));
    expect(menu()).not.toBeInTheDocument();
  });

  it('mostra o header, usa o as nos links e respeita o portalContainer', () => {
    const destino = document.body.appendChild(document.createElement('div'));
    montar({
      header: <strong>Ações rápidas</strong>,
      as: ({ children, ...props }: ComponentProps<'a'>) => (
        <a data-app="" {...props}>
          {children}
        </a>
      ),
      items: [{ key: 'ir', label: 'Ir', href: '#ir' }],
      portalContainer: destino,
    });

    direito(alvo());

    expect(destino).toContainElement(screen.getByRole('menu', { name: 'Ações' }));
    expect(screen.getByRole('menu')).toHaveAccessibleDescription('Ações rápidas');
    expect(screen.getByRole('menuitem', { name: 'Ir' })).toHaveAttribute('data-app');
    destino.remove();
  });

  it('funciona em StrictMode e acompanha os itens atualizados', () => {
    function Marcavel() {
      const [marcado, setMarcado] = useState(false);
      return (
        <ContextMenu
          items={[{ key: 'fixar', label: 'Fixar', checked: marcado, onSelect: () => setMarcado(!marcado) }]}
          label="Ações"
        >
          <div data-testid="alvo" tabIndex={0} />
        </ContextMenu>
      );
    }
    render(
      <StrictMode>
        <Marcavel />
      </StrictMode>,
    );

    direito(alvo());
    expect(alvo()).toHaveAttribute('data-context-open');
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Fixar' }));
    direito(alvo());

    expect(screen.getByRole('menuitemcheckbox', { name: 'Fixar' })).toHaveAttribute('aria-checked', 'true');
  });

  it('renderiza no servidor só o alvo', () => {
    const html = renderToString(
      <ContextMenu items={itens} label="Ações">
        <div>Alvo</div>
      </ContextMenu>,
    );

    expect(html).toContain('Alvo');
    expect(html).not.toContain('role="menu"');
  });
});
