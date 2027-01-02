import { useState, type ReactNode } from 'react';
import {
  ButtonIcon,
  IconAlignLeft,
  IconFile,
  IconStructure,
  IconTrash,
  moveTreeItem,
  SortableList,
  type SortableListItem,
  type SortableListLabels,
  type SortableListMove,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';

interface Bloco {
  id: string;
  icone: ReactNode;
  nivel: number;
  tipo: string;
  trecho: string;
}

const BLOCOS_DO_DOCUMENTO: Bloco[] = [
  { id: 'b1', icone: <IconStructure />, nivel: 1, tipo: 'Título', trecho: 'Guia de integração do faturamento' },
  {
    id: 'b2',
    icone: <IconAlignLeft />,
    nivel: 1,
    tipo: 'Parágrafo',
    trecho: 'Este guia descreve como o sistema de faturamento conversa com o estoque.',
  },
  { id: 'b3', icone: <IconStructure />, nivel: 1, tipo: 'Seção', trecho: 'Configuração inicial' },
  {
    id: 'b4',
    icone: <IconAlignLeft />,
    nivel: 2,
    tipo: 'Parágrafo',
    trecho: 'Antes de começar, gere a chave de acesso no painel administrativo.',
  },
  { id: 'b5', icone: <IconFile />, nivel: 2, tipo: 'Anexo', trecho: 'chave-de-acesso.pdf' },
  { id: 'b6', icone: <IconAlignLeft />, nivel: 1, tipo: 'Parágrafo', trecho: 'Dúvidas vão para o canal de suporte.' },
];

function moverBloco(blocos: readonly Bloco[], de: number, para: number) {
  const copia = [...blocos];
  const [bloco] = copia.splice(de, 1);
  copia.splice(para, 0, bloco);
  return copia;
}

interface OpcoesDaEstrutura {
  acoes: boolean;
  aninhado: boolean;
  icones: boolean;
  trechos: boolean;
}

function itensDe(
  blocos: readonly Bloco[],
  opcoes: OpcoesDaEstrutura,
  excluir: (id: string) => void,
): SortableListItem[] {
  return blocos.map((bloco) => ({
    key: bloco.id,
    title: bloco.tipo,
    excerpt: opcoes.trechos ? bloco.trecho : undefined,
    icon: opcoes.icones ? bloco.icone : undefined,
    level: opcoes.aninhado ? bloco.nivel : undefined,
    actions: opcoes.acoes ? (
      <ButtonIcon
        icon={<IconTrash />}
        label={`Excluir ${bloco.tipo}`}
        onClick={() => excluir(bloco.id)}
        size="sm"
        variant="dangerGhost"
      />
    ) : undefined,
  }));
}

function EstruturaDoDocumento({
  label = 'Estrutura do documento',
  opcoes = { acoes: true, aninhado: true, icones: true, trechos: true },
  menu,
  registrar,
}: {
  label?: string;
  menu?: boolean;
  opcoes?: OpcoesDaEstrutura;
  registrar?: (evento: string) => void;
}) {
  const [blocos, setBlocos] = useState(BLOCOS_DO_DOCUMENTO);
  const [escolhido, setEscolhido] = useState<string | null>('b2');

  function excluir(id: string) {
    registrar?.(`excluir: ${id}`);
    setBlocos((atuais) => atuais.filter((bloco) => bloco.id !== id));
  }

  return (
    <div style={{ width: '100%' }}>
      <SortableList
        items={itensDe(blocos, opcoes, excluir)}
        label={label}
        moveMenu={menu}
        onReorder={(de, para) => {
          registrar?.(`onReorder: ${de} → ${para}`);
          setBlocos((atuais) => moverBloco(atuais, de, para));
        }}
        onSelectedKeyChange={(chave) => {
          registrar?.(`onSelectedKeyChange: ${chave}`);
          setEscolhido(chave);
        }}
        selectedKey={escolhido}
      />
    </div>
  );
}

const SECOES: SortableListItem[] = [
  { key: 'capa', title: 'Capa', excerpt: 'Título e autoria', icon: <IconFile /> },
  {
    key: 'introducao',
    title: 'Introdução',
    excerpt: 'Apresenta o documento',
    icon: <IconStructure />,
    children: [
      { key: 'objetivo', title: 'Objetivo', excerpt: 'O que se decide', icon: <IconAlignLeft /> },
      { key: 'escopo', title: 'Escopo', excerpt: 'O que fica de fora', icon: <IconAlignLeft /> },
    ],
  },
  {
    key: 'metodo',
    title: 'Método',
    excerpt: 'Como foi medido',
    icon: <IconStructure />,
    children: [
      {
        key: 'coleta',
        title: 'Coleta',
        excerpt: 'Fontes e período',
        icon: <IconStructure />,
        children: [{ key: 'amostra', title: 'Amostra', excerpt: '120 respostas', icon: <IconAlignLeft /> }],
      },
      { key: 'analise', title: 'Análise', excerpt: 'Critérios usados', icon: <IconAlignLeft /> },
    ],
  },
  { key: 'resultados', title: 'Resultados', excerpt: 'Achados principais', icon: <IconStructure />, children: [] },
  { key: 'conclusao', title: 'Conclusão', excerpt: 'Recomendações', icon: <IconAlignLeft /> },
  { key: 'anexos', title: 'Anexos', excerpt: 'Material de apoio', icon: <IconFile /> },
];

const ROTULOS_EM_INGLES: Partial<SortableListLabels> = {
  move: (titulo) => `Move ${titulo}`,
  reorder: (titulo) => `Reorder ${titulo}`,
  up: 'Move up',
  down: 'Move down',
  into: 'Move into',
  out: (pai) => `Move out of ${pai}`,
  toList: (lista) => `Move to list ${lista}`,
  blocked: (titulo) => `${titulo} cannot be moved there.`,
  moved: ({ title, level, position, size }) => `${title} moved. Level ${level}, position ${position} of ${size}.`,
};

const REGRAS = ['tudo', 'só seções recebem', 'Capa fixa no topo'] as const;

const ehSecao = (itens: readonly SortableListItem[], chave: string): boolean =>
  itens.some((item) =>
    item.key === chave ? item.children !== undefined : item.children !== undefined && ehSecao(item.children, chave),
  );

function regraDe(regra: string, itens: readonly SortableListItem[]) {
  if (regra === 'só seções recebem') {
    return (move: SortableListMove) =>
      move.position !== 'inside' || move.targetKey === null || ehSecao(itens, move.targetKey);
  }

  if (regra === 'Capa fixa no topo') {
    return (move: SortableListMove) => move.key !== 'capa' && !(move.targetKey === 'capa' && move.position !== 'after');
  }

  return undefined;
}

function buscar(itens: readonly SortableListItem[], chave: string): SortableListItem | undefined {
  for (const item of itens) {
    const achado = item.key === chave ? item : item.children && buscar(item.children, chave);

    if (achado) {
      return achado;
    }
  }

  return undefined;
}

const retirar = (itens: readonly SortableListItem[], chave: string): SortableListItem[] =>
  itens
    .filter((item) => item.key !== chave)
    .map((item) => (item.children ? { ...item, children: retirar(item.children, chave) } : item));

interface OpcoesDaArvore {
  altura?: number;
  autoScroll?: boolean;
  controlada?: boolean;
  duas?: boolean;
  fechada?: boolean;
  menu?: boolean;
  regra?: string;
  rotulos?: string;
}

function Arvore({
  altura,
  autoScroll,
  controlada,
  duas,
  fechada,
  menu,
  regra = 'tudo',
  rotulos,
  registrar,
}: OpcoesDaArvore & { registrar?: (evento: string) => void }) {
  const [listas, setListas] = useState<Record<string, readonly SortableListItem[]>>({
    estrutura: SECOES,
    rascunhos: [],
  });
  const [abertas, setAbertas] = useState<readonly string[]>(['introducao', 'metodo', 'coleta']);

  function aplicar(lista: string, move: SortableListMove) {
    registrar?.(`onMove: ${JSON.stringify(move)}`);
    setListas((atuais) => {
      const origem = move.from ?? lista;
      const movido = buscar(atuais[origem], move.key);

      if (!movido || origem === lista) {
        return { ...atuais, [lista]: moveTreeItem(atuais[lista], move) };
      }

      // Entre listas: sai da origem, entra no fim do destino e o movimento é aplicado nele.
      return {
        ...atuais,
        [origem]: retirar(atuais[origem], move.key),
        [lista]: moveTreeItem([...atuais[lista], movido], move),
      };
    });
  }

  const nomes = { estrutura: 'Estrutura', rascunhos: 'Rascunhos' };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--pl-space-4)', width: '100%' }}>
      {(duas ? (['estrutura', 'rascunhos'] as const) : (['estrutura'] as const)).map((lista) => (
        <div key={lista} style={{ flex: '1 1 15rem', minWidth: 0, maxHeight: altura, overflowY: 'auto' }}>
          <SortableList
            autoScroll={autoScroll}
            canDrop={regraDe(regra, listas[lista])}
            defaultExpandedKeys={fechada ? [] : undefined}
            expandedKeys={controlada ? abertas : undefined}
            group={duas ? 'documento' : undefined}
            items={listas[lista]}
            label={nomes[lista]}
            labels={rotulos === 'em inglês' ? ROTULOS_EM_INGLES : undefined}
            listId={lista}
            moveMenu={menu}
            onExpandedKeysChange={(chaves) => {
              registrar?.(`onExpandedKeysChange: ${JSON.stringify(chaves)}`);
              setAbertas(chaves);
            }}
            onMove={(move) => aplicar(lista, move)}
            onSelectedKeyChange={(chave) => registrar?.(`onSelectedKeyChange: ${chave}`)}
          />
        </div>
      ))}
    </div>
  );
}

