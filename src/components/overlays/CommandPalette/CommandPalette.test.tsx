import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState, type ComponentPropsWithRef } from 'react';
import { violacoesDeAcessibilidade } from '../../../test/conformidade/axe';
import { Dialog } from '../Dialog';
import { CommandPalette, type CommandItem, type CommandPaletteProps } from '.';

const ITEMS: CommandPaletteProps['items'] = [
  {
    key: 'actions',
    title: 'Ações',
    items: [
      { key: 'new', label: 'Novo pedido', shortcut: 'Mod+Alt+N', keywords: ['criar'] },
      { key: 'export', label: 'Exportar relatório', detail: 'CSV', icon: <svg /> },
      { key: 'locked', label: 'Fechar caixa', disabled: true },
      { key: 'remove', label: 'Arquivar período', tone: 'danger' },
    ],
  },
  {
    key: 'theme',
    label: 'Trocar tema',
    items: [
      { key: 'light', label: 'Claro' },
      { key: 'dark', label: 'Escuro' },
    ],
  },
];

const combobox = () => screen.getByRole('combobox');
const option = (name: string | RegExp) => screen.getByRole('option', { name });
const names = () => screen.queryAllByRole('option').map((node) => node.getAttribute('aria-label'));
const activeName = () =>
  document.getElementById(combobox().getAttribute('aria-activedescendant') ?? '')?.getAttribute('aria-label');
