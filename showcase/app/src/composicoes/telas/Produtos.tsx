import { useState } from 'react';
import { Alert, Button, Card, IconPlus, PageHeader, Stack } from '@plenustech/design-system';
import { PRODUTOS } from '../dados';
import { Coluna, Pagina } from '../Pagina';
import { DialogoNovoProduto, NOVO, TabelaDeProdutos, type Produto } from './ProdutosPecas';

export function Produtos() {
  const [produtos, setProdutos] = useState<Produto[]>(PRODUTOS);
  const [novo, setNovo] = useState(NOVO);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [recemCriado, setRecemCriado] = useState<string>();

  function incluir() {
    const id = `P-${1000 + produtos.length + 1}`;
    setProdutos([{ ...novo, id }, ...produtos]);
    setRecemCriado(id);
    setNovo(NOVO);
    setDialogoAberto(false);
  }

  return (
    <Pagina caminho={['Estoque', 'Produtos']}>
      <PageHeader maxWidth="1120px">
        <PageHeader.Title>Produtos</PageHeader.Title>
        <PageHeader.Description>Catálogo de peças e serviços com estoque e preço de venda.</PageHeader.Description>
        <PageHeader.Actions>
          <Button onClick={() => setDialogoAberto(true)}>
            <IconPlus />
            Novo produto
          </Button>
        </PageHeader.Actions>
      </PageHeader>
      <Coluna largura={1120}>
        <Stack>
          <Alert title="Criar sem sair da lista" tone="info">
            Novo produto abre um diálogo com os campos essenciais. O item entra no topo da tabela, marcado como novo.
          </Alert>
          <Card>
            <Card.Body flush>
              <TabelaDeProdutos produtos={produtos} recemCriado={recemCriado} />
            </Card.Body>
          </Card>
        </Stack>
      </Coluna>
      <DialogoNovoProduto
        aberto={dialogoAberto}
        aoAbrirOuFechar={setDialogoAberto}
        aoCriar={incluir}
        aoMudar={setNovo}
        novo={novo}
      />
    </Pagina>
  );
}