const playground = definirPlayground({
  inicial: {
    modo: 'árvore',
    label: 'Estrutura do documento',
    trechos: true,
    icones: true,
    acoes: true,
    aninhado: true,
    canDrop: 'tudo',
    expandedKeys: false,
    fechada: false,
    moveMenu: true,
    autoScroll: true,
    group: false,
    labels: 'padrão',
    altura: 360,
  },
  controles: [
    { tipo: 'opcoes', nome: 'modo', opcoes: ['árvore', 'plana'] },
    { tipo: 'booleano', nome: 'moveMenu' },
    { tipo: 'opcoes', nome: 'canDrop', opcoes: REGRAS },
    { tipo: 'booleano', nome: 'expandedKeys' },
    { tipo: 'booleano', nome: 'fechada' },
    { tipo: 'booleano', nome: 'autoScroll' },
    { tipo: 'booleano', nome: 'group' },
    { tipo: 'opcoes', nome: 'labels', opcoes: ['padrão', 'em inglês'] },
    { tipo: 'numero', nome: 'altura', min: 160, max: 640, passo: 20 },
    { tipo: 'texto', nome: 'label' },
    { tipo: 'booleano', nome: 'trechos' },
    { tipo: 'booleano', nome: 'icones' },
    { tipo: 'booleano', nome: 'acoes' },
    { tipo: 'booleano', nome: 'aninhado' },
  ],
  renderizar: (valores, registrar) =>
    valores.modo === 'árvore' ? (
      <Arvore
        altura={valores.altura}
        autoScroll={valores.autoScroll}
        controlada={valores.expandedKeys}
        duas={valores.group}
        fechada={valores.fechada}
        key={`${valores.fechada}-${valores.group}`}
        menu={valores.moveMenu}
        regra={valores.canDrop}
        registrar={registrar}
        rotulos={valores.labels}
      />
    ) : (
      <EstruturaDoDocumento
        label={valores.label}
        menu={valores.moveMenu}
        opcoes={{ acoes: valores.acoes, aninhado: valores.aninhado, icones: valores.icones, trechos: valores.trechos }}
        registrar={registrar}
      />
    ),
  codigo: (valores) =>
    valores.modo === 'árvore'
      ? gerarJsx('SortableList', [
          ['label', 'Estrutura'],
          ['items', expr('secoes')],
          ['onMove', expr('(move) => setSecoes((atuais) => moveTreeItem(atuais, move))')],
          ['canDrop', valores.canDrop === 'tudo' ? undefined : expr('podeSoltar')],
          ['expandedKeys', valores.expandedKeys ? expr('abertas') : undefined],
          ['onExpandedKeysChange', valores.expandedKeys ? expr('setAbertas') : undefined],
          ['defaultExpandedKeys', valores.fechada ? expr('[]') : undefined],
          ['moveMenu', valores.moveMenu ? true : undefined],
          ['autoScroll', valores.autoScroll ? undefined : expr('false')],
          ['group', valores.group ? 'documento' : undefined],
          ['listId', valores.group ? 'estrutura' : undefined],
          ['labels', valores.labels === 'padrão' ? undefined : expr('rotulos')],
        ])
      : gerarJsx('SortableList', [
          ['label', valores.label],
          ['items', expr('blocos')],
          ['selectedKey', expr('escolhido')],
          ['onSelectedKeyChange', expr('setEscolhido')],
          ['onReorder', expr('(de, para) => setBlocos(mover(blocos, de, para))')],
          ['moveMenu', valores.moveMenu ? true : undefined],
        ]),
  verificar: (valores) => {
    const arvore = valores.modo === 'árvore';
    const nome = arvore ? 'Estrutura' : valores.label.trim();
    const verificacoes: Verificacao[] = [
      nome
        ? {
            nivel: 'ok',
            titulo: 'Lista nomeada',
            detalhe: `role="${arvore ? 'treegrid' : 'grid'}" com aria-label="${nome}".`,
          }
        : {
            nivel: 'falha',
            titulo: 'Lista sem nome',
            detalhe: 'label é obrigatório: diz ao leitor de tela do que é a lista.',
          },
      {
        nivel: 'ok',
        titulo: 'Alça nomeada',
        detalhe: `Cada alça se chama "${valores.moveMenu ? 'Mover' : 'Reordenar'} <título>" e explica o atalho de teclado.`,
      },
      { nivel: 'ok', titulo: 'Movimento anunciado', detalhe: 'Cada movimento diz a posição nova numa região viva.' },
    ];

    if (!valores.moveMenu) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Sem alternativa ao arrasto por ponteiro',
        detalhe: 'moveMenu oferece a mesma mudança por um toque, sem arrastar.',
      });
    }

    return verificacoes;
  },
});