const press = (key: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(combobox(), { key, ...init });
const type = (value: string) => fireEvent.change(combobox(), { target: { value } });

function palette(props: Partial<CommandPaletteProps> = {}) {
  return <CommandPalette defaultOpen items={ITEMS} {...props} />;
}

function mockViewport(width: number) {
  window.matchMedia = ((query: string) => {
    const max = Number(/max-width: ([\d.-]+)px/.exec(query)?.[1]);

    return { matches: width <= max, addEventListener: () => {}, removeEventListener: () => {} };
  }) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('CommandPalette: estrutura e acessibilidade', () => {
  it('nomeia diálogo, campo, lista, grupos e opções', () => {
    render(palette());

    expect(screen.getByRole('dialog', { name: 'Paleta de comandos' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Buscar comando' })).toHaveFocus();
    const list = screen.getByRole('listbox', { name: 'Paleta de comandos' });
    expect(combobox()).toHaveAttribute('aria-controls', list.id);
    expect(screen.getByRole('group', { name: 'Ações' })).toBeInTheDocument();
    expect(option('Exportar relatório, CSV')).toBeInTheDocument();
    expect(option('Trocar tema, abre outra lista')).toBeInTheDocument();
    expect(option('Novo pedido')).toHaveAttribute('aria-selected', 'true');
    expect(option('Novo pedido')).toHaveAttribute('aria-keyshortcuts', 'Control+Alt+N');
    expect(option('Fechar caixa')).toHaveAttribute('aria-disabled', 'true');
  });

  it('aceita textos, rodapé, tamanho, classe, ref e propriedades nativas', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      palette({
        className: 'extra',
        footer: <span>Dicas</span>,
        label: 'Comandos',
        labels: { recent: 'Últimos', opensList: 'mais' },
        placeholder: 'Procurar',
        recentItems: [{ key: 'r', label: 'Relatórios' }],
        ref,
        size: 'lg',
        ...({ 'data-origin': 'shell' } as ComponentPropsWithRef<'div'>),
      }),
    );

    const dialog = screen.getByRole('dialog', { name: 'Comandos' });
    expect(ref.current).toBe(dialog);
    expect(dialog).toHaveClass('extra');
    expect(dialog).toHaveAttribute('data-origin', 'shell');
    expect(screen.getByRole('combobox', { name: 'Procurar' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Últimos' })).toBeInTheDocument();
    expect(option('Trocar tema, mais')).toBeInTheDocument();
    expect(screen.getByText('Dicas')).toBeInTheDocument();
  });

  it('não tem violação do axe, com opções e vazia', async () => {
    render(palette({ recentItems: [{ key: 'new', label: 'Novo pedido' }] }));

    expect(await act(() => violacoesDeAcessibilidade(document.body))).toEqual([]);

    type('zzz');

    expect(await act(() => violacoesDeAcessibilidade(document.body))).toEqual([]);
  });

  it('anuncia a contagem e o vazio', async () => {
    render(palette({ emptyMessage: 'Nada' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('5 resultados'));
    type('zzz');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Nada'));
    expect(combobox()).not.toHaveAttribute('aria-activedescendant');
  });

  it('usa o portalContainer', () => {
    const host = document.body.appendChild(document.createElement('div'));
    render(palette({ portalContainer: host }));

    expect(within(host).getByRole('dialog')).toBeInTheDocument();
    host.remove();
  });
});

describe('CommandPalette: filtro e teclado', () => {
  it('filtra sem acento nem caixa, por palavra-chave, e destaca o trecho', () => {
    render(palette());

    type('RELATORIO');
    expect(names()).toEqual(['Exportar relatório, CSV']);
    expect(document.querySelector('mark')).toHaveTextContent('relatório');

    type('criar');
    expect(names()).toEqual(['Novo pedido']);
  });

  it('mantém a ordem declarada entre soltos e grupos', () => {
    render(
      palette({
        items: [
          { key: 'a', title: 'A', items: [{ key: '1', label: 'Um' }] },
          { key: '2', label: 'Dois' },
          { key: 'b', title: 'B', items: [{ key: '3', label: 'Três' }] },
        ],
      }),
    );

    expect(names()).toEqual(['Um', 'Dois', 'Três']);
  });

  it('percorre com setas e páginas, sem dar a volta e pulando as desabilitadas', () => {
    render(palette());

    press('ArrowUp');
    expect(activeName()).toBe('Novo pedido');
    press('ArrowDown');
    press('ArrowDown');
    expect(activeName()).toBe('Arquivar período');
    press('PageDown');
    expect(activeName()).toBe('Trocar tema, abre outra lista');
    press('ArrowDown');
    expect(activeName()).toBe('Trocar tema, abre outra lista');
    press('PageUp');
    expect(activeName()).toBe('Novo pedido');
  });

  it('Enter escolhe e não repete com a tecla segurada', async () => {
    const onSelect = vi.fn();
    const onItemSelect = vi.fn();
    render(palette({ closeOnSelect: false, items: [{ key: 'a', label: 'Um', onSelect }], onItemSelect }));

    press('Enter', { repeat: true });
    expect(onSelect).not.toHaveBeenCalled();
    press('Enter');

    expect(onItemSelect).toHaveBeenCalledWith(expect.objectContaining({ key: 'a' }));
    expect(onItemSelect.mock.invocationCallOrder[0]).toBeLessThan(onSelect.mock.invocationCallOrder[0]!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(combobox()).toHaveFocus();
  });

  it('não escolhe o item desabilitado', () => {
    const onItemSelect = vi.fn();
    render(palette({ onItemSelect }));

    fireEvent.click(option('Fechar caixa'));

    expect(onItemSelect).not.toHaveBeenCalled();
  });

  it('o ponteiro parado não toma a opção ativa; o movido, sim', () => {
    render(palette());
    const move = (name: string, y: number) => fireEvent.mouseMove(option(name), { clientX: 5, clientY: y });

    move('Exportar relatório, CSV', 10);
    move('Arquivar período', 10);
    expect(activeName()).toBe('Novo pedido');
    move('Arquivar período', 11);
    expect(activeName()).toBe('Arquivar período');
    move('Fechar caixa', 12);
    expect(activeName()).toBe('Arquivar período');
  });

  it('rola a lista para mostrar a opção ativa e o título do bloco', () => {
    render(palette());
    const list = screen.getByRole('listbox');
    const rect = (top: number) => ({ top, bottom: top + 40 }) as DOMRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this === list) {
        return rect(0);
      }
      return rect(this.getAttribute('aria-label') === 'Exportar relatório, CSV' ? 100 : 0);
    });

    press('ArrowDown');
    expect(list.scrollTop).toBe(100);
    press('ArrowUp');
    expect(list.scrollTop).toBe(0);
  });

  it('a opção ativa segue a chave quando items mudam; sem ela, vai à primeira', () => {
    const a = { key: 'a', label: 'Um' };
    const b = { key: 'b', label: 'Dois' };
    const { rerender } = render(<CommandPalette items={[a, b]} open />);

    press('ArrowDown');
    rerender(<CommandPalette items={[{ key: 'c', label: 'Três' }, b, a]} open />);
    expect(activeName()).toBe('Dois');
    rerender(<CommandPalette items={[{ key: 'c', label: 'Três' }, a]} open />);
    expect(activeName()).toBe('Três');
  });

  it('a chave repetida nos recentes não confunde a opção ativa, e some com termo', () => {
    render(palette({ recentItems: [{ key: 'export', label: 'Exportar relatório', detail: 'CSV' }] }));

    const ids = screen.getAllByRole('option').map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getAllByRole('option', { selected: true })).toHaveLength(1);

    type('exportar');
    expect(screen.queryByRole('group', { name: 'Recentes' })).not.toBeInTheDocument();
    expect(names()).toHaveLength(1);
  });

  it('a mesma chave em grupos diferentes dá um id e uma opção ativa a cada uma', async () => {
    const onItemSelect = vi.fn();
    const second = { key: '1', label: 'Cliente 1' };
    render(
      palette({
        items: [
          { key: 'orders', title: 'Pedidos', items: [{ key: '1', label: 'Pedido 1' }] },
          { key: 'customers', title: 'Clientes', items: [second] },
        ],
        onItemSelect,
      }),
    );

    press('ArrowDown');
    expect(activeName()).toBe('Cliente 1');
    expect(screen.getAllByRole('option', { selected: true })).toHaveLength(1);
    press('Enter');
    expect(onItemSelect).toHaveBeenCalledWith(second);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('traz a opção ativa de volta à vista depois da espera e na seta que não a muda', () => {
    const { rerender } = render(<CommandPalette items={ITEMS} open />);
    const list = screen.getByRole('listbox');
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const top = this.getAttribute('aria-label') === 'Trocar tema, abre outra lista' ? 100 : 0;
      return { top, bottom: top + 40 } as DOMRect;
    });

    for (let i = 0; i < 4; i += 1) {
      press('ArrowDown');
    }
    expect(activeName()).toBe('Trocar tema, abre outra lista');

    list.scrollTop = 0;
    press('ArrowDown');
    expect(list.scrollTop).toBe(100);

    rerender(<CommandPalette items={ITEMS} loading open />);
    list.scrollTop = 0;
    rerender(<CommandPalette items={ITEMS} open />);
    expect(activeName()).toBe('Trocar tema, abre outra lista');
    expect(list.scrollTop).toBe(100);
  });

  it('a lista rolada fica onde está quando os itens mudam', () => {
    const { rerender } = render(<CommandPalette items={ITEMS} open />);
    const list = screen.getByRole('listbox');

    list.scrollTop = 60;
    rerender(<CommandPalette items={[...ITEMS, { key: 'extra', label: 'Mais um' }]} open />);

    expect(list.scrollTop).toBe(60);
  });

  it('o título do grupo e o rodapé não tiram o foco do campo, e o controle do rodapé o recebe', () => {
    render(
      palette({
        footer: (
          <>
            <span>Dicas</span>
            <button type="button">Ajuda</button>
          </>
        ),
      }),
    );

    expect(fireEvent.mouseDown(screen.getByText('Ações'))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole('listbox'))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByText('Dicas'))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Ajuda' }))).toBe(true);
    expect(fireEvent.mouseDown(combobox())).toBe(true);
  });

  it('a tecla que confirma a composição no Safari não escolhe nem volta a página', () => {
    const onItemSelect = vi.fn();
    render(palette({ onItemSelect }));

    press('Enter', { keyCode: 229 });
    expect(onItemSelect).not.toHaveBeenCalled();

    fireEvent.click(option(/Trocar tema/));
    press('Escape', { keyCode: 229 });
    expect(option('Claro')).toBeInTheDocument();
  });
});

describe('CommandPalette: páginas', () => {
  const enter = () => fireEvent.click(option(/Trocar tema/));

  it('abre a página, nomeia o campo e volta por Esc, Backspace e botão', () => {
    const onOpenChange = vi.fn();
    render(palette({ onOpenChange }));

    enter();
    expect(names()).toEqual(['Claro', 'Escuro']);
    expect(screen.getByRole('combobox', { name: 'Trocar tema: Buscar comando' })).toHaveFocus();

    press('Escape');
    expect(option(/Trocar tema/)).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();

    enter();
    type('e');
    press('Backspace');
    expect(screen.getByRole('button', { name: 'Trocar tema, Voltar' })).toBeInTheDocument();
    type('');
    press('Backspace', { repeat: true });
    expect(names()).toEqual(['Claro', 'Escuro']);
    press('Backspace');
    expect(option(/Trocar tema/)).toBeInTheDocument();

    enter();
    fireEvent.click(screen.getByRole('button', { name: 'Trocar tema, Voltar' }));
    expect(option(/Trocar tema/)).toBeInTheDocument();

    press('Escape');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('a página cuja chave sumiu volta à anterior', () => {
    const { rerender } = render(<CommandPalette items={ITEMS} open />);

    enter();
    rerender(<CommandPalette items={[{ key: 'a', label: 'Um' }]} open />);

    expect(names()).toEqual(['Um']);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('reabre na primeira lista e sem termo', () => {
    const { rerender } = render(<CommandPalette items={ITEMS} open />);

    enter();
    type('cla');
    rerender(<CommandPalette items={ITEMS} open={false} />);
    rerender(<CommandPalette items={ITEMS} open />);

    expect(combobox()).toHaveValue('');
    expect(option(/Trocar tema/)).toBeInTheDocument();
  });
});

describe('CommandPalette: busca', () => {
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  // O quadro de animação do jsdom usa o `setTimeout`: o que ficar pendente no relógio falso o trava nos testes seguintes.
  afterEach(() => {
    cleanup();
    vi.runOnlyPendingTimers();
  });

  it('avisa depois da espera, apagar avisa na hora e abrir não avisa', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onSearch = vi.fn();
    render(palette({ onSearch, searchDelay: 100 }));

    expect(onSearch).not.toHaveBeenCalled();
    type('xy');
    expect(names()).toEqual([]);
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
    press('Enter');
    wait(99);
    expect(onSearch).not.toHaveBeenCalled();
    wait(1);
    expect(onSearch).toHaveBeenLastCalledWith('xy');
    // Sem filtro local: a lista é a do produto.
    expect(names()).toHaveLength(5);
    type('');
    expect(onSearch).toHaveBeenLastCalledWith('');
  });

  it('um espaço já é termo: os recentes saem do resultado do produto', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(palette({ onSearch: () => {}, recentItems: [{ key: 'r', label: 'Relatórios' }] }));

    expect(screen.getByRole('group', { name: 'Recentes' })).toBeInTheDocument();
    type(' ');
    wait(250);
    expect(names()).toHaveLength(5);
    expect(screen.queryByRole('group', { name: 'Recentes' })).not.toBeInTheDocument();
  });

  it('não avisa depois de fechar nem de desmontar', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onSearch = vi.fn();
    const { rerender, unmount } = render(<CommandPalette items={ITEMS} onSearch={onSearch} open />);

    type('a');
    rerender(<CommandPalette items={ITEMS} onSearch={onSearch} open={false} />);
    wait(1000);
    rerender(<CommandPalette items={ITEMS} onSearch={onSearch} open />);
    type('b');
    unmount();
    wait(1000);

    expect(onSearch).not.toHaveBeenCalled();
  });

  it('emenda a espera no loading do produto, com o estado anunciado', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    function Product() {
      const [loading, setLoading] = useState(false);
      return <CommandPalette items={ITEMS} loading={loading} onSearch={() => setLoading(true)} open />;
    }
    render(<Product />);

    type('a');
    wait(250);
    expect(names()).toEqual([]);
    wait(300);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
  });

  it('não busca dentro de uma página e avisa o termo vazio ao voltar', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onSearch = vi.fn();
    render(palette({ onSearch }));

    type('tema');
    wait(250);
    fireEvent.click(option(/Trocar tema/));
    expect(onSearch).toHaveBeenCalledTimes(1);
    type('esc');
    wait(250);
    expect(names()).toEqual(['Escuro']);
    expect(onSearch).toHaveBeenCalledTimes(1);

    press('Escape');
    expect(onSearch.mock.calls).toEqual([['tema'], ['']]);
  });
});

describe('CommandPalette: escolha, foco e links', () => {
  it('chama onSelect depois de fechar e devolver o foco; o Dialog aberto por ele devolve ao mesmo lugar', async () => {
    const user = userEvent.setup();
    function Product() {
      const [open, setOpen] = useState(false);
      const [confirming, setConfirming] = useState(false);
      const [focused, setFocused] = useState('');
      return (
        <>
          <button onClick={() => setOpen(true)} type="button">
            Abrir
          </button>
          <CommandPalette
            items={[
              {
                key: 'a',
                label: 'Excluir',
                onSelect: () => {
                  setFocused(document.activeElement?.textContent ?? '');
                  setConfirming(true);
                },
              },
            ]}
            onOpenChange={setOpen}
            open={open}
          />
          <Dialog onOpenChange={setConfirming} open={confirming} title="Confirmar">
            Texto
          </Dialog>
          <output>{focused}</output>
        </>
      );
    }
    render(<Product />);
    const trigger = screen.getByRole('button', { name: 'Abrir' });

    await user.click(trigger);
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('dialog', { name: 'Confirmar' })).toBeInTheDocument();
    expect(document.querySelector('output')).toHaveTextContent('Abrir');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('chama onSelect mesmo quando o produto desmonta a paleta ao fechar', async () => {
    const onSelect = vi.fn();
    function Product() {
      const [open, setOpen] = useState(true);
      return open ? <CommandPalette items={[{ key: 'a', label: 'Um', onSelect }]} onOpenChange={setOpen} open /> : null;
    }
    render(<Product />);

    press('Enter');

    await waitFor(() => expect(onSelect).toHaveBeenCalledTimes(1));
  });

  const LINKS: CommandItem[] = [{ key: 'a', label: 'Relatórios', href: '#reports' }];

  it('o item com href é um link fora do Tab, com o papel de opção', () => {
    render(palette({ items: LINKS }));

    const link = option('Relatórios');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '#reports');
    expect(link).toHaveAttribute('tabindex', '-1');
  });

  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['⌘', { metaKey: true }],
    ['botão do meio', { button: 1 }],
  ])('clique com %s no link não fecha nem escolhe', (_name, init) => {
    const onItemSelect = vi.fn();
    const onSelect = vi.fn();
    render(palette({ items: [{ ...LINKS[0]!, onSelect }], onItemSelect }));
    const link = option('Relatórios');
    link.addEventListener('click', (event) => event.preventDefault());

    fireEvent.click(link, init);

    expect(onItemSelect).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('Enter segue o link do componente do as, e fecha depois do clique', async () => {
    const navigate = vi.fn();
    const onSelect = vi.fn();
    function Link({ to, onClick, children, ...props }: ComponentPropsWithRef<'a'> & { to: string }) {
      return (
        <a
          {...props}
          href={`#${to}`}
          onClick={(event) => {
            onClick?.(event);
            event.preventDefault();
            navigate(to);
          }}
        >
          {children}
        </a>
      );
    }
    render(palette({ as: Link, items: [{ key: 'a', label: 'Ir', linkProps: { to: 'x' }, onSelect }] }));

    press('Enter');

    expect(navigate).toHaveBeenCalledWith('x');
    await waitFor(() => expect(onSelect).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('o toque escolhe sem tirar o foco do campo', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(palette({ closeOnSelect: false, items: [{ key: 'a', label: 'Um', onSelect }] }));

    await user.pointer({ keys: '[TouchA]', target: option('Um') });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(combobox()).toHaveFocus();
  });
});

describe('CommandPalette: atalho', () => {
  const shortcut = (target: Element, init: KeyboardEventInit = {}) =>
    fireEvent.keyDown(target, { key: 'k', code: 'KeyK', ctrlKey: true, ...init });
  const closed = () => expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  it('abre e fecha, e cancela o padrão do navegador', () => {
    render(<CommandPalette items={ITEMS} shortcut="Mod+K" />);

    expect(shortcut(document.body)).toBe(false);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    shortcut(combobox());
    closed();
  });

  it('respeita defaultPrevented, repetição, IME e modificadores exatos', () => {
    render(
      <>
        <input aria-label="Editor" onKeyDown={(event) => event.preventDefault()} />
        <CommandPalette items={ITEMS} shortcut="Mod+K" />
      </>,
    );

    shortcut(screen.getByRole('textbox'));
    shortcut(document.body, { repeat: true });
    shortcut(document.body, { isComposing: true });
    shortcut(document.body, { shiftKey: true });
    shortcut(document.body, { altKey: true });
    shortcut(document.body, { ctrlKey: false, metaKey: true });
    closed();
  });

  it('usa ⌘ no macOS e a tecla física com Alt', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    render(<CommandPalette items={ITEMS} shortcut="Mod+Alt+K" />);

    shortcut(document.body, { altKey: true });
    closed();
    shortcut(document.body, { key: '˚', ctrlKey: false, metaKey: true, altKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('sem modificador nunca vale em campo; um símbolo com Shift vale fora dele', () => {
    render(
      <>
        <input aria-label="Nome" />
        <CommandPalette items={ITEMS} shortcut="?" />
      </>,
    );

    fireEvent.keyDown(screen.getByRole('textbox'), { key: '?', shiftKey: true });
    closed();
    fireEvent.keyDown(document.body, { key: '?', shiftKey: true });
    fireEvent.keyDown(combobox(), { key: '?', shiftKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shortcutInFields desligado ignora campos alheios e ainda fecha pelo campo da paleta', () => {
    render(
      <>
        <input aria-label="Nome" />
        <CommandPalette items={ITEMS} shortcut="Mod+K" shortcutInFields={false} />
      </>,
    );

    shortcut(screen.getByRole('textbox'));
    closed();
    shortcut(document.body);
    shortcut(combobox());
    closed();
  });

  it('só escuta com atalho e limpa ao desmontar, também em StrictMode', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const onOpenChange = vi.fn();
    const plain = render(<CommandPalette items={ITEMS} />);
    expect(add.mock.calls.filter(([event]) => event === 'keydown')).toHaveLength(0);
    plain.unmount();

    const view = render(
      <StrictMode>
        <CommandPalette items={ITEMS} onOpenChange={onOpenChange} open={false} shortcut="Mod+K" />
      </StrictMode>,
    );
    shortcut(document.body);
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    view.unmount();
    shortcut(document.body);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('abre por cima de um Dialog, com o foco na paleta, e o Esc fecha só a paleta', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Dialog defaultOpen title="Cadastro">
          <input aria-label="Nome" />
        </Dialog>
        <CommandPalette items={ITEMS} shortcut="Mod+K" />
      </>,
    );
    const field = screen.getByRole('textbox', { name: 'Nome' });
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    field.focus();

    await user.keyboard('{Control>}k{/Control}');
    await waitFor(() => expect(combobox()).toHaveFocus());
    await user.keyboard('ex{Escape}');

    await waitFor(() => expect(field).toHaveFocus());
    expect(screen.getByRole('dialog', { name: 'Cadastro' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});

describe('CommandPalette: tela cheia', () => {
  it('abaixo de fullScreenBelow mostra Fechar', () => {
    mockViewport(390);
    render(palette({ labels: { close: 'Sair' } }));

    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('com o teclado virtual aberto, ocupa só a altura que sobra', () => {
    mockViewport(390);
    const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, scale: 1 });
    vi.stubGlobal('visualViewport', viewport);
    render(palette({ style: { color: 'red' } }));

    expect(screen.getByRole('dialog').style.height).toBe('');
    viewport.height = 300;
    act(() => void viewport.dispatchEvent(new Event('resize')));
    expect(screen.getByRole('dialog').style.height).toBe('300px');
    expect(screen.getByRole('dialog').style.color).toBe('red');
    vi.unstubAllGlobals();
  });

  it.each([
    ['0', 390, 0],
    ['padrão em janela larga', 1200, undefined],
    ['um limite menor que a janela', 500, 480],
  ])('não ocupa a tela com %s', (_name, width, fullScreenBelow) => {
    mockViewport(width);
    render(palette({ fullScreenBelow }));

    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();
  });
});
