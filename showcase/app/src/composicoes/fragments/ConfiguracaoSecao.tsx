import { AnnotatedSection, Card, Columns, FieldRow, Stack, Switch } from '@plenustech/design-system';
import {
  Avisos,
  BotaoDaAcao,
  CartaoComTitulo,
  RodapeDeSalvar,
  SECOES,
  type Secao,
  useAjustes,
} from '../telas/ConfiguracaoSecaoPecas';
import type { Fragmento } from '../telas';

const secao = (id: string) => SECOES.find((candidata) => candidata.id === id) as Secao;

function Anotada({ id }: { id: string }) {
  const { acao, corpo, explicacao, titulo } = secao(id);

  return (
    <AnnotatedSection action={acao ? <BotaoDaAcao rotulo={acao} /> : undefined} description={explicacao} title={titulo}>
      <Card>{corpo}</Card>
    </AnnotatedSection>
  );
}

const PreviaAnotada = () => <Anotada id="limites" />;
const PreviaAnotadaComTabela = () => <Anotada id="aprovadores" />;
const PreviaAnotadaDePerigo = () => <Anotada id="perigo" />;

function PreviaDoRodape() {
  const ajustes = useAjustes({ ligado: false });

  return (
    <Card>
      <Card.Body flush>
        <FieldRow description="Mude o interruptor para ver a situação do rodapé." label="Avisar por e-mail">
          {({ describedBy, id }) => (
            <Switch
              aria-describedby={describedBy}
              checked={ajustes.valores.ligado}
              id={id}
              onCheckedChange={(ligado) => ajustes.alterar({ ligado })}
            />
          )}
        </FieldRow>
      </Card.Body>
      <RodapeDeSalvar {...ajustes} />
    </Card>
  );
}

const PreviaCartaoLimites = () => <CartaoComTitulo secao={secao('limites')} />;
const PreviaCartaoAprovadores = () => <CartaoComTitulo secao={secao('aprovadores')} />;
const PreviaCartaoAvisos = () => <CartaoComTitulo secao={secao('avisos')} />;
const PreviaCartaoDePerigo = () => <CartaoComTitulo secao={secao('perigo')} />;

// A tela completa fica na mesma página com os ids `secao-*`: as prévias usam outros, para cada índice achar o seu cartão.
function PreviaDoIndice() {
  const ids = ['limites', 'avisos', 'perigo'];

  return (
    <Columns>
      <Columns.Main>
        <Stack>
          {ids.map((id) => (
            <CartaoComTitulo id={`exemplo-indice-${id}`} key={id} secao={secao(id)} />
          ))}
        </Stack>
      </Columns.Main>
      <Columns.Index items={ids.map((id) => ({ id: `exemplo-indice-${id}`, label: secao(id).titulo }))} />
    </Columns>
  );
}

function PreviaDoCartaoAncorado() {
  return (
    <Columns>
      <Columns.Main>
        <CartaoComTitulo id="exemplo-ancora-aprovadores" secao={secao('aprovadores')} />
      </Columns.Main>
      <Columns.Index items={[{ id: 'exemplo-ancora-aprovadores', label: 'Quem aprova' }]} label="Nesta seção" />
    </Columns>
  );
}

function PreviaDoAvisos() {
  return (
    <Card>
      <Avisos />
    </Card>
  );
}

const CODIGO_DO_RODAPE = `<Card.Footer
  start={
    <SaveStatus status={alterado ? 'dirty' : salvo ? 'saved' : 'idle'}>
      {alterado ? 'Alterações não salvas' : salvo ? 'Salvo agora' : 'Sem alterações'}
    </SaveStatus>
  }
>
  <Button disabled={!alterado} onClick={descartar} size="sm" variant="secondary">
    Descartar
  </Button>
  <Button disabled={!alterado} onClick={salvar} size="sm">
    Salvar
  </Button>
</Card.Footer>`;

