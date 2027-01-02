import { useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  Button,
  CommandPalette,
  InputText,
  Kbd,
  type CommandGroup,
  type CommandItem,
  type DialogSize,
  IconChartBar,
  IconClock,
  IconDesktop,
  IconEye,
  IconPencil,
  IconPlus,
  IconSearch,
  IconSliders,
  IconStructure,
  IconTrash,
  IconUpload,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina } from '../estrutura/tipos';

type Registrar = (evento: string) => void;

interface Opcoes {
  comAtalho: boolean;
  comDetalhe: boolean;
  comIcones: boolean;
  comLinks: boolean;
  desabilitado: boolean;
  grupos: boolean;
  paginas: boolean;
}

const COMPLETAS: Opcoes = {
  comAtalho: true,
  comDetalhe: true,
  comIcones: true,
  comLinks: true,
  desabilitado: true,
  grupos: true,
  paginas: true,
};

function comandos(opcoes: Opcoes, registrar: Registrar): (CommandItem | CommandGroup)[] {
  function ajustar(item: CommandItem): CommandItem {
    return {
      ...item,
      detail: opcoes.comDetalhe ? item.detail : undefined,
      icon: opcoes.comIcones ? item.icon : undefined,
      items: item.items?.map((sub) => ajustar(sub as CommandItem)),
      onSelect: item.items ? undefined : () => registrar(`item.onSelect: ${item.key}`),
      shortcut: opcoes.comAtalho ? item.shortcut : undefined,
    };
  }

  const grupos: CommandGroup[] = [
    {
      key: 'acoes',
      title: 'Ações',
      items: [
        { key: 'novo', label: 'Novo pedido', icon: <IconPlus />, shortcut: 'Mod+Alt+N', keywords: ['criar', 'venda'] },
        { key: 'editar', label: 'Editar cadastro', icon: <IconPencil />, shortcut: 'Mod+E' },
        { key: 'exportar', label: 'Exportar relatório', icon: <IconUpload />, detail: 'CSV' },
        { key: 'arquivar', label: 'Arquivar período', icon: <IconTrash />, tone: 'danger' },
        ...(opcoes.desabilitado
          ? [
              {
                key: 'fechar',
                label: 'Fechar caixa',
                icon: <IconClock />,
                detail: 'Sem permissão',
                disabled: true,
              },
            ]
          : []),
      ],
    },
    {
      key: 'ir',
      title: 'Ir para',
      items: [
        { key: 'inicio', label: 'Visão geral', icon: <IconDesktop />, href: opcoes.comLinks ? '#/' : undefined },
        {
          key: 'rel',
          label: 'Relatórios',
          icon: <IconChartBar />,
          keywords: ['gráficos'],
          href: opcoes.comLinks ? '#/commandpalette' : undefined,
        },
        { key: 'config', label: 'Configurações', icon: <IconSliders />, shortcut: 'Mod+,' },
      ],
    },
    {
      key: 'pref',
      title: 'Preferências',
      items: [
        {
          key: 'tema',
          label: 'Trocar tema',
          icon: <IconEye />,
          detail: 'Claro',
          items: opcoes.paginas
            ? [
                { key: 'claro', label: 'Claro' },
                { key: 'escuro', label: 'Escuro' },
                { key: 'sistema', label: 'Igual ao sistema' },
              ]
            : undefined,
        },
        ...(opcoes.paginas
          ? [
              {
                key: 'unidade',
                label: 'Mudar de unidade',
                icon: <IconStructure />,
                items: [
                  { key: 'u1', label: 'Unidade Centro' },
                  { key: 'u2', label: 'Unidade Norte' },
                  { key: 'u3', label: 'Depósito Sul' },
                ],
              },
            ]
          : []),
      ],
    },
  ];
  const ajustados = grupos.map((grupo) => ({ ...grupo, items: grupo.items.map(ajustar) }));

  return opcoes.grupos ? ajustados : ajustados.flatMap((grupo) => grupo.items);
}

const CLIENTES = ['Ana Ribeiro', 'Antônio Sá', 'Beatriz Araújo', 'Caio Nunes', 'Cecília Prado', 'João Müller'];

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

