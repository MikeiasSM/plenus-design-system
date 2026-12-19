import { useState } from 'react';
import {
  Button,
  Checkbox,
  Drawer,
  InputText,
  SegmentedControl,
  Dialog,
  Table,
  formatCurrency,
  type DrawerSide,
  type DrawerSize,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Valores, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';

const LADOS = ['right', 'left', 'bottom'] as const;
const TAMANHOS = ['sm', 'md', 'lg'] as const;
const LARGURAS: Record<DrawerSize, string> = { sm: '360px', md: '480px', lg: '640px' };
const ALTURAS: Record<DrawerSize, string> = { sm: '50%', md: '75%', lg: '90%' };
const PRESA: Record<DrawerSide, string> = {
  right: 'presa à direita',
  left: 'presa à esquerda',
  bottom: 'presa à base',
};
const RODAPE =
  '<>\n  <Button variant="secondary" onClick={fechar}>Cancelar</Button>\n  <Button onClick={salvar}>Salvar</Button>\n</>';
const SITUACOES = [
  { label: 'Ativo', value: 'ativo' },
  { label: 'Inativo', value: 'inativo' },
];
const HISTORICO = [
  '18/10 · Ana Prado alterou o e-mail.',
  '17/10 · Bruno Lima mudou a equipe para Financeiro.',
  '15/10 · Ana Prado ativou o acesso ao módulo de relatórios.',
  '12/10 · Carla Souza redefiniu a senha.',
  '09/10 · Bruno Lima trocou o cargo para Analista.',
  '05/10 · Ana Prado incluiu o telefone.',
  '01/10 · Carla Souza criou o usuário.',
];

function FormularioDoUsuario() {
  return (
    <div className="stack">
      <InputText defaultValue="Ana Prado" label="Nome" />
      <InputText defaultValue="ana@plenustech.com" label="E-mail" />
      <SegmentedControl defaultValue="ativo" items={SITUACOES} label="Situação" />
    </div>
  );
}

function DrawerDoPlayground({ valores, registrar }: { valores: Valores; registrar: (evento: string) => void }) {
  const [aberto, setAberto] = useState(false);
  // Sem rodapé e não dispensável, nada fecharia a gaveta, e a página ficaria presa.
  const semSaida = !valores.dismissable && !valores.rodape;

  return (
    <>
      <Button disabled={semSaida} onClick={() => setAberto(true)} variant="secondary">
        Editar usuário
      </Button>
      <Drawer
        description={String(valores.description) || undefined}
        dismissable={Boolean(valores.dismissable)}
        footer={
          valores.rodape && (
            <>
              <Button onClick={() => setAberto(false)} variant="secondary">
                Cancelar
              </Button>
              <Button onClick={() => setAberto(false)}>Salvar</Button>
            </>
          )
        }
        onOpenChange={(valor) => {
          registrar(`onOpenChange: ${valor}`);
          setAberto(valor);
        }}
        open={aberto}
        side={valores.side as DrawerSide}
        size={valores.size as DrawerSize}
        title={String(valores.title)}
      >
        <FormularioDoUsuario />
      </Drawer>
    </>
  );
}

const playground = definirPlayground({
  inicial: {
    title: 'Editar usuário',
    description: 'As mudanças valem no próximo acesso.',
    side: 'right',
    size: 'md',
    rodape: true,
    dismissable: true,
  },
  controles: [
    { tipo: 'texto', nome: 'title' },
    { tipo: 'texto', nome: 'description' },
    { tipo: 'opcoes', nome: 'side', opcoes: LADOS },
    { tipo: 'opcoes', nome: 'size', opcoes: TAMANHOS },
    { tipo: 'booleano', nome: 'rodape' },
    { tipo: 'booleano', nome: 'dismissable' },
  ],
  renderizar: (valores, registrar) => <DrawerDoPlayground registrar={registrar} valores={valores} />,
  codigo: (valores) =>
    [
      '<Button variant="secondary" onClick={abrir}>Editar usuário</Button>',
      gerarJsx(
        'Drawer',
        [
          ['open', expr('aberto')],
          ['onOpenChange', expr('setAberto')],
          ['title', valores.title],
          ['description', valores.description || undefined],
          ['side', valores.side, 'right'],
          ['size', valores.size, 'md'],
          ['dismissable', valores.dismissable, true],
          ['footer', valores.rodape ? expr(RODAPE) : undefined],
        ],
        '<InputText defaultValue="Ana Prado" label="Nome" />\n<InputText defaultValue="ana@plenustech.com" label="E-mail" />\n<SegmentedControl defaultValue="ativo" items={situacoes} label="Situação" />',
      ),
    ].join('\n'),
  verificar: (valores) => {
    const titulo = valores.title.trim();
    const verificacoes: Verificacao[] = [
      titulo
        ? { nivel: 'ok', titulo: 'Nome acessível', detalhe: `"${titulo}", pelo título, ligado por aria-labelledby.` }
        : { nivel: 'falha', titulo: 'Sem título', detalhe: 'O título é o nome da gaveta para o leitor de tela.' },
    ];

    if (valores.description.trim()) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Descrição acessível',
        detalhe: 'Ligada por aria-describedby, ouvida depois do nome.',
      });
    }

    if (!valores.dismissable) {
      verificacoes.push(
        valores.rodape
          ? {
              nivel: 'atencao',
              titulo: 'Não dispensável',
              detalhe: 'Sem Escape, clique fora nem botão de fechar: a saída é o rodapé.',
            }
          : {
              nivel: 'falha',
              titulo: 'Sem saída',
              detalhe: 'Não dispensável e sem rodapé, nada fecha a gaveta. A prévia não abre.',
            },
      );
    }

    return verificacoes;
  },
});

