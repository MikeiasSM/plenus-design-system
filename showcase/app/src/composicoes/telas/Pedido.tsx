import { Button, Columns, Stack } from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { Coluna, Pagina } from '../Pagina';
import {
  CabecalhoDoPedido,
  CartaoDeAndamento,
  CartaoDeDefinicoes,
  CartaoDeItens,
  DADOS_DA_ENTREGA,
  DADOS_DO_CLIENTE,
  pedido,
} from './PedidoPecas';

export function Pedido() {
  return (
    <Pagina caminho={['Vendas', 'Pedidos', `Pedido #${pedido.numero}`]}>
      <CabecalhoDoPedido />
      <Coluna largura={1120}>
        <Columns>
          <Columns.Main>
            <Stack>
              <CartaoDeItens />
              <CartaoDeAndamento />
            </Stack>
          </Columns.Main>
          <Columns.Aside>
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
          </Columns.Aside>
        </Columns>
      </Coluna>
    </Pagina>
  );
}
