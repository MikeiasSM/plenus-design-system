import { useState } from 'react';
import { Button, Card, IconPlus } from '@plenustech/design-system';
import { PRODUTOS } from '../dados';
import { CamposEssenciais, DialogoNovoProduto, NOVO, TabelaDeProdutos } from '../telas/ProdutosPecas';
import type { Fragmento } from '../telas';

function PreviaDoDialogo() {
  const [aberto, setAberto] = useState(false);
  const [novo, setNovo] = useState(NOVO);

  return (
    <>
      <Button onClick={() => setAberto(true)}>
        <IconPlus />
        Novo produto
      </Button>
      <DialogoNovoProduto
        aberto={aberto}
        aoAbrirOuFechar={setAberto}
        aoCriar={() => {
          setNovo(NOVO);
          setAberto(false);
        }}
        aoMudar={setNovo}
        novo={novo}
      />
    </>
  );
}

function PreviaDosCampos() {
  const [novo, setNovo] = useState(NOVO);

  return (
    <Card>
      <Card.Body>
        <CamposEssenciais aoMudar={setNovo} novo={novo} />
      </Card.Body>
    </Card>
  );
}

function PreviaDaTabela() {
  const [produtos, setProdutos] = useState(PRODUTOS.slice(0, 5));
  const recemCriado = produtos.length > 5 ? produtos[0].id : undefined;

  return (
    <Card>
      <Card.Body flush>
        <TabelaDeProdutos produtos={produtos} recemCriado={recemCriado} />
      </Card.Body>
      <Card.Footer>
        <Button
          onClick={() =>
            setProdutos([
              {
                id: `P-${1001 + produtos.length}`,
                descricao: 'Produto novo',
                unidade: 'Un',
                preco: 50,
                estoque: 10,
                minimo: 5,
              },
              ...produtos,
            ])
          }
          size="sm"
          variant="secondary"
        >
          Simular criação
        </Button>
      </Card.Footer>
    </Card>
  );
}

export const fragmentsDeProdutos: readonly Fragmento[] = [
  {
    id: 'dialogo-de-cadastro-rapido',
    nome: 'Diálogo de cadastro rápido',
    descricao:
      'Cria o item sem sair da lista. Criar só habilita com a descrição preenchida; Cancelar e Esc fecham sem gravar.',
    componentes: ['Dialog', 'Button', 'InputText', 'Select', 'InputCurrency', 'InputNumber', 'Grid', 'Stack'],
    Previa: PreviaDoDialogo,
    largura: true,
    codigo: `const [aberto, setAberto] = useState(false);
const [novo, setNovo] = useState({ descricao: '', unidade: 'Un', preco: 0, estoque: 0 });

<Button onClick={() => setAberto(true)}>
  <IconPlus />
  Novo produto
</Button>

<Dialog
  description="Os campos essenciais. O código é gerado sozinho."
  footer={
    <>
      <Button onClick={() => setAberto(false)} variant="secondary">
        Cancelar
      </Button>
      <Button disabled={!novo.descricao.trim()} onClick={incluir}>
        Criar produto
      </Button>
    </>
  }
  onOpenChange={setAberto}
  open={aberto}
  title="Novo produto"
>
  <Stack>
    <InputText
      autoFocus
      label="Descrição"
      onValueChange={(descricao) => setNovo({ ...novo, descricao })}
      required
      value={novo.descricao}
    />
    <Grid columns={3} minColumnWidth={150}>
      <Select label="Unidade" onValueChange={(unidade) => setNovo({ ...novo, unidade })} options={unidades} value={novo.unidade} />
      <InputCurrency label="Preço" onValueChange={(preco) => setNovo({ ...novo, preco: preco ?? 0 })} value={novo.preco} />
      <InputNumber label="Estoque inicial" onValueChange={(estoque) => setNovo({ ...novo, estoque: estoque ?? 0 })} value={novo.estoque} />
    </Grid>
  </Stack>
</Dialog>`,
  },
  {
    id: 'campos-em-grade',
    nome: 'Campos essenciais em grade',
    descricao:
      'A descrição ocupa a linha inteira e os três campos curtos dividem a linha de baixo; em largura estreita a grade empilha sozinha.',
    componentes: ['Stack', 'Grid', 'InputText', 'Select', 'InputCurrency', 'InputNumber'],
    Previa: PreviaDosCampos,
    largura: true,
    codigo: `<Stack>
  <InputText
    label="Descrição"
    onValueChange={(descricao) => setNovo({ ...novo, descricao })}
    required
    value={novo.descricao}
  />
  <Grid columns={3} minColumnWidth={150}>
    <Select label="Unidade" onValueChange={(unidade) => setNovo({ ...novo, unidade })} options={unidades} value={novo.unidade} />
    <InputCurrency label="Preço" onValueChange={(preco) => setNovo({ ...novo, preco: preco ?? 0 })} value={novo.preco} />
    <InputNumber label="Estoque inicial" onValueChange={(estoque) => setNovo({ ...novo, estoque: estoque ?? 0 })} value={novo.estoque} />
  </Grid>
</Stack>`,
  },
  {
    id: 'tabela-com-item-novo',
    nome: 'Tabela com o item recém-criado',
    descricao:
      'O item criado entra no topo da tabela com o selo Novo, e a situação sinaliza o estoque abaixo do mínimo. Preço e estoque alinham à direita.',
    componentes: ['Table', 'Badge', 'Card'],
    Previa: PreviaDaTabela,
    largura: true,
    codigo: `<Card>
  <Card.Body flush>
    <Table label="Produtos">
      <Table.Header>
        <Table.Column id="id">Código</Table.Column>
        <Table.Column id="descricao">Descrição</Table.Column>
        <Table.Column hideBelow="md" id="unidade">Unidade</Table.Column>
        <Table.Column id="preco" numeric>Preço</Table.Column>
        <Table.Column id="estoque" numeric>Estoque</Table.Column>
        <Table.Column id="situacao">Situação</Table.Column>
      </Table.Header>
      <Table.Body items={produtos}>
        {(produto) => (
          <Table.Row id={produto.id}>
            <Table.Cell>{produto.id}</Table.Cell>
            <Table.Cell>
              {produto.descricao} {produto.id === recemCriado && <Badge tone="info">Novo</Badge>}
            </Table.Cell>
            <Table.Cell>{produto.unidade}</Table.Cell>
            <Table.Cell>{formatCurrency(produto.preco)}</Table.Cell>
            <Table.Cell>{formatNumber(produto.estoque)}</Table.Cell>
            <Table.Cell>
              {produto.estoque < produto.minimo && <Badge tone="danger">Abaixo do mínimo</Badge>}
            </Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table>
  </Card.Body>
</Card>`,
  },
];
