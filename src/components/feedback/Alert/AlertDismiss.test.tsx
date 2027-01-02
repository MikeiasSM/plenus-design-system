import { resolve } from 'node:path';
import { useRef, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { violacoesDeAcessibilidade } from '../../../test/conformidade/axe';
import { lerCss } from '../../../test/folha';
import { Button } from '../../actions/Button';
import { Dialog } from '../../overlays/Dialog';
import { Alert } from './Alert';

const fechar = (nome = 'Fechar aviso') => screen.getByRole('button', { name: nome });

function Avisos({
  nomes = ['Um', 'Dois', 'Três'],
  comRef = false,
  demora = false,
  onDismiss,
}: {
  nomes?: string[];
  comRef?: boolean;
  demora?: boolean;
  onDismiss?: (nome: string) => void;
}) {
  const [abertos, setAbertos] = useState(nomes);
  const destino = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button type="button">Antes</button>
      <div>
        {abertos.map((nome) => (
          <Alert
            action={<button type="button">Ver {nome}</button>}
            dismissLabel={`Fechar: ${nome}`}
            key={nome}
            onDismiss={() => {
              onDismiss?.(nome);
              const tirar = () => setAbertos((atuais) => atuais.filter((outro) => outro !== nome));
              if (demora) {
                setTimeout(tirar, 10);
              } else {
                tirar();
              }
            }}
            returnFocusRef={comRef ? destino : undefined}
          >
            {nome}
          </Alert>
        ))}
      </div>
      <button ref={destino} type="button">
        Depois
      </button>
    </>
  );
}

