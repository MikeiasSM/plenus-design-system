import { useState } from 'react';
import { Button, Card, IconPlus, PageHeader, Stack } from '@plenustech/design-system';
import { Coluna, Pagina } from '../Pagina';
import { ComoFunciona, PRIMEIRA_CONTA, TabelaDeContas, VazioDasContas, type Conta } from './ContasPecas';

export function Contas() {
  const [contas, setContas] = useState<Conta[]>([]);

  return (
    <Pagina caminho={['Financeiro', 'Contas bancárias']}>
      <PageHeader maxWidth="1120px">
        <PageHeader.Title>Contas bancárias</PageHeader.Title>
        <PageHeader.Description>Contas usadas na conciliação e nos recebimentos.</PageHeader.Description>
        {contas.length > 0 && (
          <PageHeader.Actions>
            <Button>
              <IconPlus />
              Nova conta
            </Button>
          </PageHeader.Actions>
        )}
      </PageHeader>
      <Coluna largura={1120}>
        <Stack>
          <Card>
            {contas.length === 0 ? (
              <>
                <Card.Body>
                  <VazioDasContas aoRegistrar={() => setContas([PRIMEIRA_CONTA])} />
                </Card.Body>
                <Card.Body>
                  <ComoFunciona />
                </Card.Body>
              </>
            ) : (
              <Card.Body flush>
                <TabelaDeContas contas={contas} />
              </Card.Body>
            )}
          </Card>
        </Stack>
      </Coluna>
    </Pagina>
  );
}