function EdicaoDeUsuario() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} variant="secondary">
        Editar usuário
      </Button>
      <Drawer
        description="As mudanças valem no próximo acesso."
        footer={
          <>
            <Button onClick={() => setAberto(false)} variant="secondary">
              Cancelar
            </Button>
            <Button onClick={() => setAberto(false)}>Salvar</Button>
          </>
        }
        onOpenChange={setAberto}
        open={aberto}
        title="Editar usuário"
      >
        <FormularioDoUsuario />
      </Drawer>
    </>
  );
}

function Filtros() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} variant="secondary">
        Filtros
      </Button>
      <Drawer
        footer={<Button onClick={() => setAberto(false)}>Aplicar filtros</Button>}
        onOpenChange={setAberto}
        open={aberto}
        side="left"
        size="sm"
        title="Filtros"
      >
        <div className="stack">
          <Checkbox defaultChecked label="Somente ativos" />
          <Checkbox label="Com pendência" />
          <Checkbox label="Criados este mês" />
        </div>
      </Drawer>
    </>
  );
}

function Historico() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} variant="secondary">
        Ver histórico
      </Button>
      <Drawer
        description="Alterações dos últimos 30 dias."
        onOpenChange={setAberto}
        open={aberto}
        size="lg"
        title="Histórico de Ana Prado"
      >
        <div className="stack">
          {[...HISTORICO, ...HISTORICO, ...HISTORICO].map((linha, indice) => (
            <p key={indice} style={{ margin: 0 }}>
              {linha}
            </p>
          ))}
        </div>
      </Drawer>
    </>
  );
}

function DetalheNaBase() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} variant="secondary">
        Ver Produto A
      </Button>
      <Drawer
        description="Atualizado há 2 dias."
        footer={
          <>
            <Button onClick={() => setAberto(false)} variant="secondary">
              Cancelar
            </Button>
            <Button onClick={() => setAberto(false)}>Adicionar</Button>
          </>
        }
        onOpenChange={setAberto}
        open={aberto}
        side="bottom"
        size="sm"
        title="Produto A"
      >
        <div className="stack">
          <p style={{ margin: 0 }}>Item de exemplo, com a descrição curta que cabe numa folha do celular.</p>
          <SegmentedControl defaultValue="p" items={TAMANHOS_DO_PRODUTO} label="Tamanho" />
        </div>
      </Drawer>
    </>
  );
}

