import { lerCss } from '../../../test/folha';
import { resolve } from 'node:path';
import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { regrasDaFolha } from '../../../test/folha';
import { Table } from './Table';
import styles from './Table.module.css';

interface Membro {
  id: string;
  nome: string;
  status: string;
}

const membros: Membro[] = [
  { id: '1', nome: 'Ana Prado', status: 'Ativo' },
  { id: '2', nome: 'Bruno Dias', status: 'Convidado' },
  { id: '3', nome: 'Célia Nunes', status: 'Inativo' },
];

function montar(props: Partial<React.ComponentProps<typeof Table>> = {}, itens: Membro[] = membros) {
  return render(
    <Table label="Membros" rows={itens} {...props}>
      <Table.Header>
        <Table.Column id="nome" sortable>
          Nome
        </Table.Column>
        <Table.Column id="status" help="Situação do convite">
          Status
        </Table.Column>
        <Table.Column id="acoes" align="end" hideBelow="md">
          Ações
        </Table.Column>
      </Table.Header>
      <Table.Body emptyTitle="Nenhum membro encontrado" items={itens}>
        {(membro) => (
          <Table.Row id={membro.id} label={'Selecionar ' + membro.nome}>
            <Table.Cell>{membro.nome}</Table.Cell>
            <Table.Cell>{membro.status}</Table.Cell>
            <Table.Cell align="end" hideBelow="md" />
          </Table.Row>
        )}
      </Table.Body>
    </Table>,
  );
}