const CODIGO_DOS_LIMITES = `<Card.Body flush>
  <FieldRow description="Até este valor, o pedido segue direto para separação." label="Desconto sem aprovação">
    {({ describedBy, id }) => (
      <InputNumber
        aria-describedby={describedBy}
        id={id}
        onValueChange={(semAprovacao) => alterar({ semAprovacao })}
        unit="%"
        value={valores.semAprovacao}
      />
    )}
  </FieldRow>
  <FieldRow description="Acima dele, o pedido é recusado mesmo com aprovação." label="Desconto máximo">
    {({ describedBy, id }) => (
      <InputNumber
        aria-describedby={describedBy}
        id={id}
        onValueChange={(maximo) => alterar({ maximo })}
        unit="%"
        value={valores.maximo}
      />
    )}
  </FieldRow>
  <FieldRow description="Cada carteira define os próprios limites; estes viram o padrão." label="Limites por carteira">
    {({ describedBy, id }) => (
      <Switch
        aria-describedby={describedBy}
        checked={valores.porCarteira}
        id={id}
        onCheckedChange={(porCarteira) => alterar({ porCarteira })}
      />
    )}
  </FieldRow>
</Card.Body>
${CODIGO_DO_RODAPE}`;

const CODIGO_DA_TABELA = `<Card.Body flush>
  <Table label="Aprovadores">
    <Table.Header>
      <Table.Column id="nome">Aprovador</Table.Column>
      <Table.Column id="limite" numeric>Libera até</Table.Column>
      <Table.Column align="end" id="remover"><VisuallyHidden>Remover</VisuallyHidden></Table.Column>
    </Table.Header>
    <Table.Body items={aprovadores}>
      {(aprovador) => (
        <Table.Row id={aprovador.id}>
          <Table.Cell>
            <AvatarItem avatar={<Avatar name={aprovador.nome} size="sm" />} description={aprovador.papel} title={aprovador.nome} />
          </Table.Cell>
          <Table.Cell>{formatPercent(aprovador.limite / 100)}</Table.Cell>
          <Table.Cell>
            <ButtonIcon
              icon={<IconTrash />}
              label={\`Remover \${aprovador.nome}\`}
              onClick={() => remover(aprovador.id)}
              size="sm"
              variant="ghost"
            />
          </Table.Cell>
        </Table.Row>
      )}
    </Table.Body>
  </Table>
</Card.Body>`;

const CODIGO_DO_PERIGO = `<Card.Body flush>
  <FieldRow
    description="Os 14 pedidos aguardando seguem para separação com o desconto que têm."
    label="Pedidos na fila"
  >
    {({ describedBy }) => (
      <Button aria-describedby={describedBy} variant="danger">
        Desligar aprovação
      </Button>
    )}
  </FieldRow>
</Card.Body>`;

const CODIGO_DOS_AVISOS = `<Card.Body flush>
  <FieldRow description="Assim que o pedido entra na fila." label="Avisar o aprovador por e-mail">
    {({ describedBy, id }) => (
      <Switch aria-describedby={describedBy} checked={valores.aprovador} id={id} onCheckedChange={(aprovador) => alterar({ aprovador })} />
    )}
  </FieldRow>
  <FieldRow description="Aprovado ou recusado, com o comentário do aprovador." label="Avisar o vendedor da decisão">
    {({ describedBy, id }) => (
      <Switch aria-describedby={describedBy} checked={valores.vendedor} id={id} onCheckedChange={(vendedor) => alterar({ vendedor })} />
    )}
  </FieldRow>
  <FieldRow description="Às 18h, os pedidos aprovados e recusados no dia." label="Resumo diário para a gerência">
    {({ describedBy, id }) => (
      <Switch aria-describedby={describedBy} checked={valores.resumo} id={id} onCheckedChange={(resumo) => alterar({ resumo })} />
    )}
  </FieldRow>
</Card.Body>
${CODIGO_DO_RODAPE}`;

