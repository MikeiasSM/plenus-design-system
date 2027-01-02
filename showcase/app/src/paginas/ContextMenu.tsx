/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- o alvo do menu de contexto é focável para a tecla de menu */
import { useState, type CSSProperties } from 'react';
import {
  Button,
  Card,
  ContextMenu,
  InputText,
  Menu,
  Table,
  Textarea,
  type ContextMenuNative,
  type MenuItem,
  type MenuSection,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina } from '../estrutura/tipos';

const AREA: CSSProperties = {
  border: '1px dashed var(--pl-color-border)',
  borderRadius: 'var(--pl-radius-md)',
  padding: 'var(--pl-space-6)',
  textAlign: 'center',
};

const PROJETOS = [
  { id: 'p1', nome: 'Projeto Vitrine', situacao: 'Em andamento' },
  { id: 'p2', nome: 'Projeto Farol', situacao: 'Concluído' },
  { id: 'p3', nome: 'Projeto Horizonte', situacao: 'Em revisão' },
];

interface OpcoesDosItens {
  itemDesabilitado: boolean;
  secoes: boolean;
  submenu: boolean;
}

function montarItens(
  { itemDesabilitado, secoes, submenu }: OpcoesDosItens,
  registrar: (evento: string) => void,
): readonly (MenuItem | MenuSection)[] {
  const item = (key: string, label: string, extra: Partial<MenuItem> = {}): MenuItem => ({
    key,
    label,
    onSelect: () => registrar(`onSelect: ${key}`),
    ...extra,
  });
  const comuns = [
    item('abrir', 'Abrir'),
    item('renomear', 'Renomear', { disabled: itemDesabilitado }),
    ...(submenu
      ? [item('mover', 'Mover para', { items: [item('arquivo', 'Arquivo'), item('equipe', 'Equipe')] })]
      : []),
  ];
  const excluir = item('excluir', 'Excluir', { tone: 'danger' });

  return secoes
    ? [
        { key: 'principal', title: 'Projeto', items: comuns },
        { key: 'fim', items: [excluir] },
      ]
    : [...comuns, excluir];
}

function nativos(editable: boolean, selection: boolean, link: boolean): ContextMenuNative[] {
  return [
    ...(editable ? (['editable'] as const) : []),
    ...(selection ? (['selection'] as const) : []),
    ...(link ? (['link'] as const) : []),
  ];
}

const playground = definirPlayground({
  inicial: {
    label: 'Ações',
    header: false,
    disabled: false,
    longPress: true,
    longPressDelay: 500,
    nativeEditable: true,
    nativeSelection: true,
    nativeLink: true,
    secoes: true,
    submenu: true,
    itemDesabilitado: false,
  },
  controles: [
    { tipo: 'texto', nome: 'label' },
    { tipo: 'booleano', nome: 'header' },
    { tipo: 'booleano', nome: 'disabled' },
    { tipo: 'booleano', nome: 'longPress' },
    { tipo: 'numero', nome: 'longPressDelay', min: 300, max: 900, passo: 50 },
    { tipo: 'booleano', nome: 'nativeEditable' },
    { tipo: 'booleano', nome: 'nativeSelection' },
    { tipo: 'booleano', nome: 'nativeLink' },
    { tipo: 'booleano', nome: 'secoes' },
    { tipo: 'booleano', nome: 'submenu' },
    { tipo: 'booleano', nome: 'itemDesabilitado' },
  ],
  renderizar: (valores, registrar) => (
    <ContextMenu
      disabled={valores.disabled}
      header={valores.header ? <strong>Ações rápidas</strong> : undefined}
      items={montarItens(valores, registrar)}
      label={valores.label}
      longPress={valores.longPress}
      longPressDelay={valores.longPressDelay}
      native={nativos(valores.nativeEditable, valores.nativeSelection, valores.nativeLink)}
      onOpenChange={(aberto, detalhes) => registrar(`onOpenChange: ${aberto}${detalhes ? `, ${detalhes.source}` : ''}`)}
    >
      <div style={AREA} tabIndex={0}>
        <p>Botão direito, Shift+F10 ou toque longo nesta área.</p>
        <InputText aria-label="Campo de exemplo" placeholder="Campo" /> <a href="#context-menu">Link de exemplo</a>
      </div>
    </ContextMenu>
  ),
  codigo: (valores) => {
    const lista = nativos(valores.nativeEditable, valores.nativeSelection, valores.nativeLink);

    return gerarJsx(
      'ContextMenu',
      [
        ['label', valores.label],
        ['items', expr('itens')],
        ['header', valores.header ? expr('<strong>Ações rápidas</strong>') : undefined],
        ['disabled', valores.disabled || undefined],
        ['longPress', valores.longPress ? undefined : expr('false')],
        ['longPressDelay', valores.longPress && valores.longPressDelay !== 500 ? valores.longPressDelay : undefined],
        ['native', lista.length === 3 ? undefined : expr(JSON.stringify(lista).replaceAll('"', "'"))],
        ['onOpenChange', expr('acompanhar')],
      ],
      '<div tabIndex={0}>…</div>',
    );
  },
});

