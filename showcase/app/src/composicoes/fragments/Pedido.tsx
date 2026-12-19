import { Button, Stack } from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import type { Fragmento } from '../telas';
import {
  CabecalhoDoPedido,
  CartaoDeAndamento,
  CartaoDeDefinicoes,
  CartaoDeItens,
  DADOS_DA_ENTREGA,
  DADOS_DO_CLIENTE,
} from '../telas/PedidoPecas';

function PreviaDasDefinicoes() {
  return (
    <Stack>
      <CartaoDeDefinicoes
        itens={DADOS_DO_CLIENTE}
        titulo="Cliente"
        trailing={
          <Button href={`${CAMINHO_DAS_COMPOSICOES}/clientes-base`} size="sm" variant="ghost">
            Ver base
          </Button>
        }
      />
      <CartaoDeDefinicoes itens={DADOS_DA_ENTREGA} titulo="Entrega" />
    </Stack>
  );
}

export const fragmentsDePedido: readonly Fragmento[] = [
  {
    id: 'cabecalho-do-registro',
    nome: 'Cabeçalho do registro',
    descricao:
      'Voltar, título, situação em selos, contexto em uma linha e as ações: o excedente no menu, a secundária e a principal por último.',
    componentes: ['PageHeader', 'Menu', 'ButtonIcon', 'Button', 'Badge'],
    pattern: 'menu-de-acoes-do-cabecalho',
    Previa: CabecalhoDoPedido,
    largura: true,
    codigo: `<PageHeader maxWidth="1120px">
  <PageHeader.Back href="/pedidos" label="Voltar para Pedidos">
    Pedidos
  </PageHeader.Back>
  <PageHeader.Title>Pedido #{pedido.numero}</PageHeader.Title>
  <PageHeader.Badges>
    <Badge tone="warning">Aguardando aprovação</Badge>
    <Badge tone="neutral">Boleto 28 dias</Badge>
  </PageHeader.Badges>
  <PageHeader.Context>
    <span>{pedido.cliente}</span>
    <span>criado em {formatDate(pedido.data)}</span>
    <span>{itens.length} itens</span>
  </PageHeader.Context>
  <PageHeader.Actions>
    <Menu items={maisAcoes} label="Mais ações">
      <ButtonIcon icon={<IconMore />} label="Mais ações" />
    </Menu>
    <Button variant="secondary">
      <IconPencil />
      Editar
    </Button>
    <Button>Aprovar pedido</Button>
  </PageHeader.Actions>
</PageHeader>`,
  },
  {
    id: 'itens-com-totais',
    nome: 'Itens com totais no rodapé',
    descricao:
      'A tabela dos itens sem margem no cartão e, no rodapé, subtotal, ajustes e total em destaque. As colunas secundárias somem em tela estreita.',
    componentes: ['Card', 'Table', 'DescriptionList'],
    pattern: 'totais-no-rodape',
    Previa: CartaoDeItens,
    largura: true,
    codigo: `<Card>
  <Card.Header description="Pagamento por boleto em 28 dias." headingLevel={2} title="Itens do pedido" />
  <Card.Body flush>
    <Table label="Itens do pedido" size="sm">
      <Table.Header>
        <Table.Column id="produto">Produto</Table.Column>
        <Table.Column hideBelow="sm" id="codigo" width="128px">Código</Table.Column>
        <Table.Column id="quantidade" numeric>Qtd.</Table.Column>
        <Table.Column hideBelow="md" id="unitario" numeric>Unitário</Table.Column>
        <Table.Column id="total" numeric>Total</Table.Column>
      </Table.Header>
      <Table.Body items={itens}>
        {(item) => (
          <Table.Row id={item.id}>
            <Table.Cell>{item.nome}</Table.Cell>
            <Table.Cell>{item.id}</Table.Cell>
            <Table.Cell>{item.quantidade}</Table.Cell>
            <Table.Cell>{formatCurrency(item.unitario)}</Table.Cell>
            <Table.Cell>{formatCurrency(item.quantidade * item.unitario)}</Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table>
  </Card.Body>
  <Card.Footer>
    <DescriptionList layout="inline">
      <DescriptionList.Item term="Subtotal">{formatCurrency(subtotal)}</DescriptionList.Item>
      <DescriptionList.Item term={\`Desconto (\${formatPercent(percentual)})\`}>
        − {formatCurrency(desconto)}
      </DescriptionList.Item>
      <DescriptionList.Item term="Frete">{formatCurrency(frete)}</DescriptionList.Item>
      <DescriptionList.Item emphasis term="Total">{formatCurrency(total)}</DescriptionList.Item>
    </DescriptionList>
  </Card.Footer>
</Card>`,
  },
  {
    id: 'andamento',
    nome: 'Andamento com comentário',
    descricao:
      'A linha do tempo do registro, com a etapa atual marcada, e o campo para a equipe comentar no rodapé do cartão.',
    componentes: ['Card', 'Timeline', 'Textarea', 'Button'],
    Previa: CartaoDeAndamento,
    codigo: `<Card>
  <Card.Header headingLevel={2} title="Andamento" />
  <Card.Body>
    <Timeline
      current="aprovacao"
      items={[
        { key: 'criado', label: 'Pedido criado', date: '03/11/2026 · 09:12', description: 'Por Ana Ribeiro' },
        { key: 'desconto', label: 'Desconto de 5% aplicado', date: '03/11/2026 · 09:14' },
        { key: 'aprovacao', label: 'Aguardando aprovação do gerente', date: '03/11/2026 · 09:15' },
        { key: 'separacao', label: 'Separação' },
        { key: 'entrega', label: 'Entrega' },
      ]}
      label="Andamento do pedido"
    />
  </Card.Body>
  <Card.Footer>
    <Textarea aria-label="Comentário" placeholder="Escreva um comentário para a equipe" />
    <Button size="sm" variant="secondary">Comentar</Button>
  </Card.Footer>
</Card>`,
  },
  {
    id: 'blocos-de-definicoes',
    nome: 'Cartões de definições',
    descricao: 'Termo e valor empilhados num cartão para cada assunto do registro, com uma ação opcional no cabeçalho.',
    componentes: ['Card', 'DescriptionList', 'Button', 'Stack'],
    Previa: PreviaDasDefinicoes,
    codigo: `<Stack>
  <Card>
    <Card.Header
      headingLevel={2}
      title="Cliente"
      trailing={<Button href="/clientes" size="sm" variant="ghost">Ver base</Button>}
    />
    <Card.Body>
      <DescriptionList>
        <DescriptionList.Item term="Nome">{pedido.cliente}</DescriptionList.Item>
        <DescriptionList.Item term="CNPJ">12.345.678/0001-95</DescriptionList.Item>
        <DescriptionList.Item term="Contato">Fernanda Alves · (77) 3000-0000</DescriptionList.Item>
        <DescriptionList.Item term="Crédito disponível">{formatCurrency(18400)}</DescriptionList.Item>
      </DescriptionList>
    </Card.Body>
  </Card>
  <Card>
    <Card.Header headingLevel={2} title="Entrega" />
    <Card.Body>
      <DescriptionList>
        <DescriptionList.Item term="Endereço">Av. das Palmeiras, 2210, Centro, Santa Aurora, GO</DescriptionList.Item>
        <DescriptionList.Item term="Transportadora">Rota Sul Transportes</DescriptionList.Item>
        <DescriptionList.Item term="Previsão">{formatDate(previsao)}</DescriptionList.Item>
      </DescriptionList>
    </Card.Body>
  </Card>
</Stack>`,
  },
];