describe('Table', () => {
  it('usa marcacao tabular semantica e nomeia a tabela', () => {
    montar();

    expect(screen.getByRole('table', { name: 'Membros' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(3);
    expect(screen.getAllByRole('row')).toHaveLength(4);
  });

  it('anuncia a coluna ordenavel e ignora as demais', () => {
    montar();

    expect(screen.getByRole('columnheader', { name: /Nome/ })).toHaveAttribute('aria-sort', 'none');
    expect(screen.getByRole('columnheader', { name: /Status/ })).not.toHaveAttribute('aria-sort');
  });

  it('alterna a direcao ao acionar a mesma coluna', () => {
    const ordenou = vi.fn();
    montar({ onSortChange: ordenou });

    const gatilho = screen.getByRole('button', { name: /Nome/ });

    fireEvent.click(gatilho);
    expect(ordenou).toHaveBeenLastCalledWith({ column: 'nome', direction: 'ascending' });
    expect(screen.getByRole('columnheader', { name: /Nome/ })).toHaveAttribute('aria-sort', 'ascending');

    fireEvent.click(gatilho);
    expect(ordenou).toHaveBeenLastCalledWith({ column: 'nome', direction: 'descending' });
    expect(screen.getByRole('columnheader', { name: /Nome/ })).toHaveAttribute('aria-sort', 'descending');
  });

  it('respeita a ordenacao controlada sem decidir por conta propria', () => {
    const ordenou = vi.fn();
    montar({ sort: { column: 'nome', direction: 'descending' }, onSortChange: ordenou });

    expect(screen.getByRole('columnheader', { name: /Nome/ })).toHaveAttribute('aria-sort', 'descending');

    fireEvent.click(screen.getByRole('button', { name: /Nome/ }));

    expect(ordenou).toHaveBeenLastCalledWith({ column: 'nome', direction: 'ascending' });
    expect(screen.getByRole('columnheader', { name: /Nome/ })).toHaveAttribute('aria-sort', 'descending');
  });

  it('anuncia o vazio ocupando a largura da tabela', () => {
    montar({}, []);

    const celula = screen.getByText('Nenhum membro encontrado').closest('td');
    expect(celula).toHaveAttribute('colspan', '3');
  });

  it('sem texto proprio, diz que nao ha registro e sugere rever a busca', () => {
    render(
      <Table label="Membros">
        <Table.Header>
          <Table.Column id="nome">Nome</Table.Column>
        </Table.Header>
        <Table.Body items={[]}>{() => null}</Table.Body>
      </Table>,
    );

    expect(screen.getByText('Nenhum registro encontrado')).toBeInTheDocument();
    expect(screen.getByText(/Se houver busca ou filtros aplicados/)).toBeInTheDocument();
  });

  it('anuncia o carregamento em vez do vazio, com o esqueleto fora da leitura', () => {
    const { container } = montar({ loading: true }, []);

    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
    expect(screen.queryByText('Nenhum membro encontrado')).not.toBeInTheDocument();
    expect(container.querySelector('tbody')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
  });

  it('no carregamento, o esqueleto ocupa as linhas que ja estavam na tela', () => {
    const { container } = montar({ loading: true });

    expect(container.querySelectorAll('tbody tr')).toHaveLength(membros.length);
    expect(screen.queryByText('Ana Prado')).not.toBeInTheDocument();
  });

  it('a ajuda da coluna e o botao "Ajuda", alcancado pelo Tab, com o texto como descricao na dica', async () => {
    const user = userEvent.setup();
    montar();
    const ajuda = screen.getByRole('button', { name: 'Ajuda' });

    expect(ajuda).toHaveAttribute('type', 'button');
    expect(ajuda).not.toHaveAccessibleDescription();

    await user.tab();
    await user.tab();

    expect(ajuda).toHaveFocus();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Situação do convite');
    expect(ajuda).toHaveAccessibleName('Ajuda');
    expect(ajuda).toHaveAccessibleDescription('Situação do convite');

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(ajuda).toHaveFocus();
  });

  it('pressionar a ajuda nao fecha a dica', async () => {
    const user = userEvent.setup();
    montar();
    const ajuda = screen.getByRole('button', { name: 'Ajuda' });

    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    await user.click(ajuda);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Situação do convite');
  });

  it('nao oferece selecao quando o modo e nenhum', () => {
    montar();

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('row')[1]).not.toHaveAttribute('aria-selected');
  });

  it('marca a linha e reporta os identificadores', () => {
    const escolheu = vi.fn();
    montar({ selectionMode: 'multiple', onSelectedIdsChange: escolheu });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' }));

    expect(escolheu).toHaveBeenLastCalledWith(['1']);
    expect(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' })).toBeChecked();
  });

  it('usa radio na selecao unica e substitui a escolha', () => {
    const escolheu = vi.fn();
    montar({ selectionMode: 'single', onSelectedIdsChange: escolheu });

    fireEvent.click(screen.getByRole('radio', { name: 'Selecionar Ana Prado' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Selecionar Bruno Dias' }));

    expect(escolheu).toHaveBeenLastCalledWith(['2']);
  });

  it('nomeia o cabecalho da coluna de selecao unica', () => {
    montar({ selectionMode: 'single' });

    expect(screen.getByRole('columnheader', { name: 'Seleção' })).toBeInTheDocument();
  });

  it('marca a faixa com Shift', () => {
    const escolheu = vi.fn();
    montar({ selectionMode: 'multiple', onSelectedIdsChange: escolheu });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Célia Nunes' }), { shiftKey: true });

    expect(escolheu).toHaveBeenLastCalledWith(['1', '2', '3']);
  });

  it('marca todas as linhas e mostra o indeterminado na escolha parcial', () => {
    const escolheu = vi.fn();
    montar({ selectionMode: 'multiple', onSelectedIdsChange: escolheu });

    const todas = screen.getByRole('checkbox', { name: 'Selecionar todas as linhas' }) as HTMLInputElement;

    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' }));
    expect(todas.indeterminate).toBe(true);

    fireEvent.click(todas);
    expect(escolheu).toHaveBeenLastCalledWith(['1', '2', '3']);
  });

  it('permite desligar o destaque da linha mantendo a marcacao', () => {
    montar({ selectionMode: 'multiple', highlightSelectedRow: false });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' }));

    const linha = screen.getAllByRole('row')[1];
    expect(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' })).toBeChecked();
    expect(linha.className).not.toContain('selected');
  });

  it('desmarca pela caixa na selecao unica, e anuncia a chave como chave', () => {
    const escolheu = vi.fn();
    montar({ selectionControl: 'toggle', selectionMode: 'single', onSelectedIdsChange: escolheu });

    const chave = screen.getByRole('switch', { name: 'Selecionar Ana Prado' });

    fireEvent.click(chave);
    fireEvent.click(chave);

    expect(escolheu).toHaveBeenLastCalledWith([]);
  });

  it('nao oferece marcar todas sem as linhas para marcar', () => {
    montar({ rows: undefined, selectionMode: 'multiple' });

    expect(screen.getByRole('checkbox', { name: 'Selecionar todas as linhas' })).toBeDisabled();
  });

  it('deixa a ajuda da coluna fora do botao de ordenacao', () => {
    render(
      <Table label="Membros" rows={membros}>
        <Table.Header>
          <Table.Column help="Nome civil" id="nome" sortable>
            Nome
          </Table.Column>
        </Table.Header>
        <Table.Body items={membros}>
          {(membro) => (
            <Table.Row id={membro.id}>
              <Table.Cell>{membro.nome}</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>,
    );

    const ajuda = screen.getByRole('button', { name: 'Ajuda' });
    const ordenar = screen.getByRole('button', { name: 'Nome' });

    expect(ajuda.parentElement?.closest('button')).toBeNull();
    expect(ordenar).not.toContainElement(ajuda);
    expect(ajuda.parentElement).toBe(ordenar.parentElement);
  });

  it('ajusta o vazio as colunas que ficaram', () => {
    function Tabela({ colunas }: { colunas: string[] }) {
      return (
        <Table label="Membros">
          <Table.Header>
            {colunas.map((coluna) => (
              <Table.Column id={coluna} key={coluna}>
                {coluna}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body emptyTitle="Vazio" items={[]}>
            {() => null}
          </Table.Body>
        </Table>
      );
    }

    const { rerender } = render(<Tabela colunas={['a', 'b', 'c']} />);
    rerender(<Tabela colunas={['a']} />);

    expect(screen.getByText('Vazio').closest('td')).toHaveAttribute('colspan', '1');
  });

  describe('cabecalho fixo', () => {
    function observarNaHora() {
      class Observador {
        constructor(private aviso: () => void) {}
        observe() {
          this.aviso();
        }
        disconnect() {}
      }

      Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, value: Observador });
    }

    afterEach(() => {
      Reflect.deleteProperty(globalThis, 'ResizeObserver');
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
    });

    it('deixa de ser conteiner de rolagem enquanto a tabela cabe, para o cabecalho colar na da pagina', () => {
      observarNaHora();
      const { container } = montar({ stickyHeader: true });

      expect(container.firstElementChild?.getAttribute('class')).toContain('noScroll');
    });

    it('rola por dentro a tabela que transborda, e o cabecalho cola nessa rolagem', () => {
      observarNaHora();
      Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, value: 900 });
      const { container } = montar({ stickyHeader: true });

      expect(container.firstElementChild?.getAttribute('class')).not.toContain('noScroll');
    });
  });

  it('comeca com a escolha inicial no modo nao controlado', () => {
    montar({ defaultSelectedIds: ['2'], selectionMode: 'multiple' });

    expect(screen.getByRole('checkbox', { name: 'Selecionar Bruno Dias' })).toBeChecked();
  });

  it('controlada pelo selectedIds, so muda quando o produto muda', () => {
    const escolheu = vi.fn();
    montar({ onSelectedIdsChange: escolheu, selectedIds: ['2'], selectionMode: 'multiple' });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' }));

    expect(escolheu).toHaveBeenCalledWith(['2', '1']);
    expect(screen.getByRole('checkbox', { name: 'Selecionar Ana Prado' })).not.toBeChecked();
  });

  it('chaveia a linha pelo identificador, sem pedir a chave a quem a escreve', () => {
    const aviso = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const tabela = (itens: Membro[]) => (
      <Table label="Membros" rows={itens}>
        <Table.Body items={itens}>
          {(membro) => (
            <Table.Row id={membro.id}>
              <Table.Cell>{membro.nome}</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    );
    const { rerender } = render(tabela(membros));
    const linhaDaAna = screen.getByText('Ana Prado').closest('tr');

    rerender(tabela([...membros].reverse()));

    expect(screen.getByText('Ana Prado').closest('tr')).toBe(linhaDaAna);
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  describe('a celula segue a coluna da mesma posicao', () => {
    function tabela(celula: { align?: 'start' | 'center' | 'end' } = {}) {
      render(
        <Table label="Pedidos" rows={[{ id: 'p1' }]} selectionMode="multiple">
          <Table.Header>
            <Table.Column id="pedido">Pedido</Table.Column>
            <Table.Column id="situacao" align="center" hideBelow="md">
              Situacao
            </Table.Column>
            <Table.Column id="valor" numeric>
              Valor
            </Table.Column>
          </Table.Header>
          <Table.Body items={[{ id: 'p1' }]}>
            {() => (
              <Table.Row id="p1">
                <Table.Cell>#1042</Table.Cell>
                <Table.Cell {...celula}>Pago</Table.Cell>
                <Table.Cell>R$ 10,00</Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>,
      );

      return (texto: string) => screen.getByText(texto).closest('td');
    }

    it('herda alinhamento, numeric e descarte, contando so as colunas do consumidor', () => {
      const celula = tabela();

      expect(celula('#1042')).toHaveClass(styles.start!);
      expect(celula('Pago')).toHaveClass(styles.center!);
      expect(celula('Pago')).toHaveAttribute('data-hide-below', 'md');
      expect(celula('R$ 10,00')).toHaveClass(styles.end!, styles.numeric!);
    });

    it('o esqueleto do carregamento se alinha pela coluna, como o valor que ele antecipa', () => {
      const { container } = render(
        <Table label="Pedidos" loading rows={[]} selectionMode="multiple">
          <Table.Header>
            <Table.Column id="pedido">Pedido</Table.Column>
            <Table.Column id="valor" numeric>
              Valor
            </Table.Column>
          </Table.Header>
          <Table.Body items={[] as { id: string }[]}>{() => null}</Table.Body>
        </Table>,
      );

      const [, pedido, valor] = Array.from(container.querySelectorAll('tbody tr:first-child td'));
      expect(pedido).toHaveClass(styles.start!);
      expect(valor).toHaveClass(styles.end!);
    });

    it('o alinhamento da propria celula vence o da coluna', () => {
      const celula = tabela({ align: 'end' });

      expect(celula('Pago')).toHaveClass(styles.end!);
      expect(celula('Pago')).not.toHaveClass(styles.center!);
    });
  });

  describe('Table.Toolbar', () => {
    it('e um grupo rotulado, e nao uma toolbar', () => {
      render(
        <Table.Toolbar label="Ferramentas da tabela">
          <input aria-label="Buscar" type="search" />
          <button type="button">Filtros</button>
        </Table.Toolbar>,
      );

      const grupo = screen.getByRole('group', { name: 'Ferramentas da tabela' });
      expect(grupo.tagName).toBe('DIV');
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
      expect(grupo).toContainElement(screen.getByRole('searchbox', { name: 'Buscar' }));
      expect(grupo).toContainElement(screen.getByRole('button', { name: 'Filtros' }));
    });

    it('como filha da Table, sai antes da tabela e nao vira filha dela', () => {
      const { container } = render(
        <Table label="Membros">
          <Table.Toolbar label="Ferramentas">
            <input aria-label="Buscar" type="search" />
          </Table.Toolbar>
          <Table.Header>
            <Table.Column id="nome">Nome</Table.Column>
          </Table.Header>
          <Table.Body items={[]}>{() => null}</Table.Body>
        </Table>,
      );

      const tabela = screen.getByRole('table', { name: 'Membros' });
      const grupo = screen.getByRole('group', { name: 'Ferramentas' });
      expect(container.querySelector('table > div')).toBeNull();
      expect(tabela).not.toContainElement(grupo);
      expect(grupo.parentElement).toBe(tabela.parentElement);
      expect(grupo.compareDocumentPosition(tabela) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('entrega propriedades nativas, className e ref a raiz', () => {
      const ref = createRef<HTMLDivElement>();
      render(<Table.Toolbar className="extra" data-testid="barra" label="Ferramentas" ref={ref} />);

      const barra = screen.getByTestId('barra');
      expect(barra).toHaveClass('extra');
      expect(ref.current).toBe(barra);
    });

    describe('na folha de estilo', () => {
      const regras = regrasDaFolha('src/components/data-display/Table/Table.module.css');

      it('quebra de linha e espaca os filhos', () => {
        expect(regras.get('.toolbar')).toMatchObject({
          display: 'flex',
          'flex-wrap': 'wrap',
          gap: 'var(--pl-space-2)',
        });
      });

      it('alinha os itens pela base, para o campo com rotulo nao esticar os controles', () => {
        expect(regras.get('.toolbar')).toMatchObject({ 'align-items': 'flex-end' });
      });

      it('como filha, fica parada quando a tabela rola de lado', () => {
        expect(regras.get('.scroll > .toolbar')).toEqual({ position: 'sticky', 'inset-inline-start': '0' });
      });

      it('alinha o respiro lateral com o da primeira coluna da tabela', () => {
        const margemDaTabela = regras.get('.scroll')?.['--table-inline-padding'];

        expect(margemDaTabela).toBeDefined();
        expect(regras.get('.toolbar')?.padding).toBe('var(--pl-space-3) ' + margemDaTabela);
      });

      it('deixa o primeiro filho crescer ate um limite', () => {
        expect(regras.get('.toolbar > :first-child')).toEqual({ flex: '1 1 220px', 'max-width': '360px' });
      });
    });
  });
});

describe('CSS da Table', () => {
  const css = lerCss(resolve(process.cwd(), 'src/components/data-display/Table/Table.module.css'));
  const bloco = (seletor: RegExp) => {
    const inicio = css.search(seletor);

    expect(inicio).toBeGreaterThanOrEqual(0);
    return css.slice(inicio, css.indexOf('}', inicio));
  };

  it('o contêiner de rolagem é posicionado, para o texto absoluto do título não alargar a página', () => {
    expect(bloco(/(?<=^|\} |\*\/ )\.scroll \{/)).toContain('position: relative;');
  });

  it('o hideBelow mede a largura do envoltório que rola, por container query, e não a da janela', () => {
    expect(bloco(/(?<=^|\} |\*\/ )\.scroll \{/)).toContain('container-type: inline-size;');
    expect(css).not.toMatch(/@media \(max-width/);
    expect(css).toMatch(/@container \(max-width: 900px\) \{\s*\.table \[data-hide-below='sm'\] \{\s*display: none;/);
    expect(css).toMatch(/@container \(max-width: 1180px\) \{\s*\.table \[data-hide-below='md'\] \{\s*display: none;/);
    expect(css).toMatch(/@container \(max-width: 1280px\) \{\s*\.table \[data-hide-below='lg'\] \{\s*display: none;/);
  });

  describe('envoltório que rola', () => {
    class Observador {
      constructor(private aviso: () => void) {}
      observe() {
        this.aviso();
      }
      disconnect() {}
    }

    function simples() {
      return (
        <Table label="Membros" rows={membros}>
          <Table.Header>
            <Table.Column id="nome">Nome</Table.Column>
          </Table.Header>
          <Table.Body items={membros}>
            {(membro) => (
              <Table.Row id={membro.id}>
                <Table.Cell>{membro.nome}</Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      );
    }

    function transbordar(transborda: boolean) {
      vi.stubGlobal('ResizeObserver', Observador);
      Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
        configurable: true,
        value: transborda ? 800 : 100,
      });
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 100 });
    }

    afterEach(() => {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
      Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    });

    it('fica focável e nomeado quando transborda', async () => {
      transbordar(true);
      render(simples());

      expect(await screen.findByRole('region', { name: 'Tabela: Membros' })).toHaveAttribute('tabindex', '0');
    });

    it('não ganha tabindex quando a tabela cabe', () => {
      transbordar(false);
      render(simples());

      expect(screen.queryByRole('region')).not.toBeInTheDocument();
    });

    it('não ganha tabindex quando há algo focável dentro', () => {
      transbordar(true);
      montar();

      expect(screen.queryByRole('region')).not.toBeInTheDocument();
    });
  });
});

describe('Table surface', () => {
  it('por padrao, a tabela tem o fundo de sempre', () => {
    montar();

    expect(screen.getByRole('table')).not.toHaveClass(styles.inherit!);
  });

  it('inherit marca a tabela, que fica sem fundo e com o cabecalho translucido', () => {
    montar({ surface: 'inherit' });

    expect(screen.getByRole('table')).toHaveClass(styles.inherit!);

    const regras = regrasDaFolha('src/components/data-display/Table/Table.module.css');
    expect(regras.get('.inherit')?.background).toBe('transparent');
    expect(regras.get('.inherit .head')?.background).toBe('color-mix(in srgb, var(--pl-color-text) 4%, transparent)');
  });

  it('com stickyHeader, o cabecalho do inherit fica sobre a cor de --table-surface, lida sem ser declarada', () => {
    const css = lerCss(resolve(process.cwd(), 'src/components/data-display/Table/Table.module.css'));
    const fundo = regrasDaFolha('src/components/data-display/Table/Table.module.css').get(
      '.inherit.sticky .head',
    )?.background;

    expect(fundo).toMatch(/^linear-gradient\(.+\), var\(--table-surface, transparent\)$/);
    expect(css).not.toMatch(/--table-surface\s*:/);
  });
});

describe('Table hideBelow em pixels', () => {
  function tabela(largura: number, id = 'a') {
    return (
      <Table label={`Tabela ${id}`} rows={membros}>
        <Table.Header>
          <Table.Column id="nome">Nome</Table.Column>
          <Table.Column hideBelow={largura} id="status">
            Status
          </Table.Column>
        </Table.Header>
        <Table.Body items={membros}>
          {(membro) => (
            <Table.Row id={membro.id}>
              <Table.Cell>{membro.nome}</Table.Cell>
              <Table.Cell>{membro.status}</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    );
  }

  // O React guarda por documento as regras que ja pos no head: cada teste usa valores proprios.
  const doValor = (valor: number) =>
    [...document.head.querySelectorAll('style[data-precedence="pl-table"]')].filter((node) =>
      node.textContent?.includes(`[data-hide-below='${valor}']`),
    );

  it('marca a coluna e as celulas com o valor, como os breakpoints', () => {
    render(tabela(640));

    expect(screen.getByRole('columnheader', { name: 'Status' })).toHaveAttribute('data-hide-below', '640');
    expect(screen.getByRole('cell', { name: 'Ativo' })).toHaveAttribute('data-hide-below', '640');
  });

  it('poe no head uma regra de container por valor, sem duplicar entre colunas e tabelas', () => {
    render(
      <>
        {tabela(620, 'a')}
        {tabela(620, 'b')}
        {tabela(480, 'c')}
      </>,
    );

    expect(doValor(620).map((node) => node.textContent)).toEqual([
      `@container (max-width: 620px) { .${styles.table} [data-hide-below='620'] { display: none; } }`,
    ]);
    expect(doValor(480)).toHaveLength(1);
    expect(screen.getAllByRole('table')[0]!.querySelector('style')).toBeNull();
  });

  it('os breakpoints nomeados continuam na folha, sem regra no head', () => {
    montar();

    const noHead = [...document.head.querySelectorAll('style')].map((node) => node.textContent).join('');
    expect(noHead).not.toContain(`[data-hide-below='md']`);
  });

  it('no servidor, a regra sai no HTML antes da tabela', async () => {
    const { renderToString } = await import('react-dom/server');
    const html = renderToString(tabela(720));

    const regra = html.indexOf(`[data-hide-below='720']`);
    expect(regra).toBeGreaterThan(-1);
    expect(regra).toBeLessThan(html.indexOf('<table'));
    expect(html).toContain('data-precedence="pl-table"');
  });
});