interface DemoProps {
  comBusca?: boolean;
  comRecentes?: boolean;
  comRodape?: boolean;
  latencia?: number;
  opcoes?: Opcoes;
  paleta?: Partial<ComponentProps<typeof CommandPalette>>;
  registrar?: Registrar;
  rotulo?: string;
}

function Demo({
  comBusca,
  comRecentes = true,
  comRodape,
  latencia = 700,
  opcoes = COMPLETAS,
  paleta,
  registrar = () => {},
  rotulo = 'Buscar comando',
}: DemoProps) {
  const [aberto, setAberto] = useState(false);
  const [recentes, setRecentes] = useState(['rel', 'novo']);
  const [remoto, setRemoto] = useState<(CommandItem | CommandGroup)[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const pedido = useRef<ReturnType<typeof setTimeout>>(undefined);
  const itens = comandos(opcoes, registrar);
  const achatados = itens.flatMap((entrada) => ('label' in entrada ? [entrada] : entrada.items));

  useEffect(() => () => clearTimeout(pedido.current), []);

  function encerrarBusca() {
    clearTimeout(pedido.current);
    setRemoto(null);
    setBuscando(false);
  }

  function buscar(termo: string) {
    registrar(`onSearch: "${termo}"`);
    encerrarBusca();

    if (!termo) {
      return;
    }

    setBuscando(true);
    pedido.current = setTimeout(() => {
      const acha = (item: CommandItem) =>
        semAcento([item.label, ...(item.keywords ?? [])].join(' ')).includes(semAcento(termo));
      const clientes = CLIENTES.map((nome) => ({
        key: `c-${nome}`,
        label: nome,
        detail: 'Cliente',
        onSelect: () => registrar(`item.onSelect: ${nome}`),
      })).filter(acha);

      setBuscando(false);
      setRemoto([
        ...achatados.filter(acha),
        ...(clientes.length ? [{ key: 'clientes', title: 'Clientes', items: clientes }] : []),
      ]);
    }, latencia);
  }

  return (
    <>
      <Button onClick={() => setAberto(true)} variant="secondary">
        <IconSearch aria-hidden="true" /> {rotulo}
      </Button>
      <CommandPalette
        {...paleta}
        footer={
          comRodape ? (
            <>
              <span>
                <Kbd keys={['ArrowUp']} /> <Kbd keys={['ArrowDown']} /> navegar
              </span>
              <span>
                <Kbd>Enter</Kbd> escolher
              </span>
              <span>
                <Kbd>Esc</Kbd> fechar
              </span>
            </>
          ) : undefined
        }
        items={comBusca && remoto ? remoto : itens}
        loading={paleta?.loading || buscando}
        onItemSelect={(item) => {
          registrar(`onItemSelect: ${item.key}`);
          if (achatados.some((candidato) => candidato.key === item.key)) {
            setRecentes((atuais) => [item.key, ...atuais.filter((chave) => chave !== item.key)].slice(0, 3));
          }
        }}
        onOpenChange={(proximo) => {
          setAberto(proximo);
          if (!proximo) {
            encerrarBusca();
          }
          registrar(`onOpenChange: ${proximo}`);
        }}
        onSearch={comBusca ? buscar : undefined}
        open={aberto}
        recentItems={
          comRecentes ? recentes.flatMap((chave) => achatados.find((item) => item.key === chave) ?? []) : undefined
        }
      />
    </>
  );
}

const playground = definirPlayground({
  inicial: {
    shortcut: 'Mod+J',
    shortcutInFields: true,
    closeOnSelect: true,
    label: 'Paleta de comandos',
    placeholder: 'Buscar comando ou página',
    emptyMessage: 'Nenhum resultado',
    labelsLoading: 'Carregando',
    labelsRecent: 'Recentes',
    labelsBack: 'Voltar',
    labelsClose: 'Fechar',
    labelsOpensList: 'abre outra lista',
    size: 'md',
    fullScreenBelow: 640,
    footer: true,
    onSearch: false,
    searchDelay: 250,
    latencia: 700,
    loading: false,
    recentItems: true,
    ...COMPLETAS,
  },
  controles: [
    { tipo: 'texto', nome: 'shortcut' },
    { tipo: 'booleano', nome: 'shortcutInFields' },
    { tipo: 'booleano', nome: 'closeOnSelect' },
    { tipo: 'texto', nome: 'label' },
    { tipo: 'texto', nome: 'placeholder' },
    { tipo: 'texto', nome: 'emptyMessage' },
    { tipo: 'texto', nome: 'labelsLoading' },
    { tipo: 'texto', nome: 'labelsRecent' },
    { tipo: 'texto', nome: 'labelsBack' },
    { tipo: 'texto', nome: 'labelsClose' },
    { tipo: 'texto', nome: 'labelsOpensList' },
    { tipo: 'opcoes', nome: 'size', opcoes: ['sm', 'md', 'lg', 'xl'] },
    { tipo: 'numero', nome: 'fullScreenBelow', min: 0, max: 1200, passo: 20 },
    { tipo: 'booleano', nome: 'footer' },
    { tipo: 'booleano', nome: 'onSearch' },
    { tipo: 'numero', nome: 'searchDelay', min: 0, max: 800, passo: 50 },
    { tipo: 'numero', nome: 'latencia', min: 0, max: 2000, passo: 100 },
    { tipo: 'booleano', nome: 'loading' },
    { tipo: 'booleano', nome: 'recentItems' },
    { tipo: 'booleano', nome: 'grupos' },
    { tipo: 'booleano', nome: 'comIcones' },
    { tipo: 'booleano', nome: 'comDetalhe' },
    { tipo: 'booleano', nome: 'comAtalho' },
    { tipo: 'booleano', nome: 'comLinks' },
    { tipo: 'booleano', nome: 'paginas' },
    { tipo: 'booleano', nome: 'desabilitado' },
  ],
  emJanela: true,
  renderizar: (valores, registrar) => (
    <div className="demo-row">
      <Demo
        comBusca={valores.onSearch}
        comRecentes={valores.recentItems}
        comRodape={valores.footer}
        latencia={valores.latencia}
        opcoes={valores}
        paleta={{
          closeOnSelect: valores.closeOnSelect,
          emptyMessage: valores.emptyMessage,
          fullScreenBelow: valores.fullScreenBelow,
          label: valores.label,
          labels: {
            back: valores.labelsBack,
            close: valores.labelsClose,
            loading: valores.labelsLoading,
            opensList: valores.labelsOpensList,
            recent: valores.labelsRecent,
          },
          loading: valores.loading,
          placeholder: valores.placeholder,
          searchDelay: valores.searchDelay,
          shortcut: valores.shortcut.trim() || undefined,
          shortcutInFields: valores.shortcutInFields,
          size: valores.size as DialogSize,
        }}
        registrar={registrar}
      />
      <InputText label="Campo do produto, para testar o atalho" />
    </div>
  ),
  codigo: (valores) =>
    gerarJsx('CommandPalette', [
      ['items', expr('comandos')],
      ['recentItems', valores.recentItems ? expr('recentes') : undefined],
      ['label', valores.label],
      ['placeholder', valores.placeholder],
      ['emptyMessage', valores.emptyMessage],
      ['shortcut', valores.shortcut.trim() || undefined],
      ['shortcutInFields', valores.shortcutInFields ? undefined : expr('false')],
      ['closeOnSelect', valores.closeOnSelect ? undefined : expr('false')],
      ['size', valores.size],
      ['fullScreenBelow', valores.fullScreenBelow],
      ['onSearch', valores.onSearch ? expr('buscar') : undefined],
      ['searchDelay', valores.onSearch ? valores.searchDelay : undefined],
      ['loading', valores.onSearch ? expr('buscando') : valores.loading || undefined],
      ['footer', valores.footer ? expr('dicas') : undefined],
      ['onItemSelect', expr('registrarRecente')],
    ]),
});

function Cabecalho() {
  return (
    <div className="demo-row">
      <strong>Painel</strong>
      <Demo rotulo="Buscar" />
    </div>
  );
}

function Paginas() {
  return <Demo comRecentes={false} rotulo="Trocar tema ou unidade" />;
}

function Busca() {
  return <Demo comBusca comRecentes={false} rotulo="Buscar clientes" />;
}

function Sequencia() {
  const [escolhas, setEscolhas] = useState<string[]>([]);

  return (
    <div className="demo-row">
      <Demo
        comRecentes={false}
        paleta={{ closeOnSelect: false, size: 'sm' }}
        registrar={(evento) => {
          if (evento.startsWith('onItemSelect')) {
            setEscolhas((atuais) => [...atuais, evento.replace('onItemSelect: ', '')]);
          }
        }}
        rotulo="Escolher vários"
      />
      <span className="note" style={{ margin: 0 }}>
        Escolhidos: {escolhas.join(', ') || 'nenhum'}
      </span>
    </div>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Abertura pelo cabeçalho',
      descricao: 'O atalho nunca é o único caminho: no toque não há teclado.',
      Previa: Cabecalho,
      codigo:
        '<Button variant="secondary" onClick={() => setAberto(true)}>Buscar</Button>\n<CommandPalette open={aberto} onOpenChange={setAberto} items={comandos} shortcut="Mod+K" />',
    },
    {
      titulo: 'Escolha de segundo nível',
      descricao:
        'Um item com items abre outra lista no mesmo diálogo. Esc, Backspace com o campo vazio ou o rótulo da página voltam.',
      Previa: Paginas,
      codigo:
        "const comandos = [\n  { key: 'unidade', label: 'Mudar de unidade', items: [{ key: 'u1', label: 'Unidade Centro' }] },\n];",
    },
    {
      titulo: 'Busca no servidor',
      descricao:
        'Com onSearch, o filtro local desliga: a paleta espera searchDelay, avisa o termo e o produto devolve os itens, com loading enquanto isso. Apagar o termo avisa na hora.',
      Previa: Busca,
      codigo: '<CommandPalette items={resultado ?? comandos} onSearch={buscar} loading={buscando} />',
    },
    {
      titulo: 'Escolhas em sequência',
      descricao: 'Com closeOnSelect={false}, a paleta fica aberta, e o onSelect é chamado na hora.',
      Previa: Sequencia,
      codigo: '<CommandPalette items={comandos} closeOnSelect={false} size="sm" />',
    },
  ],
  teclado: [
    { teclas: ['↑', '↓'], acao: 'Opção anterior e seguinte, sem dar a volta; as desabilitadas são puladas.' },
    { teclas: ['PageUp', 'PageDown'], acao: 'Oito opções.' },
    { teclas: ['Home', 'End'], acao: 'Movem o cursor do campo.' },
    { teclas: ['Enter'], acao: 'Escolhe a opção ativa; num link, segue o endereço.' },
    { teclas: ['Esc'], acao: 'Volta uma página ou fecha, devolvendo o foco.' },
    { teclas: ['Backspace'], acao: 'Com o campo vazio, volta uma página.' },
  ],
  garantias: [
    {
      garantia: 'Foco no campo',
      como: 'A opção ativa é apontada por aria-activedescendant, como no padrão combobox.',
      teste: 'CommandPalette.test.tsx',
    },
    {
      garantia: 'Foco devolvido',
      como: 'O onSelect é chamado depois de a paleta fechar e devolver o foco.',
      teste: 'CommandPalette.test.tsx',
    },
    {
      garantia: 'Anúncios',
      como: 'Uma região de estado anuncia a contagem, o vazio e a espera.',
      teste: 'CommandPalette.test.tsx',
    },
    {
      garantia: 'Link de verdade',
      como: 'Com href, Ctrl ou ⌘ com clique e o botão do meio abrem outra aba, sem fechar a paleta.',
      teste: 'CommandPalette.test.tsx',
    },
    {
      garantia: 'Atalho',
      como: 'Respeita quem já tratou a tecla, a repetição e a composição de texto; sem modificador, nunca vale em campo.',
      teste: 'CommandPalette.test.tsx',
    },
  ],
  notaDaApi: (
    <>
      Cada comando é um <code>CommandItem</code>, com <code>key</code>, <code>label</code>, <code>icon</code>,{' '}
      <code>detail</code>, <code>shortcut</code> (mostrado, não registrado), <code>keywords</code>, <code>items</code>,{' '}
      <code>onSelect</code>, <code>href</code>, <code>linkProps</code>, <code>disabled</code> e <code>tone</code>. Um{' '}
      <code>CommandGroup</code> tem <code>key</code>, <code>title</code> e <code>items</code>. As propriedades nativas,
      a <code>className</code> e o <code>ref</code> vão ao elemento do diálogo. Nesta página o atalho é{' '}
      <code>Mod+J</code>, porque o Showcase usa <code>Mod+K</code> na própria busca.
    </>
  ),
  api: [
    {
      nome: 'items',
      tipo: 'readonly (CommandItem | CommandGroup)[]',
      descricao: 'Obrigatória. Comandos, soltos ou em grupos, na ordem em que aparecem.',
    },
    {
      nome: 'recentItems',
      tipo: 'readonly CommandItem[]',
      descricao: 'Grupo Recentes, na primeira lista e sem termo.',
    },
    { nome: 'open', tipo: 'boolean', descricao: 'Controla a abertura.' },
    { nome: 'defaultOpen', tipo: 'boolean', padrao: 'false', descricao: 'Abertura inicial no modo não controlado.' },
    { nome: 'onOpenChange', tipo: '(open: boolean) => void', descricao: 'Avisa cada abertura e fechamento pedidos.' },
    { nome: 'label', tipo: 'string', padrao: "'Paleta de comandos'", descricao: 'Nome do diálogo e da lista.' },
    { nome: 'placeholder', tipo: 'string', padrao: "'Buscar comando'", descricao: 'Texto e nome do campo.' },
    { nome: 'emptyMessage', tipo: 'string', padrao: "'Nenhum resultado'", descricao: 'Sem itens para o termo.' },
    { nome: 'onSearch', tipo: '(term: string) => void', descricao: 'Com ele, o filtro local desliga.' },
    { nome: 'searchDelay', tipo: 'number', padrao: '250', descricao: 'Espera, em ms, depois da última tecla.' },
    { nome: 'loading', tipo: 'boolean', padrao: 'false', descricao: 'Linha de espera no lugar das opções.' },
    {
      nome: 'onItemSelect',
      tipo: '(item: CommandItem) => void',
      descricao: 'Toda escolha, antes do onSelect do item.',
    },
    { nome: 'closeOnSelect', tipo: 'boolean', padrao: 'true', descricao: 'false mantém aberta.' },
    { nome: 'shortcut', tipo: 'string', descricao: 'Como "Mod+K". Abre e fecha. Sem ele, nada é escutado.' },
    {
      nome: 'shortcutInFields',
      tipo: 'boolean',
      padrao: 'true',
      descricao: 'Vale dentro de campo de texto, só para atalho com Ctrl, ⌘ ou Alt.',
    },
    { nome: 'size', tipo: "'sm' | 'md' | 'lg' | 'xl'", padrao: "'md'", descricao: 'Largura do diálogo.' },
    {
      nome: 'fullScreenBelow',
      tipo: 'number',
      padrao: '640',
      descricao: 'Abaixo desta largura de janela ocupa a tela, com botão Fechar. 0 desliga.',
    },
    { nome: 'footer', tipo: 'ReactNode', descricao: 'Rodapé, como as dicas de tecla.' },
    {
      nome: 'labels',
      tipo: 'Partial<CommandPaletteLabels>',
      descricao: 'loading, results(n), recent, back, close e opensList.',
    },
    {
      nome: 'as',
      tipo: 'ElementType',
      padrao: "'a'",
      descricao: 'Componente de link, para itens com href ou linkProps.',
    },
    { nome: 'portalContainer', tipo: 'HTMLElement | null', descricao: 'Como no Dialog.' },
  ],
};
