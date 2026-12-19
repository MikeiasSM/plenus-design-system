import { useState } from 'react';
import { Badge, Card, Columns, PageHeader, SaveBar, Stack, Textarea } from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { CLIENTES, VENDEDORES } from '../dados';
import { Coluna, Pagina } from '../Pagina';
import {
  CartaoDeItensEditaveis,
  CartaoDeResumo,
  CartaoDoCliente,
  ITENS_INICIAIS,
  itensComAlteracao,
  itensComNovo,
  itensSem,
  subtotalDe,
  type Item,
} from './NovoPedidoPecas';

interface Rascunho {
  cliente: string;
  desconto: number | null;
  itens: Item[];
  observacoes: string;
  vendedor: string;
}

const SALVO: Rascunho = {
  cliente: CLIENTES[0],
  vendedor: VENDEDORES[0],
  desconto: 0,
  observacoes: '',
  itens: ITENS_INICIAIS,
};

export function NovoPedido() {
  // O rascunho já traz um desconto acima do salvo, para a barra aparecer ao abrir a tela.
  const [rascunho, setRascunho] = useState<Rascunho>({ ...SALVO, desconto: 7 });
  const [salvo, setSalvo] = useState(SALVO);
  const [salvando, setSalvando] = useState(false);
  const alterado = JSON.stringify(rascunho) !== JSON.stringify(salvo);

  function alterar(parcial: Partial<Rascunho>) {
    setRascunho({ ...rascunho, ...parcial });
  }

  function salvar() {
    setSalvando(true);
    window.setTimeout(() => {
      setSalvo(rascunho);
      setSalvando(false);
    }, 900);
  }

  return (
    <Pagina caminho={['Vendas', 'Pedidos', 'Novo pedido']}>
      <SaveBar onDiscard={() => setRascunho(salvo)} onSave={salvar} open={alterado} saving={salvando} />
      <PageHeader maxWidth="1120px">
        <PageHeader.Back href={`${CAMINHO_DAS_COMPOSICOES}/pedidos`} label="Voltar para Pedidos">
          Pedidos
        </PageHeader.Back>
        <PageHeader.Title>Novo pedido</PageHeader.Title>
        <PageHeader.Badges>
          <Badge tone="neutral">Rascunho</Badge>
        </PageHeader.Badges>
        <PageHeader.Description>
          Preencha o cliente e os itens. As alterações aguardam a barra de salvar.
        </PageHeader.Description>
      </PageHeader>
      <Coluna largura={1120}>
        <Columns>
          <Columns.Main>
            <Stack>
              <CartaoDoCliente
                aoAlterarCliente={(cliente) => alterar({ cliente })}
                aoAlterarVendedor={(vendedor) => alterar({ vendedor })}
                cliente={rascunho.cliente}
                vendedor={rascunho.vendedor}
              />
              <CartaoDeItensEditaveis
                aoAcrescentar={() => alterar({ itens: itensComNovo(rascunho.itens) })}
                aoAlterar={(chave, parcial) => alterar({ itens: itensComAlteracao(rascunho.itens, chave, parcial) })}
                aoRemover={(chave) => alterar({ itens: itensSem(rascunho.itens, chave) })}
                itens={rascunho.itens}
              />
            </Stack>
          </Columns.Main>
          <Columns.Aside>
            <Stack>
              <CartaoDeResumo
                aoMudarDesconto={(desconto) => alterar({ desconto })}
                desconto={rascunho.desconto}
                subtotal={subtotalDe(rascunho.itens)}
              />
              <Card>
                <Card.Header headingLevel={2} title="Observações" />
                <Card.Body>
                  <Textarea
                    label="Para a separação e a entrega"
                    onValueChange={(observacoes) => alterar({ observacoes })}
                    placeholder="Ex.: entregar pela manhã"
                    value={rascunho.observacoes}
                  />
                </Card.Body>
              </Card>
            </Stack>
          </Columns.Aside>
        </Columns>
      </Coluna>
    </Pagina>
  );
}
