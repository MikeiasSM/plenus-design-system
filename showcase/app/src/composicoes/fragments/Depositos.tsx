import { useState } from 'react';
import { PageHeader, Stack } from '@plenustech/design-system';
import type { Fragmento } from '../telas';
import { CartoesDeDepositos, TabelaDeDepositos, TrocaDeForma, type Forma } from '../telas/DepositosPecas';

function PreviaDaTroca() {
  const [forma, setForma] = useState<Forma>('cartoes');

  return (
    <Stack>
      <PageHeader>
        <PageHeader.Title>Depósitos</PageHeader.Title>
        <PageHeader.Actions>
          <TrocaDeForma aoMudar={setForma} forma={forma} />
        </PageHeader.Actions>
      </PageHeader>
      {forma === 'cartoes' ? <CartoesDeDepositos /> : <TabelaDeDepositos />}
    </Stack>
  );
}

export const fragmentsDeDepositos: readonly Fragmento[] = [
  {
    id: 'troca-de-forma',
    nome: 'Troca entre cartões e tabela',
    descricao:
      'O controle segmentado no cabeçalho, ao lado da ação principal, alterna a mesma lista entre as duas formas sem sair da página.',
    componentes: ['SegmentedControl', 'PageHeader', 'Button', 'Card', 'Table', 'Grid'],
    Previa: PreviaDaTroca,
    largura: true,
    codigo: `const [forma, setForma] = useState('cartoes');

<PageHeader.Actions>
  <SegmentedControl
    items={[
      { label: 'Cartões', value: 'cartoes', icon: <IconGrid /> },
      { label: 'Tabela', value: 'tabela', icon: <IconTable /> },
    ]}
    label="Forma de exibição"
    onValueChange={setForma}
    value={forma}
  />
  <Button>
    <IconPlus />
    Novo depósito
  </Button>
</PageHeader.Actions>

{forma === 'cartoes' ? <Cartoes /> : <Tabela />}`,
  },
  {
    id: 'cartoes-de-registro',
    nome: 'Grade de cartões',
    descricao:
      'Um cartão por registro, com o tipo em selo, o local, a ocupação em barra e o resumo no rodapé. A grade reflui pela largura mínima do cartão.',
    componentes: ['Grid', 'Card', 'Progress', 'Badge', 'Text'],
    Previa: CartoesDeDepositos,
    largura: true,
    codigo: `<Grid minColumnWidth={300}>
  {depositos.map((deposito) => (
    <Card key={deposito.id}>
      <Card.Header
        badge={<Badge tone={tipos[deposito.tipo].tom}>{tipos[deposito.tipo].rotulo}</Badge>}
        description={deposito.local}
        headingLevel={2}
        title={deposito.nome}
      />
      <Card.Body>
        <Progress label="Ocupação" showValue value={deposito.ocupacao} />
      </Card.Body>
      <Card.Footer
        start={
          <Text tone="tertiary" variant="caption">
            {formatNumber(deposito.itens)} itens · {deposito.responsavel}
          </Text>
        }
      />
    </Card>
  ))}
</Grid>`,
  },
  {
    id: 'tabela-de-registros',
    nome: 'Tabela curta com colunas que somem',
    descricao:
      'A mesma lista em tabela sem seleção nem ordenação: Local e Responsável saem em telas menores, e os números ficam alinhados à direita.',
    componentes: ['Card', 'Table', 'Badge'],
    Previa: TabelaDeDepositos,
    largura: true,
    codigo: `<Card>
  <Card.Body flush>
    <Table label="Depósitos">
      <Table.Header>
        <Table.Column id="nome">Depósito</Table.Column>
        <Table.Column id="tipo">Tipo</Table.Column>
        <Table.Column hideBelow="md" id="local">Local</Table.Column>
        <Table.Column hideBelow="lg" id="responsavel">Responsável</Table.Column>
        <Table.Column id="itens" numeric>Itens</Table.Column>
        <Table.Column id="ocupacao" numeric>Ocupação</Table.Column>
      </Table.Header>
      <Table.Body items={depositos}>
        {(deposito) => (
          <Table.Row id={deposito.id}>
            <Table.Cell>{deposito.nome}</Table.Cell>
            <Table.Cell><Badge tone={tipos[deposito.tipo].tom}>{tipos[deposito.tipo].rotulo}</Badge></Table.Cell>
            <Table.Cell>{deposito.local}</Table.Cell>
            <Table.Cell>{deposito.responsavel}</Table.Cell>
            <Table.Cell>{formatNumber(deposito.itens)}</Table.Cell>
            <Table.Cell>{formatPercent(deposito.ocupacao / 100)}</Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table>
  </Card.Body>
</Card>`,
  },
];