export const fragmentsDeConfiguracaoAnotada: readonly Fragmento[] = [
  {
    id: 'secao-anotada',
    nome: 'Seção anotada com ajustes e salvar',
    descricao:
      'Título e explicação à esquerda, o cartão de ajustes à direita. Cada cartão salva por si, e em largura estreita a explicação passa para cima do cartão.',
    componentes: ['AnnotatedSection', 'Card', 'FieldRow', 'InputNumber', 'Switch', 'SaveStatus', 'Button'],
    pattern: 'salvar-por-cartao',
    Previa: PreviaAnotada,
    largura: true,
    codigo: `<AnnotatedSection
  description="Até onde o vendedor concede sozinho, e o teto com aprovação."
  title="Limites"
>
  <Card>
${CODIGO_DOS_LIMITES.replace(/^/gm, '    ')}
  </Card>
</AnnotatedSection>`,
  },
  {
    id: 'secao-anotada-com-tabela',
    nome: 'Seção anotada com ação e tabela',
    descricao:
      'A ação da seção (adicionar) fica junto da explicação, e o cartão traz a tabela com a ação de remover em cada linha.',
    componentes: ['AnnotatedSection', 'Card', 'Table', 'AvatarItem', 'ButtonIcon', 'Button'],
    pattern: 'bloco-de-ajustes',
    Previa: PreviaAnotadaComTabela,
    largura: true,
    codigo: `<AnnotatedSection
  action={
    <Button size="sm" variant="ghost">
      <IconPlus />
      Adicionar aprovador
    </Button>
  }
  description="Os aprovadores e até quanto cada um libera."
  title="Quem aprova"
>
  <Card>
${CODIGO_DA_TABELA.replace(/^/gm, '    ')}
  </Card>
</AnnotatedSection>`,
  },
  {
    id: 'secao-anotada-de-perigo',
    nome: 'Seção anotada de perigo',
    descricao:
      'A ação que desliga algo fica numa seção própria, no fim, com o botão em tom de perigo e a consequência dita na linha.',
    componentes: ['AnnotatedSection', 'Card', 'FieldRow', 'Button'],
    pattern: 'bloco-de-ajustes',
    Previa: PreviaAnotadaDePerigo,
    largura: true,
    codigo: `<AnnotatedSection
  description="Para todas as carteiras, até ser ligada de novo."
  title="Desligar a aprovação"
>
  <Card>
${CODIGO_DO_PERIGO.replace(/^/gm, '    ')}
  </Card>
</AnnotatedSection>`,
  },
  {
    id: 'rodape-de-salvar',
    nome: 'Rodapé de salvar do cartão',
    descricao:
      'A situação à esquerda e Descartar e Salvar à direita, ativos só com alteração pendente; depois de salvar, a situação diz Salvo agora.',
    componentes: ['Card', 'SaveStatus', 'Button'],
    pattern: 'salvar-por-cartao',
    Previa: PreviaDoRodape,
    codigo: CODIGO_DO_RODAPE,
  },
];

