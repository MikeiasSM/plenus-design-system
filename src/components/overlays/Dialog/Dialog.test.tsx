import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Button } from '../../actions/Button';
import { Dialog } from './Dialog';
import styles from './Dialog.module.css';
import { pressionar, soltar } from '../../../test/ponteiro';

function transbordar() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private aviso: () => void) {}
      observe() {
        this.aviso();
      }
      disconnect() {}
    },
  );
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, value: 400 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 100 });
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight');
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
});

function Host({ dismissable = true }: { dismissable?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button onClick={() => setOpen(true)}>Abrir</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        dismissable={dismissable}
        title="Confirmar exclusao"
        description="Esta acao nao pode ser desfeita."
        footer={<Button onClick={() => setOpen(false)}>Cancelar</Button>}
      >
        Corpo do dialogo.
      </Dialog>
    </div>
  );
}

describe('Dialog', () => {
  it('nao renderiza nada enquanto esta fechado', () => {
    render(<Host />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('expoe nome e descricao acessiveis quando aberto', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));

    const dialogo = screen.getByRole('dialog', { name: 'Confirmar exclusao' });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(dialogo).toHaveAccessibleDescription('Esta acao nao pode ser desfeita.');
  });

  it('fecha pelo Escape e devolve o foco a quem abriu', () => {
    render(<Host />);
    const abrir = screen.getByRole('button', { name: 'Abrir' });
    // Um clique real foca o botao; fireEvent nao, e o restoreFocus depende disso.
    abrir.focus();
    fireEvent.click(abrir);

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  it('fecha pelo botao de fechar', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('omite o botao de fechar e ignora o Escape quando nao e dispensavel', () => {
    render(<Host dismissable={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));

    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('esconde o restante da pagina da tecnologia assistiva', () => {
    render(<Host />);
    const abrir = screen.getByRole('button', { name: 'Abrir' });
    fireEvent.click(abrir);

    expect(abrir.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('leva id, data-* e classe ao elemento do dialogo', () => {
    render(<Dialog className="largo" data-origem="cadastro" id="dialogo-cadastro" open title="Cadastro" />);

    const dialogo = screen.getByRole('dialog', { name: 'Cadastro' });

    expect(dialogo).toHaveAttribute('id', 'dialogo-cadastro');
    expect(dialogo).toHaveAttribute('data-origem', 'cadastro');
    expect(dialogo).toHaveClass('largo');
  });

  it('assume o papel de alerta na confirmacao que exige resposta', () => {
    render(
      <Dialog open role="alertdialog" title="Excluir documento">
        Esta acao nao pode ser desfeita.
      </Dialog>,
    );

    expect(screen.getByRole('alertdialog', { name: 'Excluir documento' })).toHaveAttribute('aria-modal', 'true');
  });

  it('desenha o icone so quando informado, fora da leitura', () => {
    const { rerender } = render(<Dialog open title="Nova secao" />);

    expect(document.querySelector(`.${styles.icon}`)).toBeNull();

    rerender(<Dialog icon={<svg data-testid="icone" />} open title="Nova secao" />);

    expect(screen.getByTestId('icone').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByRole('dialog', { name: 'Nova secao' })).toBeInTheDocument();
  });

  it('separa o cabecalho por linha so quando ha corpo embaixo dele', () => {
    const { rerender } = render(<Dialog open title="Publicar" />);

    expect(document.querySelector('header')).not.toHaveClass(styles.headerDivided!);

    rerender(
      <Dialog open title="Publicar">
        Corpo
      </Dialog>,
    );

    expect(document.querySelector('header')).toHaveClass(styles.headerDivided!);
  });

  it('controlado, avisa o fechamento mas so fecha quando o produto muda open', () => {
    const onOpenChange = vi.fn();
    render(<Dialog onOpenChange={onOpenChange} open title="Publicar" />);

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('dialog', { name: 'Publicar' })).toBeInTheDocument();
  });

  it('sem controle, abre pelo defaultOpen e fecha sozinho', () => {
    render(<Dialog defaultOpen title="Publicar" />);

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  describe('onBeforeClose', () => {
    it('devolver false mantem aberto no Esc, no veu e no botao Fechar', () => {
      const onBeforeClose = vi.fn(() => false);
      const onOpenChange = vi.fn();
      render(<Dialog onBeforeClose={onBeforeClose} onOpenChange={onOpenChange} open title="Editar" />);

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      pressionar(document.body);
      soltar(document.body);
      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

      expect(onBeforeClose).toHaveBeenCalledTimes(3);
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('devolver true fecha', () => {
      render(<Dialog defaultOpen onBeforeClose={() => true} title="Editar" />);

      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('espera a promessa e so fecha se ela resolver true', async () => {
      let responder: (permitir: boolean) => void = () => {};
      const onBeforeClose = vi.fn(() => new Promise<boolean>((resolve) => (responder = resolve)));
      render(<Dialog defaultOpen onBeforeClose={onBeforeClose} title="Editar" />);

      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

      expect(onBeforeClose).toHaveBeenCalledOnce();
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      await act(async () => responder(false));
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
      await act(async () => responder(true));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('a resposta de um pedido antigo não fecha o diálogo reaberto, e o Esc dele volta a consultar', async () => {
      let responder: (permitir: boolean) => void = () => {};
      const onBeforeClose = vi.fn(() => new Promise<boolean>((resolve) => (responder = resolve)));
      const onOpenChange = vi.fn();
      const { rerender } = render(
        <Dialog onBeforeClose={onBeforeClose} onOpenChange={onOpenChange} open title="Editar" />,
      );

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      const antiga = responder;
      rerender(<Dialog onBeforeClose={onBeforeClose} onOpenChange={onOpenChange} open={false} title="Editar" />);
      rerender(<Dialog onBeforeClose={onBeforeClose} onOpenChange={onOpenChange} open title="Editar" />);

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      expect(onBeforeClose).toHaveBeenCalledTimes(2);

      await act(async () => antiga(true));

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('a rejeição conta como não fechar e não vira rejeição sem tratamento', async () => {
      const semTratamento = vi.fn();
      const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
      process.on('unhandledRejection', semTratamento);
      const onBeforeClose = vi.fn(() => Promise.reject<boolean>(new Error('falhou')));
      render(<Dialog defaultOpen onBeforeClose={onBeforeClose} title="Editar" />);

      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      process.off('unhandledRejection', semTratamento);

      expect(semTratamento).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
      expect(onBeforeClose).toHaveBeenCalledTimes(2);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      erro.mockRestore();
    });

    it('com a consulta pendente, o Esc e o clique fora não abrem outra', () => {
      const onBeforeClose = vi.fn(() => new Promise<boolean>(() => {}));
      render(<Dialog defaultOpen onBeforeClose={onBeforeClose} title="Editar" />);

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      pressionar(document.body);
      soltar(document.body);

      expect(onBeforeClose).toHaveBeenCalledOnce();
    });

    it('nao e consultado quando o produto muda open', () => {
      const onBeforeClose = vi.fn(() => false);
      const { rerender } = render(<Dialog onBeforeClose={onBeforeClose} open title="Editar" />);

      rerender(<Dialog onBeforeClose={onBeforeClose} open={false} title="Editar" />);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onBeforeClose).not.toHaveBeenCalled();
    });
  });

  it('o tamanho xl alarga o dialogo', () => {
    render(<Dialog open size="xl" title="Importar" />);

    expect(screen.getByRole('dialog')).toHaveClass(styles.xl!);
  });

  describe('sem titulo', () => {
    it('toma o nome do aria-label e nao desenha cabecalho nem o botao de fechar', () => {
      render(
        <Dialog aria-label="Buscar no sistema" open>
          <input aria-label="Termo" />
        </Dialog>,
      );

      expect(screen.getByRole('dialog', { name: 'Buscar no sistema' })).not.toHaveAttribute('aria-labelledby');
      expect(document.querySelector('header')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();
    });

    it('fecha pelo Esc, que passa a ser a saida pelo teclado', () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog aria-label="Buscar no sistema" onOpenChange={onOpenChange} open>
          <input aria-label="Termo" />
        </Dialog>,
      );

      fireEvent.keyDown(screen.getByRole('textbox', { name: 'Termo' }), { key: 'Escape' });

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('exige o aria-label quando falta o titulo', () => {
      // @ts-expect-error sem titulo, o nome acessivel e obrigatorio
      const semNome = <Dialog open />;
      // @ts-expect-error titulo e aria-label nao se somam: o nome e um so
      const comOsDois = <Dialog aria-label="Busca" open title="Busca" />;

      expect([semNome, comOsDois]).toHaveLength(2);
    });
  });

  it('com description, soma o aria-describedby do produto ao da descricao', () => {
    const { rerender } = render(
      <Dialog aria-describedby="nota" description="Esta acao nao pode ser desfeita." open title="Excluir">
        Corpo
      </Dialog>,
    );

    const descricao = screen.getByText('Esta acao nao pode ser desfeita.');
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', `${descricao.id} nota`);

    rerender(
      <Dialog aria-describedby="nota" open title="Excluir">
        Corpo
      </Dialog>,
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', 'nota');
  });

  it('soma os manipuladores de teclado e foco do produto aos do dialogo, e o Esc continua fechando', () => {
    const onKeyDown = vi.fn();
    const onKeyUp = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Dialog
        onBlur={onBlur}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onOpenChange={onOpenChange}
        open
        title="Editar"
      >
        <input aria-label="Nome" />
      </Dialog>,
    );
    const campo = screen.getByRole('textbox', { name: 'Nome' });

    fireEvent.focus(campo);
    fireEvent.keyUp(campo, { key: 'a' });
    fireEvent.blur(campo);
    fireEvent.keyDown(campo, { key: 'Escape' });

    expect(onFocus).toHaveBeenCalled();
    expect(onKeyUp).toHaveBeenCalledOnce();
    expect(onBlur).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  describe('titulo e descricao como no', () => {
    it('o titulo com enfase nomeia o dialogo e o corpo que rola, e a descricao o descreve', async () => {
      transbordar();
      render(
        <Dialog
          description={
            <>
              O pedido <strong>12</strong> sai da lista.
            </>
          }
          open
          title={
            <>
              Excluir <em>Pedido 12</em>
            </>
          }
        >
          Texto longo.
        </Dialog>,
      );

      const dialogo = screen.getByRole('dialog', { name: 'Excluir Pedido 12' });

      expect(dialogo).toHaveAccessibleDescription('O pedido 12 sai da lista.');
      expect(await screen.findByRole('region', { name: 'Conteúdo de Excluir Pedido 12' })).toHaveAttribute(
        'tabindex',
        '0',
      );
    });

    it('sem titulo, o corpo que rola continua nomeado pelo aria-label', async () => {
      transbordar();
      render(
        <Dialog aria-label="Buscar no sistema" open>
          Texto longo.
        </Dialog>,
      );

      expect(await screen.findByRole('region', { name: 'Conteúdo de Buscar no sistema' })).toBeInTheDocument();
    });
  });

  it('com flush, o corpo perde o respiro interno', () => {
    const { rerender } = render(
      <Dialog open title="Itens">
        Corpo
      </Dialog>,
    );
    expect(screen.getByText('Corpo')).not.toHaveClass(styles.bodyFlush!);

    rerender(
      <Dialog flush open title="Itens">
        Corpo
      </Dialog>,
    );
    expect(screen.getByText('Corpo')).toHaveClass(styles.bodyFlush!);
  });

  it('placement top prende o cartao perto do topo; o padrao continua centralizado', () => {
    const { rerender } = render(<Dialog open title="Buscar" />);
    expect(screen.getByRole('dialog')).not.toHaveClass(styles.top!);

    rerender(<Dialog open placement="top" title="Buscar" />);
    expect(screen.getByRole('dialog')).toHaveClass(styles.top!);
  });

  describe('help', () => {
    it('fica ao lado do titulo, fora do h2 e do nome do dialogo, e o foco inicial continua no Fechar', () => {
      render(<Dialog help="Os campos com asterisco são obrigatórios." open title="Cadastro" />);

      const ajuda = screen.getByRole('button', { name: 'Ajuda' });

      expect(screen.getByRole('dialog', { name: 'Cadastro' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Cadastro' })).not.toContainElement(ajuda);
      expect(ajuda).toHaveAttribute('type', 'button');
      expect(ajuda).not.toHaveAccessibleDescription();
      expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('com help, o campo com autoFocus continua com o foco inicial', () => {
      render(
        <Dialog help="Ajuda" open title="Cadastro">
          <input aria-label="Nome" autoFocus />
        </Dialog>,
      );

      expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveFocus();
    });

    it('o Tab leva ao botao de ajuda, que abre a dica como descricao, e o Escape fecha so a dica', async () => {
      const user = userEvent.setup();
      render(<Dialog help="Os campos com asterisco são obrigatórios." open title="Cadastro" />);
      const ajuda = screen.getByRole('button', { name: 'Ajuda' });

      await user.tab({ shift: true });

      expect(ajuda).toHaveFocus();
      expect(screen.getByRole('tooltip')).toHaveTextContent('Os campos com asterisco são obrigatórios.');
      expect(ajuda).toHaveAccessibleName('Ajuda');
      expect(ajuda).toHaveAccessibleDescription('Os campos com asterisco são obrigatórios.');

      await user.keyboard('{Enter}');

      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await user.keyboard('{Escape}');

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Cadastro' })).toBeInTheDocument();
    });

    it('sem help, o titulo continua sozinho no cabecalho', () => {
      render(<Dialog open title="Cadastro" />);

      expect(screen.queryByRole('button', { name: 'Ajuda' })).not.toBeInTheDocument();
      expect(document.querySelector(`.${styles.titleRow}`)).toBeNull();
    });
  });

  describe('corpo que rola', () => {
    it('fica focável e nomeado quando transborda, sem tirar o foco inicial do botão de fechar', async () => {
      transbordar();
      render(
        <Dialog open title="Termos">
          Texto longo.
        </Dialog>,
      );

      const corpo = await screen.findByRole('region', { name: 'Conteúdo de Termos' });

      expect(corpo).toHaveAttribute('tabindex', '0');
      expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus();
    });

    it('não ganha tabindex quando o conteúdo cabe', () => {
      render(
        <Dialog open title="Termos">
          Texto curto.
        </Dialog>,
      );

      expect(screen.queryByRole('region')).not.toBeInTheDocument();
    });

    it('não ganha tabindex quando há algo focável dentro', () => {
      transbordar();
      render(
        <Dialog open title="Termos">
          <input aria-label="Nome" />
        </Dialog>,
      );

      expect(screen.queryByRole('region')).not.toBeInTheDocument();
    });
  });
});
