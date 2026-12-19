import { Button, EmptyState, IconUpload, NumberedList, Table } from '@plenustech/design-system';
import { IconBank } from '@plenustech/design-system/icons';
import { CONTA_ATIVA } from '../dados';
import { SeloDaSituacao } from '../Pagina';

export const PRIMEIRA_CONTA = {
  id: 'horizonte',
  apelido: 'Conta principal',
  banco: 'Banco Horizonte',
  agencia: '1020',
  conta: '40213-7',
};

export type Conta = typeof PRIMEIRA_CONTA;

export function VazioDasContas({ aoRegistrar }: { aoRegistrar: () => void }) {
  return (
    <EmptyState
      actions={
        <>
          <Button variant="secondary">
            <IconUpload />
            Importar de uma planilha
          </Button>
          <Button onClick={aoRegistrar}>Registrar a primeira conta</Button>
        </>
      }
      description="Com uma conta registrada, o sistema confere o extrato com os pedidos e mostra o saldo no fluxo de caixa."
      icon={<IconBank />}
      title="Nenhuma conta bancária registrada"
    />
  );
}

export function ComoFunciona() {
  return (
    <NumberedList aria-label="Como funciona" layout="grid">
      <NumberedList.Item description="Banco, agência e número." title="Registre a conta" />
      <NumberedList.Item description="Arquivo OFX do internet banking." title="Envie o extrato" />
      <NumberedList.Item description="O sistema sugere os pares." title="Concilie" />
    </NumberedList>
  );
}

export function TabelaDeContas({ contas }: { contas: readonly Conta[] }) {
  return (
    <Table label="Contas bancárias">
      <Table.Header>
        <Table.Column id="apelido">Conta</Table.Column>
        <Table.Column id="banco">Banco</Table.Column>
        <Table.Column hideBelow="sm" id="numero">
          Agência / conta
        </Table.Column>
        <Table.Column id="situacao">Situação</Table.Column>
      </Table.Header>
      <Table.Body items={contas}>
        {(conta) => (
          <Table.Row id={conta.id}>
            <Table.Cell>{conta.apelido}</Table.Cell>
            <Table.Cell>{conta.banco}</Table.Cell>
            <Table.Cell>
              {conta.agencia} / {conta.conta}
            </Table.Cell>
            <Table.Cell>
              <SeloDaSituacao situacao={CONTA_ATIVA} />
            </Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table>
  );
}