export const fragmentsDeConfiguracaoEmpilhada: readonly Fragmento[] = [
  {
    id: 'cartao-com-titulo',
    nome: 'Cartão de ajustes com título',
    descricao:
      'O título e a explicação ficam no cabeçalho do próprio cartão, acima das linhas de ajuste, e o rodapé salva só este cartão.',
    componentes: ['Card', 'FieldRow', 'InputNumber', 'Switch', 'SaveStatus', 'Button'],
    pattern: 'bloco-de-ajustes',
    Previa: PreviaCartaoLimites,
    largura: true,
    codigo: `<Card>
  <Card.Header
    description="Até onde o vendedor concede sozinho, e o teto com aprovação."
    headingLevel={2}
    title="Limites"
  />
${CODIGO_DOS_LIMITES.replace(/^/gm, '  ')}
</Card>`,
  },
  {
    id: 'cartao-com-acao-no-titulo',
    nome: 'Cartão com ação no título e tabela',
    descricao:
      'A ação do cartão (adicionar) fica à direita do título, e o corpo é a tabela sem margem, com remover em cada linha.',
    componentes: ['Card', 'Table', 'AvatarItem', 'ButtonIcon', 'Button'],
    Previa: PreviaCartaoAprovadores,
    largura: true,
    codigo: `<Card>
  <Card.Header
    description="Os aprovadores e até quanto cada um libera."
    headingLevel={2}
    title="Quem aprova"
    trailing={
      <Button size="sm" variant="ghost">
        <IconPlus />
        Adicionar aprovador
      </Button>
    }
  />
${CODIGO_DA_TABELA.replace(/^/gm, '  ')}
</Card>`,
  },
  {
    id: 'cartao-de-avisos',
    nome: 'Cartão de avisos com interruptores',
    descricao:
      'Cada linha liga ou desliga um aviso com o interruptor, e a descrição explica o efeito. O cartão salva por si.',
    componentes: ['Card', 'FieldRow', 'Switch', 'SaveStatus', 'Button'],
    pattern: 'salvar-por-cartao',
    Previa: PreviaCartaoAvisos,
    largura: true,
    codigo: `<Card>
  <Card.Header description="Quem fica sabendo de cada pedido em aprovação." headingLevel={2} title="Avisos" />
${CODIGO_DOS_AVISOS.replace(/^/gm, '  ')}
</Card>`,
  },
  {
    id: 'cartao-de-perigo',
    nome: 'Cartão de perigo',
    descricao: 'A ação que desliga algo, isolada num cartão no fim da página, com o botão em tom de perigo.',
    componentes: ['Card', 'FieldRow', 'Button'],
    pattern: 'bloco-de-ajustes',
    Previa: PreviaCartaoDePerigo,
    largura: true,
    codigo: `<Card>
  <Card.Header description="Para todas as carteiras, até ser ligada de novo." headingLevel={2} title="Desligar a aprovação" />
${CODIGO_DO_PERIGO.replace(/^/gm, '  ')}
</Card>`,
  },
];

export const fragmentsDeConfiguracaoComIndice: readonly Fragmento[] = [
  {
    id: 'indice-lateral',
    nome: 'Índice lateral da página',
    descricao:
      'Os cartões na coluna principal e, ao lado, o índice com as seções: o item da seção à vista fica marcado e o clique leva até ela. Em largura estreita o índice some.',
    componentes: ['Columns', 'Card', 'Stack'],
    Previa: PreviaDoIndice,
    largura: true,
    codigo: `<Columns>
  <Columns.Main>
    <Stack>
      <Card id="secao-limites">
        <Card.Header headingLevel={2} title="Limites" />
        …
      </Card>
      <Card id="secao-avisos">
        <Card.Header headingLevel={2} title="Avisos" />
        …
      </Card>
      <Card id="secao-perigo">
        <Card.Header headingLevel={2} title="Desligar a aprovação" />
        …
      </Card>
    </Stack>
  </Columns.Main>
  <Columns.Index
    items={[
      { id: 'secao-limites', label: 'Limites' },
      { id: 'secao-avisos', label: 'Avisos' },
      { id: 'secao-perigo', label: 'Desligar a aprovação' },
    ]}
  />
</Columns>`,
  },
  {
    id: 'cartao-ancorado-ao-indice',
    nome: 'Cartão ancorado ao índice',
    descricao:
      'O cartão leva o id que o item do índice aponta como destino. O rótulo do índice, Nesta página por padrão, pode ser trocado.',
    componentes: ['Columns', 'Card'],
    Previa: PreviaDoCartaoAncorado,
    largura: true,
    codigo: `<Columns>
  <Columns.Main>
    <Card id="secao-aprovadores">
      <Card.Header headingLevel={2} title="Quem aprova" />
      …
    </Card>
  </Columns.Main>
  <Columns.Index items={[{ id: 'secao-aprovadores', label: 'Quem aprova' }]} label="Nesta seção" />
</Columns>`,
  },
  {
    id: 'avisos-com-salvar',
    nome: 'Avisos com salvar por cartão',
    descricao:
      'Dentro da coluna principal, cada cartão salva sozinho: o interruptor altera, a situação avisa e o rodapé confirma.',
    componentes: ['Card', 'FieldRow', 'Switch', 'SaveStatus', 'Button'],
    pattern: 'salvar-por-cartao',
    Previa: PreviaDoAvisos,
    largura: true,
    codigo: CODIGO_DOS_AVISOS,
  },
];
