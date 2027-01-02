import { act, createRef, StrictMode, type ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { Dialog } from '../../overlays/Dialog';
import { violacoesDeAcessibilidade } from '../../../test/conformidade/axe';
import { LinkList, type LinkListGroupProps } from './LinkList';

function Lista({ current, ...props }: Partial<LinkListGroupProps> & { current?: string }) {
  return (
    <LinkList>
      <LinkList.Group collapsible title="Cadastros" {...props}>
        <LinkList.Item aria-current={current === 'a' ? 'page' : undefined} href="/a" title="Clientes" />
        <>
          {[<LinkList.Item aria-current={current === 'b' ? 'page' : false} href="/b" key="b" title="Fornecedores" />]}
        </>
      </LinkList.Group>
      <LinkList.Group collapsible title="Ajustes">
        <LinkList.Item aria-current={current === 'c' ? true : undefined} href="/c" title="Perfil" />
      </LinkList.Group>
    </LinkList>
  );
}

const botao = (name: string) => screen.getByRole('button', { name });
const aberto = (name: string) => botao(name).getAttribute('aria-expanded') === 'true';

describe('LinkList.Group', () => {
  it('nasce fechado, com o botão ligado ao painel e a lista nomeada depois de aberto', async () => {
    const onExpandedChange = vi.fn();
    const user = userEvent.setup();
    render(<Lista onExpandedChange={onExpandedChange} />);

    const button = botao('Cadastros');
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    expect(panel).toHaveAttribute('hidden');
    expect(screen.queryByRole('link', { name: 'Clientes' })).toBeNull();

    await user.click(button);
    expect(aberto('Cadastros')).toBe(true);
    expect(screen.getByRole('list', { name: 'Cadastros' })).toContainElement(
      screen.getByRole('link', { name: 'Clientes' }),
    );
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);

    await user.keyboard('{Enter}');
    expect(aberto('Cadastros')).toBe(false);
    await user.keyboard(' ');
    expect(aberto('Cadastros')).toBe(true);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Clientes' })).toHaveFocus();
  });

  it('respeita defaultExpanded e o modo controlado', async () => {
    const onExpandedChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Lista defaultExpanded />);
    expect(aberto('Cadastros')).toBe(true);

    rerender(<Lista expanded={false} key="c" onExpandedChange={onExpandedChange} />);
    await user.click(botao('Cadastros'));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(aberto('Cadastros')).toBe(false);

    rerender(<Lista expanded key="c" onExpandedChange={onExpandedChange} />);
    expect(aberto('Cadastros')).toBe(true);
  });

  it('abre pelo item atual, também em fragmento e array, sem avisar e sem reabrir o que foi fechado', async () => {
    const onExpandedChange = vi.fn();
    const user = userEvent.setup();
    const tree = (current?: string) => (
      <StrictMode>
        <Lista current={current} onExpandedChange={onExpandedChange} />
      </StrictMode>
    );
    const { rerender } = render(tree('b'));
    expect(aberto('Cadastros')).toBe(true);
    expect(aberto('Ajustes')).toBe(false);

    await user.click(botao('Cadastros'));
    rerender(tree('b'));
    expect(aberto('Cadastros')).toBe(false);

    rerender(tree('c'));
    expect(aberto('Ajustes')).toBe(true);

    onExpandedChange.mockClear();
    rerender(tree('a'));
    expect(aberto('Cadastros')).toBe(true);
    expect(aberto('Ajustes')).toBe(true);
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it('não abre pelo item atual no modo controlado', () => {
    render(<Lista current="a" expanded={false} />);
    expect(aberto('Cadastros')).toBe(false);
  });

  it('sem collapsible, é um cabeçalho fixo que nomeia a lista', () => {
    render(<Lista collapsible={false} expanded={false} headingLevel={3} />);

    expect(screen.queryByRole('button', { name: 'Cadastros' })).toBeNull();
    expect(screen.getByRole('heading', { level: 3, name: 'Cadastros' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Cadastros' })).toBeInTheDocument();
  });

  it('põe overline e trailing no nome, o ícone fora dele e o título em volta do botão', () => {
    const ref = createRef<HTMLLIElement>();
    render(
      <LinkList layout="grid">
        <LinkList.Group
          className="meu"
          collapsible
          headingLevel={2}
          icon={<svg data-testid="icone" />}
          overline="base"
          ref={ref}
          title="Cadastros"
          trailing="3"
        >
          <LinkList.Item href="/a" title="Clientes" />
        </LinkList.Group>
      </LinkList>,
    );

    const button = screen.getByRole('button', { name: 'base Cadastros 3' });
    expect(button.closest('h2')).not.toBeNull();
    expect(screen.getByTestId('icone').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(ref.current).toHaveClass('meu');
    expect(ref.current!.querySelector('ul')).toHaveAttribute('data-layout', 'grid');
  });

  it('usa o componente de link da lista no grupo', () => {
    const Link = ({ children, ...props }: { children?: ReactNode; href?: string }) => (
      <a data-app="" {...props}>
        {children}
      </a>
    );
    render(
      <LinkList as={Link}>
        <LinkList.Group title="G">
          <LinkList.Item href="/a" title="A" />
        </LinkList.Group>
      </LinkList>,
    );
    expect(screen.getByRole('link', { name: 'A' })).toHaveAttribute('data-app');
  });

  it('abre pela busca da página e avisa', async () => {
    const onExpandedChange = vi.fn();
    const { unmount } = render(<Lista onExpandedChange={onExpandedChange} />);
    const panel = document.getElementById(botao('Cadastros').getAttribute('aria-controls')!)!;
    expect(panel).toHaveAttribute('hidden', 'until-found');

    await act(async () => {
      panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
    });
    expect(aberto('Cadastros')).toBe(true);
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(panel).not.toHaveAttribute('hidden');

    unmount();
    panel.dispatchEvent(new Event('beforematch'));
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
  });

  it('volta a ficar oculto quando o produto recusa a abertura pela busca', async () => {
    const onExpandedChange = vi.fn();
    render(<Lista expanded={false} onExpandedChange={onExpandedChange} />);
    const panel = document.getElementById(botao('Cadastros').getAttribute('aria-controls')!)!;

    act(() => {
      panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
      panel.removeAttribute('hidden');
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));

    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(panel).toHaveAttribute('hidden', 'until-found');
  });

  it('a tecla segurada não abre e fecha sem parar', () => {
    render(<Lista />);

    expect(fireEvent.keyDown(botao('Cadastros'), { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(botao('Cadastros'), { key: 'Enter', repeat: true })).toBe(false);
  });

  it('fechado por fora com o foco dentro, devolve o foco ao cabeçalho', () => {
    const { rerender } = render(<Lista expanded />);
    screen.getByRole('link', { name: 'Clientes' }).focus();

    rerender(<Lista expanded={false} />);
    expect(botao('Cadastros')).toHaveFocus();
  });

  it('dentro de um Dialog, Esc continua fechando o diálogo', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Dialog onOpenChange={onClose} open title="Atalhos">
        <Lista />
      </Dialog>,
    );

    await user.click(botao('Cadastros'));
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledWith(false);
  });

  it('desenha no servidor e não tem violação de acessibilidade', async () => {
    expect(renderToString(<Lista current="a" />)).toContain('aria-expanded="true"');

    const { container } = render(
      <nav aria-label="Áreas">
        <Lista current="a" headingLevel={2} />
      </nav>,
    );
    expect(await violacoesDeAcessibilidade(container)).toEqual([]);
  });
});