const TAMANHOS_DO_PRODUTO = [
  { label: 'Pequeno', value: 'p' },
  { label: 'Médio', value: 'm' },
  { label: 'Grande', value: 'g' },
];

const PARCELAS = [
  { id: '1', vencimento: '10/11', valor: 1250 },
  { id: '2', vencimento: '10/12', valor: 1250 },
  { id: '3', vencimento: '10/01', valor: 1250 },
];

function ParcelasSemTitulo() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} variant="secondary">
        Ver parcelas
      </Button>
      <Drawer
        aria-label="Parcelas do contrato 2041"
        flush
        footer={
          <Button onClick={() => setAberto(false)} variant="secondary">
            Fechar
          </Button>
        }
        onOpenChange={setAberto}
        open={aberto}
        size="sm"
      >
        <Table label="Parcelas do contrato 2041">
          <Table.Header>
            <Table.Column id="vencimento">Vencimento</Table.Column>
            <Table.Column id="valor" numeric>
              Valor
            </Table.Column>
          </Table.Header>
          <Table.Body items={PARCELAS}>
            {(parcela) => (
              <Table.Row id={parcela.id}>
                <Table.Cell>{parcela.vencimento}</Table.Cell>
                <Table.Cell>{formatCurrency(parcela.valor)}</Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </Drawer>
    </>
  );
}

function EdicaoComConfirmacao() {
  const [aberto, setAberto] = useState(false);
  const [alterado, setAlterado] = useState(false);
  const [responder, setResponder] = useState<((descartar: boolean) => void) | null>(null);

  function responderPergunta(descartar: boolean) {
    responder?.(descartar);
    setResponder(null);
  }

  return (
    <>
      <Button
        onClick={() => {
          setAlterado(false);
          setAberto(true);
        }}
        variant="secondary"
      >
        Editar usuário
      </Button>
      <Drawer
        footer={<Button onClick={() => setAberto(false)}>Salvar</Button>}
        onBeforeClose={() => (alterado ? new Promise<boolean>((resolve) => setResponder(() => resolve)) : true)}
        onOpenChange={setAberto}
        open={aberto}
        title="Editar usuário"
      >
        <InputText defaultValue="Ana Prado" label="Nome" onChange={() => setAlterado(true)} />
      </Drawer>
      <Dialog
        footer={
          <>
            <Button onClick={() => responderPergunta(false)} variant="secondary">
              Continuar editando
            </Button>
            <Button onClick={() => responderPergunta(true)} variant="danger">
              Descartar
            </Button>
          </>
        }
        onOpenChange={() => responderPergunta(false)}
        open={responder !== null}
        role="alertdialog"
        size="sm"
        title="Descartar alterações?"
      />
    </>
  );
}

function ConfirmacaoEmDrawer() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} variant="danger">
        Excluir usuário
      </Button>
      <Drawer
        footer={
          <Button onClick={() => setAberto(false)} variant="danger">
            Excluir
          </Button>
        }
        onOpenChange={setAberto}
        open={aberto}
        size="sm"
        title="Excluir usuário?"
      >
        Esta ação não pode ser desfeita.
      </Drawer>
    </>
  );
}

const CODIGO_DO_TAMANHO = `<Drawer open={aberto} onOpenChange={setAberto} size="sm" title="Detalhes">…</Drawer>
<Drawer open={aberto} onOpenChange={setAberto} size="md" title="Detalhes">…</Drawer>
<Drawer open={aberto} onOpenChange={setAberto} size="lg" title="Detalhes">…</Drawer>`;

const CODIGO_DO_LADO = `<Drawer open={aberto} onOpenChange={setAberto} side="right" title="Detalhes">…</Drawer>
<Drawer open={aberto} onOpenChange={setAberto} side="left" title="Detalhes">…</Drawer>
<Drawer open={aberto} onOpenChange={setAberto} side="bottom" title="Detalhes">…</Drawer>`;

