import type { SortableListLabels } from './types';

export const defaultLabels: SortableListLabels = {
  move: (title) => `Mover ${title}`,
  reorder: (title) => `Reordenar ${title}`,
  up: 'Mover para cima',
  down: 'Mover para baixo',
  first: 'Mover para o início',
  last: 'Mover para o fim',
  into: 'Mover para dentro de',
  out: (parent) => `Mover para fora de ${parent}`,
  toList: (list) => `Mover para a lista ${list}`,
  noDestination: 'Nenhum destino disponível',
  moved: ({ entered, left, level, list, parent, position, size, title }) =>
    `${title} movido${list ? ` para a lista ${list}` : ''}${entered ? ` para dentro de ${parent}` : left ? ' para fora' : ''}. Nível ${level}, posição ${position} de ${size}${parent && !entered ? `, em ${parent}` : ''}.`,
  blocked: (title) => `Não é possível mover ${title} para esse lugar.`,
  expand: (title) => `Expandir ${title}`,
  collapse: (title) => `Recolher ${title}`,
  hint: 'Na linha, Alt com as setas move o item: cima e baixo entre irmãos, direita para dentro do anterior, esquerda para fora do pai.',
  empty: 'Lista vazia: solte um item aqui.',
  dropBefore: 'Antes',
  dropAfter: 'Depois',
  dropInside: (title) => `Dentro de ${title}`,
  dropRefused: 'Não aceita',
};
