import { useState, type ComponentPropsWithRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Button } from '../../actions/Button';
import { useOverlayPosition } from '@react-aria/overlays';
import { Menu, type MenuItem } from './Menu';

vi.mock('@react-aria/overlays', async (importOriginal) => {
  const original = await importOriginal<typeof import('@react-aria/overlays')>();
  return { ...original, useOverlayPosition: vi.fn(original.useOverlayPosition) };
});

const editar = vi.fn();
const duplicar = vi.fn();

const itens: MenuItem[] = [
  { key: 'editar', label: 'Editar', onSelect: editar },
  { key: 'duplicar', label: 'Duplicar', onSelect: duplicar },
  { key: 'arquivar', label: 'Arquivar', disabled: true },
  { key: 'excluir', label: 'Excluir' },
];

function montar() {
  render(
    <Menu label="Acoes do modulo" items={itens}>
      <Button>Acoes</Button>
    </Menu>,
  );
  return screen.getByRole('button', { name: 'Acoes' });
}

describe('Menu', () => {
  beforeEach(() => vi.clearAllMocks());

  it('anuncia o popup no gatilho e abre ao clicar', () => {
    const gatilho = montar();
    expect(gatilho).toHaveAttribute('aria-haspopup', 'menu');
    expect(gatilho).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(gatilho);

    expect(screen.getByRole('menu', { name: 'Acoes do modulo' })).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(4);
    expect(gatilho).toHaveAttribute('aria-expanded', 'true');
  });

  it.each([
    [undefined, 'bottom start'],
    ['bottom end', 'bottom end'],
    ['top', 'top'],
    ['right', 'right'],
  ] as const)('posiciona o painel em %s como %s', (placement, esperado) => {
    render(
      <Menu items={itens} label="Acoes" open placement={placement}>
        <Button>Acoes</Button>
      </Menu>,
    );

    expect(vi.mocked(useOverlayPosition).mock.calls.at(-1)?.[0].placement).toBe(esperado);
  });

  it('foca a primeira opcao ao abrir e navega com as setas pulando desabilitados', () => {
    fireEvent.click(montar());

    expect(screen.getByRole('menuitem', { name: 'Editar' })).toHaveFocus();

    const menu = screen.getByRole('menu');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toHaveFocus();

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toHaveFocus();
  });

  it('abre na ultima opcao com seta para cima', () => {
    fireEvent.keyDown(montar(), { key: 'ArrowUp' });

    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toHaveFocus();
  });

  it('aciona a opcao e fecha', () => {
    fireEvent.click(montar());
    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }));

    expect(duplicar).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('busca por digitacao', () => {
    fireEvent.click(montar());
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'e' });

    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toHaveFocus();
  });

  it('fecha pelo Escape e devolve o foco ao gatilho', () => {
    const gatilho = montar();
    gatilho.focus();
    fireEvent.click(gatilho);

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(gatilho).toHaveFocus();
  });

  it('devolve o foco ao gatilho antes do onSelect, para o que ele abrir guardar o gatilho', () => {
    let emFoco: Element | null = null;

    render(
      <Menu items={[{ key: 'novo', label: 'Novo', onSelect: () => (emFoco = document.activeElement) }]} label="Acoes">
        <Button>Acoes</Button>
      </Menu>,
    );

    const gatilho = screen.getByRole('button', { name: 'Acoes' });

    fireEvent.click(gatilho);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Novo' }));

    // O Dialog aberto pelo onSelect guardava o item do menu, que sai da tela, e devolvia o foco ao body.
    expect(emFoco).toBe(gatilho);
  });

  it('nao tira o foco do campo que o onSelect acabou de mostrar', () => {
    function Tela() {
      const [editando, setEditando] = useState(false);

      return (
        <>
          <Menu items={[{ key: 'renomear', label: 'Renomear', onSelect: () => setEditando(true) }]} label="Acoes">
            <Button>Acoes</Button>
          </Menu>
          {editando && <input aria-label="Nome" autoFocus />}
        </>
      );
    }

    render(<Tela />);

    fireEvent.click(screen.getByRole('button', { name: 'Acoes' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Renomear' }));

    expect(screen.getByLabelText('Nome')).toHaveFocus();
  });

  it('abre pela escolha inicial e avisa cada mudanca', () => {
    const mudou = vi.fn();

    render(
      <Menu defaultOpen items={itens} label="Acoes do modulo" onOpenChange={mudou}>
        <Button>Acoes</Button>
      </Menu>,
    );

    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    expect(mudou).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('respeita a abertura controlada, sem decidir por conta propria', () => {
    const mudou = vi.fn();

    render(
      <Menu items={itens} label="Acoes do modulo" onOpenChange={mudou} open>
        <Button>Acoes</Button>
      </Menu>,
    );

    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }));

    expect(mudou).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Acoes' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('deixa o foco no campo clicado fora do menu', () => {
    render(
      <>
        <Menu items={itens} label="Acoes do modulo">
          <Button>Acoes</Button>
        </Menu>
        <input aria-label="Busca" />
      </>,
    );

    const busca = screen.getByLabelText('Busca');

    fireEvent.click(screen.getByRole('button', { name: 'Acoes' }));
    fireEvent.pointerDown(busca);
    fireEvent.mouseDown(busca);
    busca.focus();
    fireEvent.pointerUp(busca);
    fireEvent.mouseUp(busca);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(busca).toHaveFocus();
  });

  it('agrupa itens em secoes com titulo, e o teclado percorre todos como uma lista so', () => {
    render(
      <Menu
        items={[
          {
            key: 'transformar',
            title: 'Transformar em',
            items: [
              { checked: true, key: 'paragrafo', label: 'Parágrafo' },
              { checked: false, key: 'titulo', label: 'Título' },
            ],
          },
          {
            key: 'opcoes',
            items: [
              { key: 'duplicar', label: 'Duplicar', shortcut: 'Ctrl+D' },
              { key: 'remover', label: 'Remover bloco', tone: 'danger' },
            ],
          },
        ]}
        label="Bloco"
      >
        <Button>Bloco</Button>
      </Menu>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Bloco' }));

    expect(screen.getByRole('group', { name: 'Transformar em' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemcheckbox', { name: 'Parágrafo' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemcheckbox', { name: 'Título' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toHaveAttribute('aria-keyshortcuts', 'Control+D');

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'End' });
    expect(screen.getByRole('menuitem', { name: 'Remover bloco' })).toHaveFocus();
  });

  it('anuncia o atalho pelos nomes de tecla da ARIA e mantém o texto escrito à vista', () => {
    render(
      <Menu
        items={[
          { key: 'duplicar', label: 'Duplicar', shortcut: 'Ctrl+Shift+D' },
          { key: 'buscar', label: 'Buscar', shortcut: '⌘K', shortcutKeys: 'Meta+K Control+K' },
        ]}
        label="Bloco"
      >
        <Button>Bloco</Button>
      </Menu>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Bloco' }));

    const duplicar = screen.getByRole('menuitem', { name: 'Duplicar' });
    expect(duplicar).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+D');
    expect(duplicar).toHaveTextContent('Ctrl+Shift+D');
    expect(screen.getByRole('menuitem', { name: 'Buscar' })).toHaveAttribute('aria-keyshortcuts', 'Meta+K Control+K');
  });

  it('o Esc avisa o fechamento uma vez só', () => {
    const mudou = vi.fn();
    render(
      <Menu items={itens} label="Acoes do modulo" onOpenChange={mudou}>
        <Button>Acoes</Button>
      </Menu>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Acoes' }));
    mudou.mockClear();

    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Editar' }), { key: 'Escape' });

    expect(mudou.mock.calls).toEqual([[false]]);
  });

  describe('foco nos itens sem rolar a página', () => {
    const muitos: MenuItem[] = Array.from({ length: 10 }, (_, indice) => ({
      key: `item-${indice}`,
      label: `Item ${indice}`,
    }));
    const scrollIntoView = vi.fn();

    beforeEach(() => {
      HTMLElement.prototype.scrollIntoView = scrollIntoView;
    });

    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    });

    function medir(menu: HTMLElement) {
      // Itens de 40px num painel de 120px de altura.
      Object.defineProperty(menu, 'clientHeight', { configurable: true, value: 120 });
      screen.getAllByRole('menuitem').forEach((item, indice) => {
        Object.defineProperty(item, 'offsetTop', { configurable: true, value: indice * 40 });
        Object.defineProperty(item, 'offsetHeight', { configurable: true, value: 40 });
      });
    }

    it('foca com preventScroll e rola só o painel para manter o item à vista', () => {
      const focar = vi.spyOn(HTMLElement.prototype, 'focus');
      render(
        <Menu items={muitos} label="Lista">
          <Button>Lista</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Lista' }));
      const menu = screen.getByRole('menu');
      medir(menu);
      focar.mockClear();

      fireEvent.keyDown(menu, { key: 'End' });

      expect(screen.getByRole('menuitem', { name: 'Item 9' })).toHaveFocus();
      expect(focar).toHaveBeenCalledWith({ preventScroll: true });
      expect(menu.scrollTop).toBe(9 * 40 + 40 - 120);

      fireEvent.keyDown(menu, { key: 'Home' });

      expect(menu.scrollTop).toBe(0);
      expect(scrollIntoView).not.toHaveBeenCalled();
      focar.mockRestore();
    });
  });

  describe('itens que são links', () => {
    it('com href, o item é um <a role="menuitem"> que o teclado percorre como os outros', () => {
      render(
        <Menu
          items={[
            { key: 'perfil', label: 'Perfil', href: '/perfil' },
            { key: 'sair', label: 'Sair' },
          ]}
          label="Conta"
        >
          <Button>Conta</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Conta' }));

      const perfil = screen.getByRole('menuitem', { name: 'Perfil' });

      expect(perfil.tagName).toBe('A');
      expect(perfil).toHaveAttribute('href', '/perfil');
      expect(perfil).toHaveFocus();

      fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
      expect(screen.getByRole('menuitem', { name: 'Sair' })).toHaveFocus();
    });

    it('usa o componente de link do as, com o linkProps, e fecha depois do clique sem tirar o link da página antes', () => {
      vi.useFakeTimers();
      const escolheu = vi.fn();
      function LinkDaAplicacao({ to, ...props }: ComponentPropsWithRef<'a'> & { to?: string }) {
        return <a data-to={to} {...props} />;
      }

      render(
        <Menu
          as={LinkDaAplicacao}
          items={[{ key: 'pedidos', label: 'Pedidos', linkProps: { to: '/pedidos' }, onSelect: escolheu }]}
          label="Ir"
        >
          <Button>Ir</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Ir' }));
      const link = screen.getByRole('menuitem', { name: 'Pedidos' });

      expect(link).toHaveAttribute('data-to', '/pedidos');

      fireEvent.click(link);

      expect(escolheu).toHaveBeenCalledOnce();
      expect(link).toBeInTheDocument();

      act(() => vi.runAllTimers());

      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Ir' })).toHaveFocus();
      vi.useRealTimers();
    });

    it('o Espaço aciona o link, como o Enter', () => {
      const clicou = vi.fn((event: Event) => event.preventDefault());
      render(
        <Menu items={[{ key: 'perfil', label: 'Perfil', href: '/perfil' }]} label="Conta">
          <Button>Conta</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Conta' }));
      const perfil = screen.getByRole('menuitem', { name: 'Perfil' });
      perfil.addEventListener('click', clicou);

      fireEvent.keyDown(perfil, { key: ' ' });

      expect(clicou).toHaveBeenCalledOnce();
    });

    it('desabilitado, continua um botão inerte', () => {
      render(
        <Menu items={[{ key: 'perfil', label: 'Perfil', href: '/perfil', disabled: true }]} label="Conta">
          <Button>Conta</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Conta' }));

      expect(screen.getByRole('menuitem', { name: 'Perfil' })).toBeDisabled();
    });
  });

  it('o detail aparece à direita e entra no nome do item depois de uma vírgula', () => {
    render(
      <Menu
        items={[{ key: 'tema', label: 'Tema', detail: 'Escuro', items: [{ key: 'claro', label: 'Claro' }] }]}
        label="Preferências"
      >
        <Button>Preferências</Button>
      </Menu>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Preferências' }));

    expect(screen.getByRole('menuitem', { name: 'Tema, Escuro' })).toHaveTextContent('Escuro');
  });

  describe('header', () => {
    it('fica fora da lista e a descreve, sem entrar entre os itens', () => {
      render(
        <Menu header={<span>Ana Souza, ana@exemplo.com</span>} items={itens} label="Conta">
          <Button>Conta</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Conta' }));
      const menu = screen.getByRole('menu', { name: 'Conta' });
      const cabecalho = screen.getByText('Ana Souza, ana@exemplo.com');

      expect(menu).not.toContainElement(cabecalho);
      expect(menu).toHaveAccessibleDescription('Ana Souza, ana@exemplo.com');
      expect(screen.getByRole('menuitem', { name: 'Editar' })).toHaveFocus();
    });

    it('o teclado, o Esc e o clique fora seguem valendo', () => {
      const mudou = vi.fn();
      render(
        <Menu header="Ana Souza" items={itens} label="Conta" onOpenChange={mudou}>
          <Button>Conta</Button>
        </Menu>,
      );
      const gatilho = screen.getByRole('button', { name: 'Conta' });
      gatilho.focus();
      fireEvent.click(gatilho);
      mudou.mockClear();

      fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
      expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toHaveFocus();

      fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Duplicar' }), { key: 'Escape' });

      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(mudou.mock.calls).toEqual([[false]]);
      expect(gatilho).toHaveFocus();
    });

    it('sem header, o painel é a própria lista, como antes', () => {
      render(
        <Menu items={itens} label="Conta">
          <Button>Conta</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Conta' }));

      const menu = screen.getByRole('menu');

      expect(menu).toHaveAttribute('data-react-aria-top-layer', 'true');
      expect(menu).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('submenu', () => {
    const exportar = vi.fn();
    const comSubmenu: MenuItem[] = [
      { key: 'editar', label: 'Editar' },
      {
        key: 'exportar',
        label: 'Exportar',
        items: [
          { key: 'csv', label: 'CSV', onSelect: exportar },
          { key: 'pdf', label: 'PDF' },
        ],
      },
    ];

    function abrir() {
      render(
        <Menu label="Acoes" items={comSubmenu}>
          <Button>Acoes</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Acoes' }));
      return screen.getByRole('menuitem', { name: 'Exportar' });
    }

    it('abre com a seta para a direita no primeiro item e volta ao pai com a seta para a esquerda', () => {
      const pai = abrir();
      expect(pai).toHaveAttribute('aria-haspopup', 'menu');
      expect(pai).toHaveAttribute('aria-expanded', 'false');

      fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
      fireEvent.keyDown(pai, { key: 'ArrowRight' });

      expect(pai).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menuitem', { name: 'CSV' })).toHaveFocus();

      fireEvent.keyDown(screen.getByRole('menuitem', { name: 'CSV' }), { key: 'ArrowLeft' });

      expect(screen.queryByRole('menu', { name: 'Exportar' })).not.toBeInTheDocument();
      expect(screen.getByRole('menu', { name: 'Acoes' })).toBeInTheDocument();
      expect(pai).toHaveFocus();
    });

    it('fecha so o submenu com Esc e o menu inteiro ao escolher', () => {
      const pai = abrir();
      fireEvent.click(pai);
      fireEvent.keyDown(screen.getByRole('menuitem', { name: 'CSV' }), { key: 'Escape' });

      expect(screen.getByRole('menu', { name: 'Acoes' })).toBeInTheDocument();
      expect(pai).toHaveFocus();

      fireEvent.click(pai);
      fireEvent.click(screen.getByRole('menuitem', { name: 'CSV' }));

      expect(exportar).toHaveBeenCalledOnce();
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Acoes' })).toHaveFocus();
    });

    it('troca de submenu sem perder o foco, e o novo recebe o foco pelo clique', () => {
      render(
        <Menu
          label="Acoes"
          items={[
            { key: 'colunas', label: 'Colunas', items: [{ key: 'nome', label: 'Nome' }] },
            { key: 'densidade', label: 'Densidade', items: [{ key: 'compacta', label: 'Compacta' }] },
          ]}
        >
          <Button>Acoes</Button>
        </Menu>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Acoes' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Colunas' }));
      expect(screen.getByRole('menuitem', { name: 'Nome' })).toHaveFocus();

      fireEvent.click(screen.getByRole('menuitem', { name: 'Densidade' }));

      expect(screen.queryByRole('menu', { name: 'Colunas' })).not.toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: 'Compacta' })).toHaveFocus();
    });

    it('fecha tudo no clique fora, e nao no clique dentro do submenu', () => {
      render(
        <>
          <Menu label="Acoes" items={comSubmenu}>
            <Button>Acoes</Button>
          </Menu>
          <button type="button">Fora</button>
        </>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Acoes' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Exportar' }));
      const clicar = (alvo: Element) => {
        fireEvent.pointerDown(alvo);
        fireEvent.mouseDown(alvo);
        fireEvent.pointerUp(alvo);
        fireEvent.mouseUp(alvo);
      };

      clicar(screen.getByRole('menu', { name: 'Exportar' }));
      expect(screen.getByRole('menu', { name: 'Acoes' })).toBeInTheDocument();

      clicar(screen.getByRole('button', { name: 'Fora' }));
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('abre ao passar o ponteiro, depois de uma espera, e fecha ao passar a outro item', () => {
      vi.useFakeTimers();
      const pai = abrir();

      fireEvent.pointerEnter(pai);
      expect(screen.queryByRole('menu', { name: 'Exportar' })).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(200));
      expect(screen.getByRole('menu', { name: 'Exportar' })).toBeInTheDocument();

      fireEvent.pointerEnter(screen.getByRole('menuitem', { name: 'Editar' }));
      fireEvent.pointerEnter(screen.getByRole('menu', { name: 'Exportar' }));
      act(() => vi.advanceTimersByTime(200));
      expect(screen.getByRole('menu', { name: 'Exportar' })).toBeInTheDocument();

      fireEvent.pointerEnter(screen.getByRole('menuitem', { name: 'Editar' }));
      act(() => vi.advanceTimersByTime(200));
      expect(screen.queryByRole('menu', { name: 'Exportar' })).not.toBeInTheDocument();
      vi.useRealTimers();
    });
  });
});