function Variantes() {
  const [aberta, setAberta] = useState<{ side: DrawerSide; size: DrawerSize } | null>(null);

  return (
    <div className="stack">
      <div className="subsection">
        <h3>size</h3>
        <Demonstracao codigo={CODIGO_DO_TAMANHO}>
          <div className="demo-row">
            {TAMANHOS.map((tamanho) => (
              <Button key={tamanho} onClick={() => setAberta({ side: 'right', size: tamanho })} variant="secondary">
                {tamanho} · {LARGURAS[tamanho]}
              </Button>
            ))}
          </div>
        </Demonstracao>
      </div>
      <div className="subsection">
        <h3>side</h3>
        <Demonstracao codigo={CODIGO_DO_LADO}>
          <div className="demo-row">
            {LADOS.map((lado) => (
              <Button key={lado} onClick={() => setAberta({ side: lado, size: 'md' })} variant="secondary">
                {lado}
              </Button>
            ))}
          </div>
        </Demonstracao>
      </div>
      <Drawer
        description={
          aberta
            ? aberta.side === 'bottom'
              ? `Altura máxima de ${ALTURAS[aberta.size]} da tela, ${PRESA.bottom}.`
              : `Largura máxima de ${LARGURAS[aberta.size]}, ${PRESA[aberta.side]}.`
            : undefined
        }
        onOpenChange={() => setAberta(null)}
        open={aberta !== null}
        side={aberta?.side}
        size={aberta?.size}
        title={aberta ? `side="${aberta.side}" · size="${aberta.size}"` : ''}
      >
        {aberta?.side === 'bottom'
          ? 'Altura do conteúdo, cantos de cima arredondados. No computador, centralizada, com até 640px de largura.'
          : 'Altura toda da tela, sem raio. No celular, a gaveta ocupa a largura.'}
      </Drawer>
    </div>
  );
}

