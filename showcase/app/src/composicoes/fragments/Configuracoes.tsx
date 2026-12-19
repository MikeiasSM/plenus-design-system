import { useState } from 'react';
import { PageHeader, Stack } from '@plenustech/design-system';
import { GRUPOS_DE_CONFIGURACAO } from '../dados';
import { BuscaDeConfiguracao, GrupoDeConfiguracao, SemResultado, filtrarGrupos } from '../telas/ConfiguracoesPecas';
import type { Fragmento } from '../telas';

function PreviaDoGrupo() {
  return <GrupoDeConfiguracao grupo={GRUPOS_DE_CONFIGURACAO[2]} />;
}

function PreviaDaBusca() {
  const [busca, setBusca] = useState('');
  const grupos = filtrarGrupos(GRUPOS_DE_CONFIGURACAO, busca);

  return (
    <Stack>
      <BuscaDeConfiguracao aoBuscar={setBusca} busca={busca} />
      {grupos.map((grupo) => (
        <GrupoDeConfiguracao grupo={grupo} key={grupo.nome} />
      ))}
      {grupos.length === 0 && <SemResultado />}
    </Stack>
  );
}

function PreviaDoCabecalho() {
  const [busca, setBusca] = useState('');

  return (
    <PageHeader>
      <PageHeader.Title>Configurações</PageHeader.Title>
      <PageHeader.Description>Ajustes da empresa, das vendas, do financeiro e do sistema.</PageHeader.Description>
      <PageHeader.Search>
        <BuscaDeConfiguracao aoBuscar={setBusca} busca={busca} />
      </PageHeader.Search>
    </PageHeader>
  );
}

export const fragmentsDeConfiguracoes: readonly Fragmento[] = [
  {
    id: 'grupo-de-links',
    nome: 'Grupo de configurações',
    descricao:
      'Um cartão por assunto, com os ajustes em grade de links: nome, estado atual em uma linha e tom de alerta para o que pede atenção. A grade cai para uma coluna em largura estreita.',
    componentes: ['Card', 'LinkList'],
    Previa: PreviaDoGrupo,
    largura: true,
    codigo: `<Card>
  <Card.Header headingLevel={2} title="Financeiro e fiscal" />
  <Card.Body flush>
    <LinkList aria-label="Financeiro e fiscal" layout="grid">
      <LinkList.Item description="2 conectadas, 1 por OFX" href="/configuracoes/contas" title="Contas bancárias" />
      <LinkList.Item description="Boleto, Pix, cartão e prazos" href="/configuracoes/pagamentos" title="Formas de pagamento" />
      <LinkList.Item description="Vence em 18 dias" href="/configuracoes/certificado" title="Certificado digital" tone="danger" />
      <LinkList.Item description="Série, numeração e envio por e-mail" href="/configuracoes/notas" title="Notas fiscais" />
    </LinkList>
  </Card.Body>
</Card>`,
  },
  {
    id: 'busca-de-configuracao',
    nome: 'Busca que filtra os grupos',
    descricao:
      'O campo filtra pelo nome e pelo estado, sem diferenciar caixa nem acento, e esconde os grupos que ficam sem itens. Sem resultado, aparece o aviso.',
    componentes: ['InputText', 'Card', 'LinkList', 'EmptyState', 'Stack'],
    Previa: PreviaDaBusca,
    largura: true,
    codigo: `const normalizar = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const [busca, setBusca] = useState('');
const termo = normalizar(busca.trim());
const grupos = GRUPOS.map((grupo) => ({
  ...grupo,
  itens: grupo.itens.filter(([nome, estado]) => !termo || normalizar(\`\${nome} \${estado}\`).includes(termo)),
})).filter((grupo) => grupo.itens.length > 0);

<Stack>
  <InputText
    aria-label="Buscar configuração"
    icon={<IconSearch />}
    onValueChange={setBusca}
    placeholder="Buscar: boleto, limite, certificado…"
    type="search"
    value={busca}
  />
  {grupos.map((grupo) => (
    <Card key={grupo.nome}>
      <Card.Header headingLevel={2} title={grupo.nome} />
      <Card.Body flush>
        <LinkList aria-label={grupo.nome} layout="grid">
          {grupo.itens.map(([nome, estado, alerta]) => (
            <LinkList.Item description={estado} href={rotaDe(nome)} key={nome} title={nome} tone={alerta ? 'danger' : 'neutral'} />
          ))}
        </LinkList>
      </Card.Body>
    </Card>
  ))}
  {grupos.length === 0 && (
    <Card>
      <Card.Body>
        <EmptyState description="Tente outro termo." size="sm" title="Nenhuma configuração com esse nome" />
      </Card.Body>
    </Card>
  )}
</Stack>`,
  },
  {
    id: 'busca-no-cabecalho',
    nome: 'Busca no cabeçalho da página',
    descricao:
      'O campo de busca no espaço próprio do cabeçalho, à direita do título e da descrição, para achar um ajuste sem navegar pelos grupos. Em largura estreita, passa para baixo do texto.',
    componentes: ['PageHeader', 'InputText'],
    Previa: PreviaDoCabecalho,
    largura: true,
    codigo: `<PageHeader>
  <PageHeader.Title>Configurações</PageHeader.Title>
  <PageHeader.Description>Ajustes da empresa, das vendas, do financeiro e do sistema.</PageHeader.Description>
  <PageHeader.Search>
    <InputText
      aria-label="Buscar configuração"
      icon={<IconSearch />}
      onValueChange={setBusca}
      placeholder="Buscar: boleto, limite, certificado…"
      type="search"
      value={busca}
    />
  </PageHeader.Search>
</PageHeader>`,
  },
];
