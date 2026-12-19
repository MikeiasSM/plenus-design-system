import { Button, PageHeader, Stack } from '@plenustech/design-system';
import { IconDownload } from '@plenustech/design-system/icons';
import { Coluna, Pagina } from '../Pagina';
import {
  BotaoDeFiltros,
  FiltrosAplicados,
  GraficosDeDistribuicao,
  GrupoDeIndicadores,
  PainelDeFiltrosDaBase,
  useFiltrosDaBase,
} from './ClientesBasePecas';

export function ClientesBase() {
  const filtros = useFiltrosDaBase();

  return (
    <>
      <Pagina caminho={['Clientes', 'Base de clientes']}>
        <PageHeader>
          <PageHeader.Title>Base de clientes</PageHeader.Title>
          <PageHeader.Description>
            Acompanhe a base de clientes, a qualidade dos cadastros e a distribuição por território e perfil.
          </PageHeader.Description>
          <PageHeader.Actions>
            <Button variant="secondary">
              <IconDownload />
              Exportar
            </Button>
            <BotaoDeFiltros
              aberto={filtros.aberto}
              aoAlternar={() => filtros.setAberto(!filtros.aberto)}
              ativos={filtros.ativos}
              gatilho={filtros.gatilho}
            />
          </PageHeader.Actions>
        </PageHeader>
        <Coluna largura="total">
          <Stack>
            <FiltrosAplicados filtros={filtros} />
            <GrupoDeIndicadores />
            <GraficosDeDistribuicao />
          </Stack>
        </Coluna>
      </Pagina>
      <PainelDeFiltrosDaBase filtros={filtros} />
    </>
  );
}
