import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { SortableList, type SortableListItem } from './SortableList';
import styles from './SortableList.module.css';
import { regrasDaFolha } from '../../../test/folha';

const blocos: SortableListItem[] = [
  { excerpt: 'Como o editor funciona', key: 'titulo', title: 'Título' },
  { key: 'paragrafo', title: 'Parágrafo' },
  { key: 'citacao', level: 2, title: 'Citação' },
  { key: 'imagem', title: 'Imagem' },
];

function moverItem<T>(lista: readonly T[], de: number, para: number) {
  const copia = [...lista];
  const [item] = copia.splice(de, 1);
  copia.splice(para, 0, item);
  return copia;
}

function Documento({ onReorder }: { onReorder?: (de: number, para: number) => void }) {
  const [itens, setItens] = useState(blocos);

  return (
    <SortableList
      defaultSelectedKey="paragrafo"
      items={itens}
      label="Estrutura"
      onReorder={(de, para) => {
        onReorder?.(de, para);
        setItens((atuais) => moverItem(atuais, de, para));
      }}
    />
  );
}

function linha(nome: string) {
  return screen.getByRole('row', { name: nome });
}

function titulos() {
  return screen
    .getAllByRole('row')
    .map((row) => document.getElementById(row.getAttribute('aria-labelledby')!)?.textContent);
}

