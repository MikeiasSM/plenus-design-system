import {
  Button,
  ButtonIcon,
  Card,
  DescriptionList,
  Grid,
  IconPlus,
  IconTrash,
  InputNumber,
  Select,
  Table,
  formatCurrency,
  formatPercent,
  VisuallyHidden,
} from '@plenustech/design-system';
import { CLIENTES, DESCONTO_DO_PEDIDO, PRODUTOS, VENDEDORES } from '../dados';

export interface Item {
  chave: number;
  produto: string;
  quantidade: number | null;
}

export const ITENS_INICIAIS: Item[] = [
  { chave: 1, produto: 'PF-2204', quantidade: 4 },
  { chave: 2, produto: 'FO-1180', quantidade: 10 },
];

export const precoDe = (produto: string) => PRODUTOS.find((candidato) => candidato.id === produto)?.preco ?? 0;
const descricaoDe = (produto: string) => PRODUTOS.find((candidato) => candidato.id === produto)?.descricao ?? produto;

export const subtotalDe = (itens: readonly Item[]) =>
  itens.reduce((soma, item) => soma + precoDe(item.produto) * (item.quantidade ?? 0), 0);

export const itensComAlteracao = (itens: readonly Item[], chave: number, parcial: Partial<Item>) =>
  itens.map((item) => (item.chave === chave ? { ...item, ...parcial } : item));

export const itensSem = (itens: readonly Item[], chave: number) => itens.filter((item) => item.chave !== chave);

export const itensComNovo = (itens: readonly Item[]) => [
  ...itens,
  { chave: Math.max(0, ...itens.map((item) => item.chave)) + 1, produto: PRODUTOS[2].id, quantidade: 1 },
];

interface CartaoDoClienteProps {
  aoAlterarCliente: (cliente: string) => void;
  aoAlterarVendedor: (vendedor: string) => void;
  cliente: string;
  vendedor: string;
}

export function CartaoDoCliente({ aoAlterarCliente, aoAlterarVendedor, cliente, vendedor }: CartaoDoClienteProps) {
  return (
    <Card>
      <Card.Header description="Quem compra e quem vende." headingLevel={2} title="Cliente" />
      <Card.Body>
        <Grid columns={2} minColumnWidth={252}>
          <Select
            label="Cliente"
            onValueChange={aoAlterarCliente}
            options={CLIENTES.map((nome) => ({ label: nome, value: nome }))}
            required
            value={cliente}
          />
          <Select
            label="Vendedor"
            onValueChange={aoAlterarVendedor}
            options={VENDEDORES.map((nome) => ({ label: nome, value: nome }))}
            value={vendedor}
          />
        </Grid>
      </Card.Body>
    </Card>
  );
}

interface CartaoDeItensEditaveisProps {
  aoAcrescentar: () => void;
  aoAlterar: (chave: number, parcial: Partial<Item>) => void;
  aoRemover: (chave: number) => void;
  itens: readonly Item[];
}

export function CartaoDeItensEditaveis({ aoAcrescentar, aoAlterar, aoRemover, itens }: CartaoDeItensEditaveisProps) {
  return (
    <Card>
      <Card.Header
        description="Produtos e quantidades do pedido."
        headingLevel={2}
        title="Itens"
        trailing={
          <Button onClick={aoAcrescentar} size="sm" variant="ghost">
            <IconPlus />
            Adicionar item
          </Button>
        }
      />
      <Card.Body flush>
        <Table label="Itens do pedido" size="sm">
          <Table.Header>
            <Table.Column id="produto">Produto</Table.Column>
            <Table.Column id="quantidade" width="120px">
              Quantidade
            </Table.Column>
            <Table.Column hideBelow="md" id="total" numeric>
              Total
            </Table.Column>
            <Table.Column align="end" id="remover">
              <VisuallyHidden>Remover</VisuallyHidden>
            </Table.Column>
          </Table.Header>
          <Table.Body items={itens.map((item, indice) => ({ ...item, id: String(item.chave), posicao: indice + 1 }))}>
            {(item) => (
              <Table.Row id={item.id}>
                <Table.Cell>
                  <Select
                    aria-label={`Produto do item ${item.posicao}`}
                    onValueChange={(produto) => aoAlterar(item.chave, { produto })}
                    options={PRODUTOS.map((produto) => ({ label: produto.descricao, value: produto.id }))}
                    value={item.produto}
                  />
                </Table.Cell>
                <Table.Cell>
                  <InputNumber
                    aria-label={`Quantidade do item ${item.posicao}, ${descricaoDe(item.produto)}`}
                    onValueChange={(quantidade) => aoAlterar(item.chave, { quantidade })}
                    value={item.quantidade}
                  />
                </Table.Cell>
                <Table.Cell>{formatCurrency(precoDe(item.produto) * (item.quantidade ?? 0))}</Table.Cell>
                <Table.Cell>
                  <ButtonIcon
                    icon={<IconTrash />}
                    label={`Remover item ${item.posicao}, ${descricaoDe(item.produto)}`}
                    onClick={() => aoRemover(item.chave)}
                    size="sm"
                    variant="ghost"
                  />
                </Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </Card.Body>
    </Card>
  );
}

interface CartaoDeResumoProps {
  aoMudarDesconto: (desconto: number | null) => void;
  desconto: number | null;
  subtotal: number;
}

export function CartaoDeResumo({ aoMudarDesconto, desconto, subtotal }: CartaoDeResumoProps) {
  const abatimento = (subtotal * (desconto ?? 0)) / 100;

  return (
    <Card>
      <Card.Header headingLevel={2} title="Resumo" />
      <Card.Body>
        <InputNumber
          decimalScale={1}
          hint={`Acima de ${formatPercent(DESCONTO_DO_PEDIDO)} o pedido vai para aprovação.`}
          label="Desconto"
          onValueChange={aoMudarDesconto}
          unit="%"
          value={desconto}
        />
      </Card.Body>
      <Card.Footer>
        <DescriptionList layout="inline">
          <DescriptionList.Item term="Subtotal">{formatCurrency(subtotal)}</DescriptionList.Item>
          <DescriptionList.Item term="Desconto">− {formatCurrency(abatimento)}</DescriptionList.Item>
          <DescriptionList.Item emphasis term="Total">
            {formatCurrency(subtotal - abatimento)}
          </DescriptionList.Item>
        </DescriptionList>
      </Card.Footer>
    </Card>
  );
}