function itensDoProjeto(nome: string, registrar: (acao: string) => void): MenuItem[] {
  return [
    { key: 'abrir', label: 'Abrir', onSelect: () => registrar(`Abrir: ${nome}`) },
    { key: 'duplicar', label: 'Duplicar', onSelect: () => registrar(`Duplicar: ${nome}`) },
    { key: 'arquivar', label: 'Arquivar', onSelect: () => registrar(`Arquivar: ${nome}`) },
  ];
}

function TabelaInteira() {
  const [ultima, setUltima] = useState('nenhuma');

  return (
    <div style={{ width: '100%' }}>
      <ContextMenu
        items={(alvo) => {
          const id = alvo.closest<HTMLElement>('[data-project]')?.dataset.project;
          const projeto = PROJETOS.find((item) => item.id === id);
          return projeto ? itensDoProjeto(projeto.nome, setUltima) : null;
        }}
        label="Ações do projeto"
      >
        <Table label="Projetos" rows={PROJETOS}>
          <Table.Header>
            <Table.Column id="nome">Nome</Table.Column>
            <Table.Column id="situacao">Situação</Table.Column>
            <Table.Column align="end" id="acoes">
              Ações
            </Table.Column>
          </Table.Header>
          <Table.Body emptyTitle="Nenhum projeto" items={PROJETOS}>
            {(projeto) => (
              <Table.Row data-project={projeto.id} id={projeto.id}>
                <Table.Cell>{projeto.nome}</Table.Cell>
                <Table.Cell>{projeto.situacao}</Table.Cell>
                <Table.Cell align="end">
                  <Menu items={itensDoProjeto(projeto.nome, setUltima)} label={`Ações de ${projeto.nome}`}>
                    <Button size="sm" variant="secondary">
                      Mais ações
                    </Button>
                  </Menu>
                </Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </ContextMenu>
      <p className="note">Última ação: {ultima}</p>
    </div>
  );
}

function Cartao() {
  const [ultima, setUltima] = useState('nenhuma');
  const itens = itensDoProjeto('Projeto Vitrine', setUltima);

  return (
    <div style={{ width: '100%' }}>
      <ContextMenu items={itens} label="Ações do projeto">
        <Card size="sm" tabIndex={0}>
          <Card.Body>
            <p>
              <strong>Projeto Vitrine</strong>
            </p>
            <Menu items={itens} label="Ações de Projeto Vitrine">
              <Button size="sm" variant="secondary">
                Mais ações
              </Button>
            </Menu>
          </Card.Body>
        </Card>
      </ContextMenu>
      <p className="note">Última ação: {ultima}</p>
    </div>
  );
}

function MenuDoNavegador() {
  return (
    <ContextMenu items={[{ key: 'citar', label: 'Citar o trecho' }]} label="Ações do texto">
      <div style={AREA} tabIndex={0}>
        <p>Sobre um trecho selecionado, o campo ou o link, vale o menu do navegador; Shift e botão direito, sempre.</p>
        <Textarea aria-label="Observações" defaultValue="Texto que pode ser colado aqui." />{' '}
        <a href="#context-menu">Abrir o documento</a>
      </div>
    </ContextMenu>
  );
}

function SemToqueLongo() {
  return (
    <ContextMenu items={[{ key: 'copiar', label: 'Copiar o código' }]} label="Ações do código" longPress={false}>
      <div style={AREA} tabIndex={0}>
        <p>Código PV-2048: o toque longo continua selecionando o texto.</p>
        <Menu items={[{ key: 'copiar', label: 'Copiar o código' }]} label="Ações do código">
          <Button size="sm" variant="secondary">
            Mais ações
          </Button>
        </Menu>
      </div>
    </ContextMenu>
  );
}

function Aninhados() {
  return (
    <ContextMenu items={[{ key: 'novo', label: 'Nova pasta' }]} label="Ações da área">
      <div style={AREA} tabIndex={0}>
        <p>Área livre</p>
        <ContextMenu items={[{ key: 'renomear', label: 'Renomear' }]} label="Ações da pasta">
          <Button variant="secondary">Pasta Relatórios</Button>
        </ContextMenu>
      </div>
    </ContextMenu>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Tabela inteira',
      descricao:
        'items em função recebe o elemento clicado e devolve os itens daquela linha, ou null para deixar o menu do navegador, como no cabeçalho. A Table.Row repassa data-* à linha. Cada linha mantém o botão "Mais ações".',
      largo: true,
      Previa: TabelaInteira,
      codigo:
        '<ContextMenu\n  label="Ações do projeto"\n  items={(alvo) => {\n    const id = alvo.closest<HTMLElement>(\'[data-project]\')?.dataset.project;\n    return id ? itensDoProjeto(id) : null;\n  }}\n>\n  <Table label="Projetos" rows={projetos}>\n    ...\n    <Table.Row data-project={projeto.id} id={projeto.id}>...</Table.Row>\n  </Table>\n</ContextMenu>',
    },
    {
      titulo: 'Cartão',
      descricao: 'O cartão é focável para a tecla de menu; o botão dentro dele também serve de ponto de partida.',
      Previa: Cartao,
      codigo:
        '<ContextMenu label="Ações do projeto" items={itens}>\n  <Card tabIndex={0}>\n    <Card.Body>...</Card.Body>\n  </Card>\n</ContextMenu>',
    },
    {
      titulo: 'Texto selecionado, campos e links',
      descricao: 'native diz onde o menu do navegador continua valendo: editable, selection e link.',
      Previa: MenuDoNavegador,
      codigo: '<ContextMenu label="Ações do texto" items={itens}>\n  <div tabIndex={0}>…</div>\n</ContextMenu>',
    },
    {
      titulo: 'Sem toque longo',
      descricao:
        'Com o toque longo ligado, o alvo deixa de selecionar texto em telas de toque. Onde a seleção importa, longPress={false} e o controle visível.',
      Previa: SemToqueLongo,
      codigo:
        '<ContextMenu label="Ações do código" items={itens} longPress={false}>\n  <div tabIndex={0}>…</div>\n</ContextMenu>',
    },
    {
      titulo: 'Alvos aninhados',
      descricao: 'Vale o de dentro.',
      Previa: Aninhados,
      codigo:
        '<ContextMenu label="Ações da área" items={daArea}>\n  <div tabIndex={0}>\n    <ContextMenu label="Ações da pasta" items={daPasta}>\n      <Button>Pasta Relatórios</Button>\n    </ContextMenu>\n  </div>\n</ContextMenu>',
    },
  ],
  teclado: [
    {
      teclas: ['Tecla de menu', 'Shift+F10'],
      acao: 'Abre no canto inferior esquerdo do elemento em foco, no primeiro item.',
    },
    { teclas: ['↑', '↓', 'Home', 'End'], acao: 'Percorrem os itens, como no Menu.' },
    { teclas: ['→', '←'], acao: 'Abrem e fecham o submenu.' },
    { teclas: ['Letra'], acao: 'Leva à próxima opção que começa por ela.' },
    { teclas: ['Esc', 'Tab'], acao: 'Fecham e devolvem o foco ao alvo.' },
  ],
  garantias: [
    {
      garantia: 'Menu do navegador',
      como: 'Continua em campos, seleção, links, imagens e vídeos, com Shift e botão direito, e quando items não devolve nada.',
      teste: 'ContextMenu.test.tsx',
    },
    {
      garantia: 'Foco devolvido',
      como: 'Volta ao elemento focável do alvo; um alvo sem focável não ganha tabindex.',
      teste: 'ContextMenu.test.tsx',
    },
    {
      garantia: 'Toque',
      como: 'Toque longo cancelado ao andar mais de 10px ou ao rolar; só o clique de soltar é descartado.',
      teste: 'ContextMenu.test.tsx',
    },
    { garantia: 'Dentro de Dialog e SidePanel', como: 'Esc fecha só o menu.', teste: 'ContextMenu.test.tsx' },
  ],
  notaDaApi: (
    <>
      Atalho, nunca o único caminho: o menu de contexto não é anunciado pelo leitor de tela, e cada ação dele também
      precisa de um controle visível. Não há <code>open</code> nem <code>placement</code>: a posição vem do gatilho.
    </>
  ),
  api: [
    {
      nome: 'children',
      tipo: 'ReactElement',
      descricao: 'Obrigatória. Um único elemento, que aceite eventos e data-*.',
    },
    {
      nome: 'items',
      tipo: '(MenuItem | MenuSection)[] | (target: HTMLElement) => itens | null',
      descricao: 'Obrigatória. A função é chamada a cada abertura; null ou lista vazia deixa o menu do navegador.',
    },
    { nome: 'label', tipo: 'string', descricao: 'Obrigatória. Nome do menu.' },
    { nome: 'header', tipo: 'ReactNode', descricao: 'Como no Menu.' },
    { nome: 'disabled', tipo: 'boolean', padrao: 'false', descricao: 'Não intercepta nada.' },
    { nome: 'longPress', tipo: 'boolean', padrao: 'true', descricao: 'Toque longo em telas de toque e com caneta.' },
    { nome: 'longPressDelay', tipo: 'number', padrao: '500', descricao: 'Em ms.' },
    {
      nome: 'native',
      tipo: "('editable' | 'selection' | 'link')[]",
      padrao: "['editable', 'selection', 'link']",
      descricao: 'Onde o menu do navegador continua valendo. link inclui imagem e vídeo.',
    },
    {
      nome: 'onOpenChange',
      tipo: '(open: boolean, details?: ContextMenuOpenDetails) => void',
      descricao: "details ({ source: 'pointer' | 'keyboard' | 'touch'; target }) só na abertura.",
    },
    { nome: 'as', tipo: 'ElementType', padrao: "'a'", descricao: 'Componente de link, como no Menu.' },
    { nome: 'portalContainer', tipo: 'HTMLElement | null', descricao: 'Destino do overlay, como no Menu.' },
  ],
};