function Modos() {
  return (
    <dl className="modes">
      <dt>
        <code>open</code>, <code>defaultOpen</code> e <code>onOpenChange</code>
      </dt>
      <dd>
        Com <code>open</code>, controlado: Escape, clique fora e o botão de fechar chamam{' '}
        <code>onOpenChange(false)</code>, e quem abriu decide fechar. Com <code>defaultOpen</code>, abre no início e
        fecha sozinho. Fechado, não renderiza nada.
      </dd>
      <dt>
        <code>dismissable=&#123;false&#125;</code>
      </dt>
      <dd>Tira o botão de fechar e ignora Escape e clique fora. A saída precisa estar no rodapé.</dd>
      <dt>Conteúdo longo</dt>
      <dd>Cabeçalho e rodapé ficam fixos; só o meio rola.</dd>
      <dt>Celular</dt>
      <dd>
        A gaveta lateral ocupa a largura da tela, em qualquer <code>size</code>. Com{' '}
        <code>side=&quot;bottom&quot;</code>, sobe da base, com a altura do conteúdo até 50, 75 ou 90% da tela pelo{' '}
        <code>size</code>, e a área segura de baixo fica dentro do rodapé. Não tem alça, porque não se arrasta: fecha
        pelo botão, pelo Escape ou pelo toque fora.
      </dd>
      <dt>Mecânica do Dialog</dt>
      <dd>
        Foco preso e devolvido, fundo inerte e rolagem travada vêm do mesmo núcleo do Dialog. Sem <code>icon</code> nem{' '}
        <code>role</code>: o ícone ao lado do título e a confirmação que exige resposta são do Dialog.
      </dd>
    </dl>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Editar um item sem sair da página',
      descricao: 'Formulário ao lado da lista, com as ações no rodapé fixo.',
      Previa: EdicaoDeUsuario,
      codigo:
        '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  title="Editar usuário"\n  description="As mudanças valem no próximo acesso."\n  footer={<>\n    <Button variant="secondary" onClick={fechar}>Cancelar</Button>\n    <Button onClick={salvar}>Salvar</Button>\n  </>}\n>\n  <InputText defaultValue="Ana Prado" label="Nome" />\n  <InputText defaultValue="ana@plenustech.com" label="E-mail" />\n  <SegmentedControl defaultValue="ativo" items={situacoes} label="Situação" />\n</Drawer>',
    },
    {
      titulo: 'Filtros à esquerda',
      descricao: 'side="left" e size="sm" para um painel estreito que sai do lado da navegação.',
      Previa: Filtros,
      codigo:
        '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  side="left"\n  size="sm"\n  title="Filtros"\n  footer={<Button onClick={aplicar}>Aplicar filtros</Button>}\n>\n  <Checkbox defaultChecked label="Somente ativos" />\n  <Checkbox label="Com pendência" />\n  <Checkbox label="Criados este mês" />\n</Drawer>',
    },
    {
      titulo: 'Detalhe longo',
      descricao: 'Sem rodapé: o corpo rola e o cabeçalho, com o fechar, fica à vista.',
      Previa: Historico,
      codigo:
        '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  size="lg"\n  title="Histórico de Ana Prado"\n  description="Alterações dos últimos 30 dias."\n>\n  {historico.map((linha) => (\n    <p key={linha.id}>{linha.texto}</p>\n  ))}\n</Drawer>',
    },
    {
      titulo: 'Detalhe na base da tela',
      descricao:
        'side="bottom" para o detalhe de um item ou uma escolha curta no celular. Com title, o botão de fechar fica no cabeçalho; sem title, ponha o seu.',
      Previa: DetalheNaBase,
      codigo:
        '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  side="bottom"\n  size="sm"\n  title="Produto A"\n  description="Atualizado há 2 dias."\n  footer={<>\n    <Button variant="secondary" onClick={fechar}>Cancelar</Button>\n    <Button onClick={adicionar}>Adicionar</Button>\n  </>}\n>\n  <SegmentedControl defaultValue="p" items={tamanhos} label="Tamanho" />\n</Drawer>',
    },
    {
      titulo: 'Sem título e sem respiro',
      descricao:
        'Sem title, a gaveta não tem cabeçalho nem botão de fechar, e o nome vem do aria-label; o Escape continua fechando. flush tira o respiro do corpo para a tabela, que desenha a própria margem.',
      Previa: ParcelasSemTitulo,
      codigo:
        '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  aria-label="Parcelas do contrato 2041"\n  flush\n  size="sm"\n  footer={<Button variant="secondary" onClick={fechar}>Fechar</Button>}\n>\n  <Table label="Parcelas do contrato 2041">…</Table>\n</Drawer>',
    },
    {
      titulo: 'Alterações não salvas',
      descricao:
        'onBeforeClose é consultado por Escape, clique fora e botão Fechar, como no Dialog. Com o nome alterado, a resposta vem de uma confirmação; sem alteração, fecha direto.',
      Previa: EdicaoComConfirmacao,
      codigo:
        '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  title="Editar usuário"\n  onBeforeClose={() =>\n    alterado ? confirmarDescarte() : true // Promise<boolean>\n  }\n>\n  <InputText defaultValue="Ana Prado" label="Nome" onChange={marcarAlterado} />\n</Drawer>',
    },
  ],
  faca: {
    Previa: EdicaoDeUsuario,
    texto: 'Drawer para editar ou detalhar um item ao lado da página, inclusive com conteúdo longo.',
    codigo:
      '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  title="Editar usuário"\n  description="As mudanças valem no próximo acesso."\n  footer={<>\n    <Button variant="secondary" onClick={fechar}>Cancelar</Button>\n    <Button onClick={salvar}>Salvar</Button>\n  </>}\n>\n  <InputText defaultValue="Ana Prado" label="Nome" />\n  <InputText defaultValue="ana@plenustech.com" label="E-mail" />\n</Drawer>',
  },
  evite: {
    Previa: ConfirmacaoEmDrawer,
    texto: (
      <>
        Uma decisão curta numa gaveta. Confirmação é Dialog, com <code>role=&quot;alertdialog&quot;</code>. E um painel
        que fica ao lado sem bloquear a página não é Drawer: é o SidePanel.
      </>
    ),
    codigo:
      '<Drawer\n  open={aberto}\n  onOpenChange={setAberto}\n  size="sm"\n  title="Excluir usuário?"\n  footer={<Button variant="danger" onClick={excluir}>Excluir</Button>}\n>\n  Esta ação não pode ser desfeita.\n</Drawer>',
  },
  Variantes,
  Modos,
  teclado: [
    { teclas: ['Tab', 'Shift+Tab'], acao: 'Percorre os elementos da gaveta; o foco não sai dela.' },
    { teclas: ['Esc'], acao: 'Fecha, exceto com dismissable={false}, e devolve o foco a quem abriu.' },
  ],
  garantias: [
    {
      garantia: 'Diálogo modal nomeado',
      como: (
        <>
          <code>role=&quot;dialog&quot;</code> e <code>aria-modal</code>, com nome e descrição vindos do título e da
          descrição.
        </>
      ),
      teste: 'Drawer.test.tsx',
    },
    { garantia: 'Fechar', como: 'Escape e o botão de fechar chamam onOpenChange(false).', teste: 'Drawer.test.tsx' },
    {
      garantia: 'Safe area',
      como: (
        <>
          Respeita <code>env(safe-area-inset-*)</code> na borda em que se prende e no topo e no pé, com{' '}
          <code>viewport-fit=cover</code>.
        </>
      ),
      teste: 'mobile.test.ts',
    },
    {
      garantia: 'Lado',
      como: 'Sai da direita por padrão, da esquerda com side="left" ou da base com side="bottom".',
      teste: 'Drawer.test.tsx',
    },
    {
      garantia: 'Foco e fundo',
      como: 'Foco devolvido ao gatilho e página escondida da tecnologia assistiva, pela mecânica que divide com o Dialog.',
      teste: 'Dialog.test.tsx',
    },
  ],
  notaDaApi:
    'Além destas, as propriedades nativas de <div> e o ref vão ao elemento da gaveta; o className soma ao do sistema.',
  api: [
    {
      nome: 'portalContainer',
      tipo: 'HTMLElement | null',
      descricao:
        'Elemento que recebe o overlay, para herdar o tema da subárvore. Vale sobre o PortalProvider; sem ele e sem o provider, o document.body.',
    },
    { nome: 'open', tipo: 'boolean', descricao: 'Aberto, no modo controlado.' },
    { nome: 'defaultOpen', tipo: 'boolean', padrao: 'false', descricao: 'Aberto no início, no modo não controlado.' },
    {
      nome: 'onOpenChange',
      tipo: '(open: boolean) => void',
      descricao: 'Recebe false no pedido de fechar: Escape, clique fora ou botão de fechar.',
    },
    {
      nome: 'onBeforeClose',
      tipo: '() => boolean | Promise<boolean>',
      descricao:
        'Consultado antes de fechar por Escape, clique fora ou botão de fechar, como no Dialog. false, ou uma promessa que resolve false, mantém aberto.',
    },
    {
      nome: 'title',
      tipo: 'string',
      descricao: 'Título visível e nome acessível. Obrigatório, a menos que haja aria-label.',
    },
    {
      nome: 'aria-label',
      tipo: 'string',
      descricao:
        'Sem title: a gaveta não desenha cabeçalho nem botão de fechar, e este é o nome acessível. Obrigatório sem title; o Escape continua fechando.',
    },
    { nome: 'description', tipo: 'string', descricao: 'Texto sob o título, ligado como descrição acessível.' },
    { nome: 'children', tipo: 'ReactNode', descricao: 'Corpo, que rola quando passa da altura.' },
    { nome: 'footer', tipo: 'ReactNode', descricao: 'Rodapé fixo, com as ações.' },
    {
      nome: 'side',
      tipo: "'left' | 'right' | 'bottom'",
      padrao: "'right'",
      descricao: 'Borda da tela de onde a gaveta sai. bottom sobe da base, com cantos de cima arredondados.',
    },
    {
      nome: 'size',
      tipo: "'sm' | 'md' | 'lg'",
      padrao: "'md'",
      descricao: 'Nas laterais, largura máxima de 360, 480 ou 640px. Na base, altura máxima de 50, 75 ou 90% da tela.',
    },
    {
      nome: 'flush',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Corpo sem o respiro interno, para o conteúdo que desenha a própria margem.',
    },
    { nome: 'dismissable', tipo: 'boolean', padrao: 'true', descricao: 'Botão de fechar, Escape e clique fora.' },
  ],
};
