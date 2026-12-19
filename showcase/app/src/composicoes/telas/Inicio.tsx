import { Columns, PageHeader, Stack } from '@plenustech/design-system';
import { Coluna, Pagina } from '../Pagina';
import {
  AtividadeRecente,
  CartaoDePedidosPorDia,
  CartaoDePendencias,
  IndicadoresDoNegocio,
  urgentes,
} from './InicioPecas';

export function Inicio() {
  return (
    <Pagina caminho={['Início', 'Tela inicial']}>
      <PageHeader maxWidth="1120px">
        <PageHeader.Title>Bom dia, Suporte</PageHeader.Title>
        <PageHeader.Description>
          {urgentes} pendências são urgentes hoje. As demais podem esperar o fim do dia.
        </PageHeader.Description>
      </PageHeader>
      <Coluna largura={1120}>
        <Columns>
          <Columns.Main>
            <Stack>
              <CartaoDePendencias />
              <CartaoDePedidosPorDia />
            </Stack>
          </Columns.Main>
          <Columns.Aside>
            <Stack>
              <IndicadoresDoNegocio />
              <AtividadeRecente />
            </Stack>
          </Columns.Aside>
        </Columns>
      </Coluna>
    </Pagina>
  );
}
