import { AnnotatedSection, Badge, Card, Columns, PageHeader, Stack } from '@plenustech/design-system';
import { Coluna, Pagina, type LarguraDaColuna } from '../Pagina';
import { BotaoDaAcao, CartaoComTitulo, SECOES } from './ConfiguracaoSecaoPecas';

export type Arranjo = 'anotado' | 'empilhado' | 'indice';

const LARGURAS: Record<Arranjo, LarguraDaColuna> = { anotado: 1120, empilhado: 760, indice: 1000 };

function Secoes({ arranjo }: { arranjo: Arranjo }) {
  if (arranjo === 'anotado') {
    return SECOES.map((secao) => (
      <AnnotatedSection
        action={secao.acao ? <BotaoDaAcao rotulo={secao.acao} /> : undefined}
        description={secao.explicacao}
        key={secao.id}
        title={secao.titulo}
      >
        <Card>{secao.corpo}</Card>
      </AnnotatedSection>
    ));
  }

  const empilhadas = (
    <Stack>
      {SECOES.map((secao) => (
        <CartaoComTitulo id={`secao-${secao.id}`} key={secao.id} secao={secao} />
      ))}
    </Stack>
  );

  return arranjo === 'indice' ? (
    <Columns>
      <Columns.Main>{empilhadas}</Columns.Main>
      <Columns.Index items={SECOES.map(({ id, titulo }) => ({ id: `secao-${id}`, label: titulo }))} />
    </Columns>
  ) : (
    empilhadas
  );
}

export function ConfiguracaoSecao({ arranjo }: { arranjo: Arranjo }) {
  return (
    <Pagina caminho={['Configurações', 'Descontos e aprovação']}>
      <PageHeader maxWidth={`${LARGURAS[arranjo]}px`}>
        <PageHeader.Title>Descontos e aprovação</PageHeader.Title>
        <PageHeader.Badges>
          <Badge tone="success">Aprovação ligada</Badge>
        </PageHeader.Badges>
        <PageHeader.Description>Até onde o vendedor concede sozinho, e quem aprova acima disso.</PageHeader.Description>
      </PageHeader>
      <Coluna largura={LARGURAS[arranjo]}>
        <Secoes arranjo={arranjo} />
      </Coluna>
    </Pagina>
  );
}