describe('SortableList', () => {
  it('e uma grade nomeada com uma unica parada de Tab, na linha escolhida', () => {
    render(<Documento />);

    expect(screen.getByRole('grid', { name: 'Estrutura' })).toBeInTheDocument();
    expect(linha('Parágrafo')).toHaveAttribute('aria-selected', 'true');
    expect(linha('Título')).toHaveAccessibleDescription('Como o editor funciona');
    expect(screen.getAllByRole('row').filter((row) => row.tabIndex === 0)).toEqual([linha('Parágrafo')]);
    expect(screen.getByRole('button', { name: 'Reordenar Imagem' })).toHaveAttribute('tabindex', '-1');
  });

  it('as setas, Home e End movem o foco e a escolha juntos', () => {
    const onSelectedKeyChange = vi.fn();
    render(
      <SortableList items={blocos} label="Estrutura" onReorder={vi.fn()} onSelectedKeyChange={onSelectedKeyChange} />,
    );

    act(() => linha('Título').focus());
    fireEvent.keyDown(linha('Título'), { key: 'ArrowDown' });
    expect(linha('Parágrafo')).toHaveFocus();
    expect(linha('Parágrafo')).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(linha('Parágrafo'), { key: 'End' });
    expect(linha('Imagem')).toHaveFocus();

    fireEvent.keyDown(linha('Imagem'), { key: 'Home' });
    expect(linha('Título')).toHaveFocus();
    expect(onSelectedKeyChange.mock.calls).toEqual([['paragrafo'], ['imagem'], ['titulo']]);
  });

  it('controlada, so muda a escolha quando o produto aceita', () => {
    const onSelectedKeyChange = vi.fn();
    render(
      <SortableList
        items={blocos}
        label="Estrutura"
        onReorder={vi.fn()}
        onSelectedKeyChange={onSelectedKeyChange}
        selectedKey={null}
      />,
    );

    fireEvent.click(screen.getByText('Imagem'));

    expect(onSelectedKeyChange).toHaveBeenCalledWith('imagem');
    expect(screen.getAllByRole('row').every((row) => row.getAttribute('aria-selected') === 'false')).toBe(true);
  });

  it('o clique numa acao da linha nao escolhe a linha', () => {
    const onSelectedKeyChange = vi.fn();
    const comAcao = blocos.map((bloco) => ({
      ...bloco,
      actions: <button type="button">Excluir {bloco.title}</button>,
    }));
    render(
      <SortableList items={comAcao} label="Estrutura" onReorder={vi.fn()} onSelectedKeyChange={onSelectedKeyChange} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Excluir Imagem' }));

    expect(onSelectedKeyChange).not.toHaveBeenCalled();
  });

  it('as setas para os lados percorrem a alca e as acoes, fora da ordem do Tab', () => {
    const comAcao = blocos.map((bloco) => ({
      ...bloco,
      actions: <button type="button">Excluir {bloco.title}</button>,
    }));
    render(<SortableList items={comAcao} label="Estrutura" onReorder={vi.fn()} />);
    const excluir = screen.getByRole('button', { name: 'Excluir Título' });

    act(() => linha('Título').focus());
    fireEvent.keyDown(linha('Título'), { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'Reordenar Título' })).toHaveFocus();

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(excluir).toHaveFocus();
    expect(excluir).toHaveAttribute('tabindex', '-1');

    fireEvent.keyDown(excluir, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(linha('Título')).toHaveFocus();
  });

  it('Alt com as setas avisa onReorder, anuncia a posicao e mantem o foco no item', () => {
    const onReorder = vi.fn();
    render(<Documento onReorder={onReorder} />);

    act(() => linha('Parágrafo').focus());
    fireEvent.keyDown(linha('Parágrafo'), { altKey: true, key: 'ArrowDown' });

    expect(onReorder).toHaveBeenCalledWith(1, 2);
    expect(titulos()).toEqual(['Título', 'Citação', 'Parágrafo', 'Imagem']);
    expect(screen.getByRole('status')).toHaveTextContent('Movido para a posição 3 de 4');
    expect(linha('Parágrafo')).toHaveFocus();

    fireEvent.keyDown(linha('Título'), { altKey: true, key: 'ArrowUp' });
    expect(onReorder).toHaveBeenCalledTimes(1);
  });

  describe('arrasto pela alca', () => {
    // O jsdom nao tem captura de ponteiro.
    beforeEach(() => {
      HTMLElement.prototype.setPointerCapture = vi.fn();
      // Linhas de 40px empilhadas: o meio da linha i fica em 40 * i + 20.
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const indice = [...(this.parentElement?.children ?? [])].indexOf(this);
        return {
          bottom: 40 * indice + 40,
          height: 40,
          left: 0,
          right: 200,
          top: 40 * indice,
          width: 200,
          x: 0,
          y: 40 * indice,
        } as DOMRect;
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
      Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
    });

    it('mostra onde vai cair e, ao soltar, avisa onReorder', () => {
      const onReorder = vi.fn();
      render(<Documento onReorder={onReorder} />);
      const alca = screen.getByRole('button', { name: 'Reordenar Título' });

      fireEvent.pointerDown(alca, { button: 0, pointerId: 1 });
      fireEvent.pointerMove(alca, { clientY: 130, pointerId: 1 });
      expect(linha('Imagem')).toHaveClass(styles.dropBefore);

      fireEvent.pointerUp(alca, { pointerId: 1 });

      expect(onReorder).toHaveBeenCalledWith(0, 2);
      expect(screen.getByRole('status')).toHaveTextContent('Movido para a posição 3 de 4');
    });

    it('a lista que encolhe no gesto reordena o item certo, e o item que sai cancela', () => {
      const onReorder = vi.fn();
      const lista = (itens: SortableListItem[]) => (
        <SortableList items={itens} label="Estrutura" onReorder={onReorder} />
      );
      const { rerender } = render(lista(blocos));
      const alca = screen.getByRole('button', { name: 'Reordenar Imagem' });

      fireEvent.pointerDown(alca, { button: 0, clientY: 140, pointerId: 1 });
      fireEvent.pointerMove(alca, { clientY: 10, pointerId: 1 });
      rerender(lista(blocos.slice(2)));
      fireEvent.pointerUp(alca, { pointerId: 1 });
      expect(onReorder).toHaveBeenCalledExactlyOnceWith(1, 0);

      fireEvent.pointerDown(alca, { button: 0, clientY: 60, pointerId: 1 });
      fireEvent.pointerMove(alca, { clientY: 10, pointerId: 1 });
      rerender(lista(blocos.slice(0, 3)));
      expect(document.querySelector(`.${styles.dropBefore}, .${styles.dragging}`)).toBeNull();
      expect(onReorder).toHaveBeenCalledTimes(1);
    });

    it('Esc cancela sem reordenar', () => {
      const onReorder = vi.fn();
      render(<Documento onReorder={onReorder} />);
      const alca = screen.getByRole('button', { name: 'Reordenar Título' });

      fireEvent.pointerDown(alca, { button: 0, pointerId: 1 });
      fireEvent.pointerMove(alca, { clientY: 150, pointerId: 1 });
      expect(linha('Imagem')).toHaveClass(styles.dropAfter);

      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.pointerUp(alca, { pointerId: 1 });

      expect(onReorder).not.toHaveBeenCalled();
      expect(document.querySelector(`.${styles.dropBefore}, .${styles.dropAfter}`)).toBeNull();
    });
  });
});

describe('SortableList, texto oculto', () => {
  it('fica fora da grade, ancorado no topo pela própria regra, e não depende de um ancestral posicionado', () => {
    const { container } = render(<SortableList items={blocos} label="Estrutura" onReorder={vi.fn()} />);
    const grade = screen.getByRole('grid', { name: 'Estrutura' });
    const ocultos = [...container.querySelectorAll(`.${styles.hiddenText}`)];
    const regras = regrasDaFolha('src/components/data-display/SortableList/SortableList.module.css');

    expect(ocultos).toHaveLength(2);
    for (const oculto of ocultos) {
      expect(grade.contains(oculto)).toBe(false);
      expect(oculto.parentElement).toBe(grade.parentElement);
    }
    expect(container.querySelector(`[aria-describedby="${ocultos[0].id}"]`)).not.toBeNull();
    expect(ocultos[1]).toHaveAttribute('role', 'status');
    expect(regras.get('.hiddenText')).toMatchObject({ position: 'absolute', top: '0', left: '0' });
    expect(regras.get('.list')?.position).toBe('relative');
  });
});
