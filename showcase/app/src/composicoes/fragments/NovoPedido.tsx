import { useState } from 'react';
import { Button, Card, SaveBar, Text } from '@plenustech/design-system';
import { CLIENTES, VENDEDORES } from '../dados';
import type { Fragmento } from '../telas';
import {
  CartaoDeItensEditaveis,
  CartaoDeResumo,
  CartaoDoCliente,
  ITENS_INICIAIS,
  itensComAlteracao,
  itensComNovo,
  itensSem,
  subtotalDe,
} from '../telas/NovoPedidoPecas';

function PreviaDosItens() {
  const [itens, setItens] = useState(ITENS_INICIAIS);

  return (
    <CartaoDeItensEditaveis
      aoAcrescentar={() => setItens(itensComNovo(itens))}
      aoAlterar={(chave, parcial) => setItens(itensComAlteracao(itens, chave, parcial))}
      aoRemover={(chave) => setItens(itensSem(itens, chave))}
      itens={itens}
    />
  );
}

function PreviaDoResumo() {
  const [desconto, setDesconto] = useState<number | null>(7);

  return <CartaoDeResumo aoMudarDesconto={setDesconto} desconto={desconto} subtotal={subtotalDe(ITENS_INICIAIS)} />;
}

function PreviaDoCliente() {
  const [cliente, setCliente] = useState(CLIENTES[0]);
  const [vendedor, setVendedor] = useState(VENDEDORES[0]);

  return (
    <CartaoDoCliente
      aoAlterarCliente={setCliente}
      aoAlterarVendedor={setVendedor}
      cliente={cliente}
      vendedor={vendedor}
    />
  );
}

const PENDENTE = 'O desconto mudou e ainda não foi salvo.';

function PreviaDaBarra() {
  const [nome, setNome] = useState(PENDENTE);
  const [alterado, setAlterado] = useState(true);
  const [salvando, setSalvando] = useState(false);

  function salvar() {
    setSalvando(true);
    window.setTimeout(() => {
      setSalvando(false);
      setAlterado(false);
      setNome('Alterações salvas');
    }, 900);
  }

  return (
    <Card>
      <SaveBar
        onDiscard={() => {
          setAlterado(false);
          setNome('Alterações descartadas');
        }}
        onSave={salvar}
        open={alterado}
        saving={salvando}
      />
      <Card.Body>
        <Text>{nome}</Text>
        {!alterado && (
          <Button
            onClick={() => {
              setAlterado(true);
              setNome(PENDENTE);
            }}
            size="sm"
            variant="secondary"
          >
            Alterar de novo
          </Button>
        )}
      </Card.Body>
    </Card>
  );
}