function Variantes() {
  const variantes: { codigo: string; opcoes: OpcoesDaEstrutura; titulo: string }[] = [
    {
      titulo: 'Só títulos',
      opcoes: { acoes: false, aninhado: false, icones: false, trechos: false },
      codigo: `<SortableList
  label="Estrutura, só títulos"
  items={blocos.map((bloco) => ({
    key: bloco.id,
    title: bloco.tipo,
  }))}
  selectedKey={escolhido}
  onSelectedKeyChange={setEscolhido}
  onReorder={reordenar}
/>`,
    },
    {
      titulo: 'Com trecho e ícone',
      opcoes: { acoes: false, aninhado: false, icones: true, trechos: true },
      codigo: `<SortableList
  label="Estrutura, com trecho e ícone"
  items={blocos.map((bloco) => ({
    key: bloco.id,
    title: bloco.tipo,
    excerpt: bloco.trecho,
    icon: bloco.icone,
  }))}
  selectedKey={escolhido}
  onSelectedKeyChange={setEscolhido}
  onReorder={reordenar}
/>`,
    },
    {
      titulo: 'Aninhada, com ações',
      opcoes: { acoes: true, aninhado: true, icones: true, trechos: true },
      codigo: `<SortableList
  label="Estrutura, aninhada, com ações"
  items={blocos.map((bloco) => ({
    key: bloco.id,
    title: bloco.tipo,
    excerpt: bloco.trecho,
    icon: bloco.icone,
    level: bloco.nivel,
    actions: <ButtonIcon icon={<IconTrash />} label={\`Excluir \${bloco.tipo}\`} size="sm" variant="dangerGhost" onClick={() => excluir(bloco.id)} />,
  }))}
  selectedKey={escolhido}
  onSelectedKeyChange={setEscolhido}
  onReorder={reordenar}
/>`,
    },
  ];

  return (
    <div>
      {variantes.map(({ codigo, opcoes, titulo }) => (
        <div className="subsection" key={titulo}>
          <h3>{titulo}</h3>
          <Demonstracao codigo={codigo}>
            <EstruturaDoDocumento label={`Estrutura, ${titulo.toLowerCase()}`} opcoes={opcoes} />
          </Demonstracao>
        </div>
      ))}
    </div>
  );
}

