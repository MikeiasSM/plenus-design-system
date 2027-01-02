import type { ComponentPropsWithRef, ReactNode } from 'react';

export interface SortableListItem {
  /** Ações da linha, como `ButtonIcon`: alcançadas pelas setas para os lados. Padrão: nenhuma. */
  actions?: ReactNode;
  /**
   * Filhos, na árvore (com `onMove`). Lista vazia é um pai sem filhos. Padrão: nenhum. Sem `onMove`, é ignorado.
   */
  children?: readonly SortableListItem[];
  /** Segunda linha, curta. Padrão: nenhuma. */
  excerpt?: string;
  /** Ícone decorativo antes do título. Padrão: nenhum. */
  icon?: ReactNode;
  /** Chave única na lista e, com `group`, em todas as listas do grupo. */
  key: string;
  /**
   * Nível de aninhamento, a partir de 1. Só recua a linha da lista plana. Na árvore (com `onMove`) é ignorado, e o
   * aninhamento vem de `children`, que é o recomendado. Padrão: 1.
   */
  level?: number;
  /** Texto da linha e nome dela para o leitor de tela. */
  title: string;
}

/** Movimento pedido na árvore. */
export interface SortableListMove {
  /** Item movido. */
  key: string;
  /** Item de referência. `null`: o fim da lista, na lista vazia ou pelo menu entre listas. */
  targetKey: string | null;
  /** Antes ou depois do item de referência, ou dentro dele, como último filho. */
  position: 'before' | 'after' | 'inside';
  /** Lista de origem. Só com `group`. */
  from?: string;
  /** Lista de destino, cujo `onMove` é o chamado. Só com `group`. */
  to?: string;
}

/** Dados do anúncio de um movimento feito. */
export interface SortableListMovedDetails {
  /** Título do item movido. */
  title: string;
  /** Título do pai depois do movimento; ausente na raiz. */
  parent?: string;
  /** O item passou para dentro de outro pai, no mesmo nível ou mais fundo. */
  entered: boolean;
  /** O item subiu de nível, na mesma lista. */
  left: boolean;
  /** Nome da lista de destino, quando o item trocou de lista. */
  list?: string;
  /** Nível, a partir de 1. */
  level: number;
  /** Posição entre os irmãos, a partir de 1. */
  position: number;
  /** Quantidade de irmãos, com o item. */
  size: number;
}

/** Textos do menu de mover, dos anúncios, da alça e da árvore. */
export interface SortableListLabels {
  /** Nome da alça com menu de mover, e nome do menu. Padrão: `Mover {título}`. */
  move: (title: string) => string;
  /** Nome da alça sem menu. Padrão: `Reordenar {título}`. */
  reorder: (title: string) => string;
  /** Padrão: `Mover para cima`. */
  up: string;
  /** Padrão: `Mover para baixo`. */
  down: string;
  /** Só no menu da lista plana. Padrão: `Mover para o início`. */
  first: string;
  /** Só no menu da lista plana. Padrão: `Mover para o fim`. */
  last: string;
  /** Item que abre os destinos. Padrão: `Mover para dentro de`. */
  into: string;
  /** Padrão: `Mover para fora de {pai}`. */
  out: (parent: string) => string;
  /** Padrão: `Mover para a lista {lista}`. */
  toList: (list: string) => string;
  /** Menu de quem não tem para onde ir. Padrão: `Nenhum destino disponível`. */
  noDestination: string;
  /** Anúncio do movimento feito. Na lista plana, o padrão é `Movido para a posição {posição} de {total}`. */
  moved: (details: SortableListMovedDetails) => string;
  /** Anúncio do movimento recusado. Padrão: `Não é possível mover {título} para esse lugar.`. */
  blocked: (title: string) => string;
  /** Botão que abre um pai. Padrão: `Expandir {título}`. */
  expand: (title: string) => string;
  /** Botão que fecha um pai. Padrão: `Recolher {título}`. */
  collapse: (title: string) => string;
  /** Descrição da alça, com o atalho de teclado. */
  hint: string;
  /** Texto da lista vazia de um grupo. Padrão: `Lista vazia: solte um item aqui.`. */
  empty: string;
  /** Indicador de soltura antes do item. Padrão: `Antes`. */
  dropBefore: string;
  /** Indicador de soltura depois do item. Padrão: `Depois`. */
  dropAfter: string;
  /** Indicador de soltura dentro do item. Padrão: `Dentro de {título}`. */
  dropInside: (title: string) => string;
  /** Indicador de destino recusado. Padrão: `Não aceita`. */
  dropRefused: string;
}

interface SortableListBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'onKeyDown'> {
  /** Rola o contêiner ou a página quando o arrasto chega à borda. Só na árvore. Padrão: `true`. */
  autoScroll?: boolean;
  /** Recusa um destino no arrasto, no teclado e no menu. Só na árvore. Padrão: aceita todo destino possível. */
  canDrop?: (move: SortableListMove) => boolean;
  /** Pais abertos no início, no modo não controlado. Só na árvore. Padrão: todos. */
  defaultExpandedKeys?: readonly string[];
  /** Linha escolhida no início, no modo não controlado. Padrão: nenhuma. */
  defaultSelectedKey?: string;
  /** Pais abertos, no modo controlado. Só na árvore. Padrão: não controlado. */
  expandedKeys?: readonly string[];
  /**
   * Listas em árvore com o mesmo nome, no mesmo documento, trocam itens; as chaves são únicas no grupo. Padrão:
   * nenhum.
   */
  group?: string;
  /** Linhas, na ordem. */
  items: readonly SortableListItem[];
  /** Nome da lista, para o leitor de tela. */
  label: string;
  /** Textos do menu, dos anúncios e da alça. Padrão: em português. */
  labels?: Partial<SortableListLabels>;
  /** Identifica a lista em `from` e `to`. Necessária com `group`. Padrão: identificador gerado. */
  listId?: string;
  /** O clique ou Enter na alça abre o menu de mover. Padrão: `false`, e `true` com `group`. */
  moveMenu?: boolean;
  /** Avisa cada abertura e fechamento, inclusive o automático do destino. Só na árvore. */
  onExpandedKeysChange?: (keys: readonly string[]) => void;
  /** Avisa a linha escolhida: por clique, Espaço ou Enter, e também pelas setas, Home e End, que escolhem ao passar. */
  onSelectedKeyChange?: (key: string) => void;
  /** Linha escolhida, no modo controlado. `null` deixa a lista controlada sem nenhum item escolhido. */
  selectedKey?: string | null;
}

/** Lista plana. A árvore usa `SortableListTreeProps`. */
export interface SortableListProps extends SortableListBaseProps {
  onMove?: undefined;
  /** Pede a mudança de posição na lista plana; quem reordena é o produto. */
  onReorder: (fromIndex: number, toIndex: number) => void;
}

/** Árvore, com `onMove` no lugar de `onReorder`. */
export interface SortableListTreeProps extends SortableListBaseProps {
  /** Liga a árvore (`role="treegrid"`). O produto aplica o movimento, por exemplo com `moveTreeItem`. */
  onMove: (move: SortableListMove) => void;
  /** Não é chamado na árvore. */
  onReorder?: (fromIndex: number, toIndex: number) => void;
}