describe('Alert com onDismiss', () => {
  it('sem onDismiss não há botão, atributo nem classe nova', () => {
    const { container } = render(<Alert title="Aviso">Texto.</Alert>);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveAttribute('data-alert-dismissible');
    expect(Array.from(container.firstElementChild!.children).map((filho) => filho.tagName)).toEqual(['STRONG', 'DIV']);
  });

  it('nomeia o botão por "Fechar aviso" ou por dismissLabel e não some sozinho', async () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Alert onDismiss={onDismiss}>Texto.</Alert>);

    await userEvent.click(fechar());
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toHaveTextContent('Texto.');
    expect(fechar()).toHaveFocus();

    rerender(
      <Alert dismissLabel="Dispensar o prazo" onDismiss={onDismiss}>
        Texto.
      </Alert>,
    );
    expect(fechar('Dispensar o prazo')).toBeInTheDocument();
  });

  it('vem depois da ação na ordem do Tab', async () => {
    render(<Avisos nomes={['Um']} />);

    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Ver Um' })).toHaveFocus();
    await userEvent.tab();
    expect(fechar('Fechar: Um')).toHaveFocus();
  });

  it('chama uma vez no clique duplo e na tecla segurada', () => {
    const onDismiss = vi.fn();
    render(<Alert onDismiss={onDismiss}>Texto.</Alert>);

    fireEvent.click(fechar(), { detail: 1 });
    fireEvent.click(fechar(), { detail: 2 });
    expect(onDismiss).toHaveBeenCalledOnce();

    expect(fireEvent.keyDown(fechar(), { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(fechar(), { key: ' ', repeat: true })).toBe(false);
  });

  it('leva o foco ao fechar do aviso seguinte', async () => {
    render(<Avisos />);

    act(() => fechar('Fechar: Um').focus());
    await act(async () => {
      fireEvent.click(document.activeElement!);
    });

    expect(fechar('Fechar: Dois')).toHaveFocus();
  });

  it('sem aviso seguinte, volta ao elemento de onde o foco veio', async () => {
    render(<Avisos nomes={['Um']} />);

    screen.getByRole('button', { name: 'Depois' }).focus();
    await userEvent.tab({ shift: true });
    await act(async () => {
      fireEvent.click(document.activeElement!);
    });

    expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus();
  });

  it('sem origem, vai ao próximo focável da página e, no fim dela, ao anterior', async () => {
    const { unmount } = render(<Avisos nomes={['Um']} />);

    act(() => fechar('Fechar: Um').focus());
    await act(async () => {
      fireEvent.click(document.activeElement!);
    });
    expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus();
    unmount();

    function Ultimo() {
      const [aberto, setAberto] = useState(true);
      return (
        <>
          <button type="button">Antes</button>
          {aberto && <Alert onDismiss={() => setAberto(false)}>Texto.</Alert>}
        </>
      );
    }
    render(<Ultimo />);
    act(() => fechar().focus());
    await act(async () => {
      fireEvent.click(document.activeElement!);
    });
    expect(screen.getByRole('button', { name: 'Antes' })).toHaveFocus();
  });

  it('fechados em sequência, o último devolve o foco à origem do primeiro', async () => {
    render(<Avisos />);

    act(() => screen.getByRole('button', { name: 'Antes' }).focus());
    await userEvent.tab();
    await userEvent.tab();
    for (const nome of ['Um', 'Dois', 'Três']) {
      expect(fechar(`Fechar: ${nome}`)).toHaveFocus();
      await userEvent.keyboard('{Enter}');
    }

    expect(screen.getByRole('button', { name: 'Antes' })).toHaveFocus();
  });

  it('a troca de janela com o foco no aviso não apaga a origem', async () => {
    render(<Avisos nomes={['Um']} />);

    act(() => screen.getByRole('button', { name: 'Antes' }).focus());
    await userEvent.tab();
    await userEvent.tab();
    fireEvent.focusOut(document.activeElement!, { relatedTarget: null });
    fireEvent.focusIn(document.activeElement!, { relatedTarget: null });
    await userEvent.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Antes' })).toHaveFocus();
  });

  it('o segundo clique do duplo não aciona o que sobe para o lugar do botão', async () => {
    const onDismiss = vi.fn();
    render(<Avisos nomes={['Um']} onDismiss={onDismiss} />);
    const clicou = vi.fn();
    const depois = screen.getByRole('button', { name: 'Depois' });
    depois.addEventListener('click', clicou);

    await act(async () => fireEvent.click(fechar('Fechar: Um'), { detail: 1 }));
    fireEvent.click(depois, { detail: 2 });
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(clicou).not.toHaveBeenCalled();

    fireEvent.click(depois, { detail: 1 });
    expect(clicou).toHaveBeenCalledOnce();
  });

  it('returnFocusRef vence o padrão, também com o foco na ação', async () => {
    render(<Avisos comRef />);

    act(() => screen.getByRole('button', { name: 'Ver Um' }).focus());
    await act(async () => fireEvent.click(fechar('Fechar: Um')));

    expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus();
  });

  it('a tecla ainda segurada não aciona quem recebeu o foco', async () => {
    render(<Avisos comRef />);
    const depois = screen.getByRole('button', { name: 'Depois' });

    act(() => fechar('Fechar: Um').focus());
    await act(async () => fireEvent.click(fechar('Fechar: Um')));

    expect(fireEvent.keyDown(depois, { key: 'Enter', repeat: true })).toBe(false);
    fireEvent.keyUp(depois, { key: 'Enter' });
    expect(fireEvent.keyDown(depois, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(depois, { key: 'Enter', repeat: true })).toBe(true);
  });

  it('não vai a destino oculto nem desabilitado', async () => {
    function Tela() {
      const [aberto, setAberto] = useState(true);
      const destino = useRef<HTMLButtonElement>(null);
      return (
        <>
          {aberto && (
            <Alert onDismiss={() => setAberto(false)} returnFocusRef={destino}>
              Texto.
            </Alert>
          )}
          <button ref={destino} style={{ display: 'none' }} type="button">
            Oculto
          </button>
          <button disabled type="button">
            Desabilitado
          </button>
          <button type="button">Livre</button>
        </>
      );
    }
    render(<Tela />);

    await userEvent.click(fechar());

    expect(screen.getByRole('button', { name: 'Livre' })).toHaveFocus();
  });

  it('espera o produto que demora e não mexe no foco que já saiu do aviso', async () => {
    vi.useFakeTimers();
    render(<Avisos demora />);

    act(() => fechar('Fechar: Um').focus());
    fireEvent.click(fechar('Fechar: Um'));
    expect(fechar('Fechar: Um')).toHaveFocus();
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(fechar('Fechar: Dois')).toHaveFocus();

    fireEvent.click(fechar('Fechar: Dois'));
    act(() => screen.getByRole('button', { name: 'Antes' }).focus());
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(screen.getByRole('button', { name: 'Antes' })).toHaveFocus();
    vi.useRealTimers();
  });

  it('dentro de um Dialog, o foco não sai dele', async () => {
    function Tela() {
      const [aberto, setAberto] = useState(true);
      const fora = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={fora} type="button">
            Fora
          </button>
          <Dialog onOpenChange={() => {}} open title="Cadastro">
            {aberto && (
              <Alert onDismiss={() => setAberto(false)} returnFocusRef={fora}>
                Texto.
              </Alert>
            )}
            <Button>Salvar</Button>
          </Dialog>
        </>
      );
    }
    render(<Tela />);

    act(() => fechar().focus());
    await act(async () => {
      fireEvent.click(document.activeElement!);
    });

    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).not.toBe(document.body);
  });

  it('em StrictMode não move o foco sem o aviso sair, e desmonta sem erro', async () => {
    const onDismiss = vi.fn();
    const { unmount } = render(<Alert onDismiss={onDismiss}>Texto.</Alert>, { reactStrictMode: true });

    await userEvent.click(fechar());
    expect(fechar()).toHaveFocus();
    await act(async () => unmount());
  });

  it('renderiza no servidor e passa no axe', async () => {
    expect(renderToString(<Alert onDismiss={() => {}}>Texto.</Alert>)).toContain('aria-label="Fechar aviso"');

    const { container } = render(
      <Alert onDismiss={() => {}} title="Prazo" tone="warning">
        Texto.
      </Alert>,
    );
    expect(await act(() => violacoesDeAcessibilidade(container))).toEqual([]);
  });

  it('o botão usa a cor do tom, no ícone e no foco', () => {
    const css = lerCss(resolve(process.cwd(), 'src/components/feedback/Alert/Alert.module.css'));

    expect(css).toMatch(/color: inherit/);
    expect(css).toMatch(/outline: 2px solid currentColor/);
  });
});