function Modos() {
  return (
    <dl className="modes">
      <dt>Reordenação avisada</dt>
      <dd>
        A lista não reordena sozinha: avisa <code>onReorder(fromIndex, toIndex)</code>, e o produto, dono dos itens,
        aplica a mudança.
      </dd>
      <dt>Escolha controlada ou não</dt>
      <dd>
        <code>selectedKey</code> com <code>onSelectedKeyChange</code>, ou só <code>defaultSelectedKey</code>.{' '}
        <code>selectedKey={'{null}'}</code> deixa a lista controlada sem nenhum item escolhido.
      </dd>
      <dt>Arrasto</dt>
      <dd>Pela alça, com mouse, caneta ou toque. Uma linha mostra onde o item vai cair; Esc cancela.</dd>
      <dt>Recuo</dt>
      <dd>
        <code>level</code> recua a linha, para blocos aninhados. Mover continua sendo na lista plana: quem decide o que
        muda de pai é o produto.
      </dd>
    </dl>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Árvore',
      descricao: 'Com onMove, cada item pode ter children. O meio da linha solta dentro; as bordas, antes e depois.',
      Previa: () => <Arvore />,
      codigo: `<SortableList
  label="Estrutura"
  items={secoes}
  onMove={(move) => setSecoes((atuais) => moveTreeItem(atuais, move))}
/>`,
    },
    {
      titulo: 'Só seções recebem filhos',
      descricao: 'canDrop recusa o destino no arrasto, no teclado e no menu.',
      Previa: () => <Arvore menu regra="só seções recebem" />,
      codigo: `<SortableList
  label="Estrutura"
  items={secoes}
  moveMenu
  canDrop={(move) => move.position !== 'inside' || ehSecao(move.targetKey)}
  onMove={mover}
/>`,
    },
    {
      titulo: 'Entre duas listas',
      descricao:
        'Mesmo group: a lista vazia aceita a soltura, e o menu oferece a outra lista. O onMove chamado é o do destino.',
      largo: true,
      Previa: () => <Arvore duas />,
      codigo: `<SortableList group="documento" listId="estrutura" label="Estrutura" items={estrutura} onMove={(move) => receber('estrutura', move)} />
<SortableList group="documento" listId="rascunhos" label="Rascunhos" items={rascunhos} onMove={(move) => receber('rascunhos', move)} />`,
    },
    {
      titulo: 'Rolagem durante o arrasto',
      descricao: 'Perto da borda, a área rola sozinha; no fim dela, rola a página.',
      Previa: () => <Arvore altura={220} />,
      codigo: `<div style={{ maxHeight: 220, overflowY: 'auto' }}>
  <SortableList label="Estrutura" items={secoes} onMove={mover} />
</div>`,
    },
    {
      titulo: 'Recolhida, com menu de mover',
      descricao: 'Pausar sobre um pai recolhido por 600ms o abre. O menu alcança os destinos que não estão à vista.',
      Previa: () => <Arvore fechada menu />,
      codigo: `<SortableList label="Estrutura" items={secoes} defaultExpandedKeys={[]} moveMenu onMove={mover} />`,
    },
    {
      titulo: 'Estrutura do documento',
      descricao:
        'Reordene pela alça ou com Alt e as setas; o estado é do exemplo, que move e exclui os blocos de verdade.',
      Previa: () => <EstruturaDoDocumento />,
      codigo:
        'const [blocos, setBlocos] = useState(blocosDoDocumento);\n\n<SortableList\n  label="Estrutura do documento"\n  items={blocos.map((bloco) => ({\n    key: bloco.id,\n    title: bloco.tipo,\n    excerpt: bloco.trecho,\n    icon: bloco.icone,\n    level: bloco.nivel,\n    actions: <ButtonIcon icon={<IconTrash />} label={`Excluir ${bloco.tipo}`} size="sm" variant="dangerGhost" onClick={() => excluir(bloco.id)} />,\n  }))}\n  selectedKey={escolhido}\n  onSelectedKeyChange={setEscolhido}\n  onReorder={(de, para) => setBlocos(mover(blocos, de, para))}\n/>',
    },
  ],
  Variantes,
  Modos,
  teclado: [
    { teclas: ['Tab'], acao: 'Entra na lista pela linha escolhida e sai dela: a lista é uma parada só.' },
    { teclas: ['↑', '↓'], acao: 'Vai à linha anterior ou seguinte, e a escolhe.' },
    { teclas: ['Home', 'End'], acao: 'Vai à primeira ou à última linha, e a escolhe.' },
    { teclas: ['Alt + ↑', 'Alt + ↓'], acao: 'Move o item uma posição e anuncia a nova posição.' },
    { teclas: ['←', '→'], acao: 'Percorre a alça e as ações da linha, e volta à linha.' },
    { teclas: ['Espaço', 'Enter'], acao: 'Escolhe a linha em foco.' },
    { teclas: ['Esc'], acao: 'Durante o arrasto, cancela sem mover.' },
    { teclas: ['→'], acao: 'Na árvore, abre o pai; já aberto ou sem filhos, entra nos controles.' },
    { teclas: ['←'], acao: 'Na árvore, volta dos controles, recolhe o pai ou vai ao pai.' },
    { teclas: ['Alt + →', 'Alt + ←'], acao: 'Na árvore, põe dentro do irmão anterior ou tira do pai.' },
    { teclas: ['Enter'], acao: 'Com moveMenu, na alça, abre o menu de mover.' },
  ],
  garantias: [
    {
      garantia: 'Uma parada de Tab',
      como: (
        <>
          Só a linha escolhida tem <code>tabIndex=0</code>; alça e ações ficam com -1.
        </>
      ),
      teste: 'SortableList.test.tsx',
    },
    {
      garantia: 'Escolha segue o foco',
      como: 'Setas, Home e End movem o foco e avisam onSelectedKeyChange.',
      teste: 'SortableList.test.tsx',
    },
    {
      garantia: 'Controlada',
      como: (
        <>
          Com <code>selectedKey</code>, a escolha só muda quando o produto aceita.
        </>
      ),
      teste: 'SortableList.test.tsx',
    },
    {
      garantia: 'Ação não escolhe',
      como: 'O clique num controle da linha é do controle.',
      teste: 'SortableList.test.tsx',
    },
    {
      garantia: 'Reordenar pelo teclado',
      como: 'Alt com as setas avisa onReorder, anuncia "Movido para a posição 3 de 4" e mantém o foco no item.',
      teste: 'SortableList.test.tsx',
    },
    {
      garantia: 'Arrasto',
      como: 'Indicador de soltura, onReorder ao soltar e Esc que cancela.',
      teste: 'SortableList.test.tsx',
    },
  ],
  notaDaApi: 'Além destas, as propriedades nativas de <div> e o ref, exceto children e onKeyDown.',
  api: [
    {
      nome: 'items',
      tipo: 'readonly SortableListItem[]',
      descricao: (
        <>
          Cada linha: <code>key</code>, <code>title</code>, <code>excerpt</code>, <code>icon</code>, <code>level</code>,{' '}
          <code>actions</code> e, na árvore, <code>children</code>. A árvore ignora <code>level</code>.
        </>
      ),
    },
    { nome: 'label', tipo: 'string', descricao: 'Obrigatório. Nome da lista, para o leitor de tela.' },
    {
      nome: 'onReorder',
      tipo: '(fromIndex: number, toIndex: number) => void',
      descricao: 'Lista plana. Pede a mudança de posição; quem reordena é o produto. Obrigatória sem onMove.',
    },
    {
      nome: 'onMove',
      tipo: '(move: SortableListMove) => void',
      descricao: 'Liga a árvore (role="treegrid"). O produto aplica o movimento, por exemplo com moveTreeItem.',
    },
    {
      nome: 'canDrop',
      tipo: '(move: SortableListMove) => boolean',
      descricao: 'Recusa um destino no arrasto, no teclado e no menu.',
    },
    { nome: 'expandedKeys', tipo: 'readonly string[]', descricao: 'Pais abertos, no modo controlado.' },
    {
      nome: 'defaultExpandedKeys',
      tipo: 'readonly string[]',
      padrao: 'todos',
      descricao: 'Pais abertos no início.',
    },
    {
      nome: 'onExpandedKeysChange',
      tipo: '(keys: readonly string[]) => void',
      descricao: 'Avisa cada abertura e fechamento.',
    },
    { nome: 'autoScroll', tipo: 'boolean', padrao: 'true', descricao: 'Rola a área ou a página no arrasto.' },
    {
      nome: 'moveMenu',
      tipo: 'boolean',
      padrao: 'false; true com group',
      descricao: 'O clique ou Enter na alça abre o menu de mover.',
    },
    { nome: 'group', tipo: 'string', descricao: 'Listas em árvore com o mesmo nome trocam itens.' },
    { nome: 'listId', tipo: 'string', descricao: 'Identifica a lista em from e to. Necessária com group.' },
    {
      nome: 'labels',
      tipo: 'Partial<SortableListLabels>',
      descricao: 'Textos do menu, dos anúncios, da alça e da árvore.',
    },
    {
      nome: 'selectedKey',
      tipo: 'string | null',
      descricao: 'Linha escolhida, no modo controlado. null para nenhuma.',
    },
    { nome: 'defaultSelectedKey', tipo: 'string', descricao: 'Linha escolhida no início, no modo não controlado.' },
    { nome: 'onSelectedKeyChange', tipo: '(key: string) => void', descricao: 'Avisa a linha escolhida.' },
  ],
};