export const fragmentsDeNovoPedido: readonly Fragmento[] = [
  {
    id: 'barra-de-salvar',
    nome: 'Barra de salvar',
    descricao:
      'A barra que aparece sozinha quando o formulário difere do salvo, com Salvar e Descartar. Durante o salvamento o botão fica ocupado e o descarte, desabilitado.',
    componentes: ['SaveBar'],
    Previa: PreviaDaBarra,
    largura: true,
    codigo: `const [rascunho, setRascunho] = useState(salvo);
const [salvando, setSalvando] = useState(false);
const alterado = JSON.stringify(rascunho) !== JSON.stringify(salvo);

<SaveBar
  onDiscard={() => setRascunho(salvo)}
  onSave={salvar}
  open={alterado}
  saving={salvando}
/>`,
  },
  {
    id: 'itens-editaveis',
    nome: 'Itens editáveis em tabela',
    descricao:
      'Cada linha com seu produto e sua quantidade, total calculado e botão de remover com o nome da linha. O cabeçalho adiciona itens.',
    componentes: ['Card', 'Table', 'Select', 'InputNumber', 'ButtonIcon', 'Button', 'VisuallyHidden'],
    pattern: 'coluna-de-acao-de-linha',
    Previa: PreviaDosItens,
    largura: true,
    codigo: `<Card>
  <Card.Header
    description="Produtos e quantidades do pedido."
    headingLevel={2}
    title="Itens"
    trailing={
      <Button onClick={adicionarItem} size="sm" variant="ghost">
        <IconPlus />
        Adicionar item
      </Button>
    }
  />
  <Card.Body flush>
    <Table label="Itens do pedido" size="sm">
      <Table.Header>
        <Table.Column id="produto">Produto</Table.Column>
        <Table.Column id="quantidade" width="120px">Quantidade</Table.Column>
        <Table.Column hideBelow="md" id="total" numeric>Total</Table.Column>
        <Table.Column align="end" id="remover">
          <VisuallyHidden>Remover</VisuallyHidden>
        </Table.Column>
      </Table.Header>
      <Table.Body items={itens.map((item, indice) => ({ ...item, id: String(item.chave), posicao: indice + 1 }))}>
        {(item) => (
          <Table.Row id={item.id}>
            <Table.Cell>
              <Select
                aria-label={\`Produto do item \${item.posicao}\`}
                onValueChange={(produto) => alterarItem(item.chave, { produto })}
                options={produtos.map((produto) => ({ label: produto.descricao, value: produto.id }))}
                value={item.produto}
              />
            </Table.Cell>
            <Table.Cell>
              <InputNumber
                aria-label={\`Quantidade do item \${item.posicao}, \${descricaoDe(item.produto)}\`}
                onValueChange={(quantidade) => alterarItem(item.chave, { quantidade })}
                value={item.quantidade}
              />
            </Table.Cell>
            <Table.Cell>{formatCurrency(precoDe(item.produto) * (item.quantidade ?? 0))}</Table.Cell>
            <Table.Cell>
              <ButtonIcon
                icon={<IconTrash />}
                label={\`Remover item \${item.posicao}, \${descricaoDe(item.produto)}\`}
                onClick={() => removerItem(item.chave)}
                size="sm"
                variant="ghost"
              />
            </Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table>
  </Card.Body>
</Card>`,
  },
  {
    id: 'resumo-com-desconto',
    nome: 'Resumo com desconto',
    descricao:
      'O campo de desconto em porcentagem com a regra na dica e, no rodapé, o subtotal, o abatimento e o total recalculados a cada digitação.',
    componentes: ['Card', 'InputNumber', 'DescriptionList'],
    pattern: 'totais-no-rodape',
    Previa: PreviaDoResumo,
    codigo: `<Card>
  <Card.Header headingLevel={2} title="Resumo" />
  <Card.Body>
    <InputNumber
      decimalScale={1}
      hint="Acima de 5% o pedido vai para aprovação."
      label="Desconto"
      onValueChange={setDesconto}
      unit="%"
      value={desconto}
    />
  </Card.Body>
  <Card.Footer>
    <DescriptionList layout="inline">
      <DescriptionList.Item term="Subtotal">{formatCurrency(subtotal)}</DescriptionList.Item>
      <DescriptionList.Item term="Desconto">− {formatCurrency(abatimento)}</DescriptionList.Item>
      <DescriptionList.Item emphasis term="Total">{formatCurrency(subtotal - abatimento)}</DescriptionList.Item>
    </DescriptionList>
  </Card.Footer>
</Card>`,
  },
  {
    id: 'cliente-e-vendedor',
    nome: 'Campos lado a lado',
    descricao:
      'Dois campos por linha que passam a um só em tela estreita, com o obrigatório marcado. O arranjo é de Grid, sem largura fixa.',
    componentes: ['Card', 'Grid', 'Select'],
    Previa: PreviaDoCliente,
    largura: true,
    codigo: `<Card>
  <Card.Header description="Quem compra e quem vende." headingLevel={2} title="Cliente" />
  <Card.Body>
    <Grid columns={2} minColumnWidth={252}>
      <Select
        label="Cliente"
        onValueChange={setCliente}
        options={clientes.map((nome) => ({ label: nome, value: nome }))}
        required
        value={cliente}
      />
      <Select
        label="Vendedor"
        onValueChange={setVendedor}
        options={vendedores.map((nome) => ({ label: nome, value: nome }))}
        value={vendedor}
      />
    </Grid>
  </Card.Body>
</Card>`,
  },
];
