import { useState } from 'react';
import { Button, Card } from '@plenustech/design-system';
import { ComoFunciona, PRIMEIRA_CONTA, TabelaDeContas, VazioDasContas, type Conta } from '../telas/ContasPecas';
import type { Fragmento } from '../telas';

function PreviaDoVazio() {
  const [registrada, setRegistrada] = useState(false);

  return (
    <Card>
      <Card.Body>
        {registrada ? (
          <Button onClick={() => setRegistrada(false)} variant="secondary">
            Conta registrada. Voltar
          </Button>
        ) : (
          <VazioDasContas aoRegistrar={() => setRegistrada(true)} />
        )}
      </Card.Body>
    </Card>
  );
}

function PreviaDoComoFunciona() {
  return (
    <Card>
      <Card.Body>
        <ComoFunciona />
      </Card.Body>
    </Card>
  );
}

function PreviaDaTroca() {
  const [contas, setContas] = useState<Conta[]>([]);

  return (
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
        <>
          <Card.Header
            title="Contas"
            trailing={
              <Button onClick={() => setContas([])} size="sm" variant="ghost">
                Esvaziar a lista
              </Button>
            }
          />
          <Card.Body flush>
            <TabelaDeContas contas={contas} />
          </Card.Body>
        </>
      )}
    </Card>
  );
}

export const fragmentsDeContas: readonly Fragmento[] = [
  {
    id: 'estado-vazio-com-acao',
    nome: 'Estado vazio com ação principal',
    descricao:
      'Explica o que a tela faz quando ainda não há nada e oferece o primeiro passo: a ação principal registra o item e a secundária leva a outro caminho.',
    componentes: ['EmptyState', 'Button', 'Card'],
    pattern: 'vazio-da-primeira-vez',
    Previa: PreviaDoVazio,
    largura: true,
    codigo: `<Card>
  <Card.Body>
    <EmptyState
      actions={
        <>
          <Button variant="secondary">
            <IconUpload />
            Importar de uma planilha
          </Button>
          <Button onClick={registrarPrimeira}>Registrar a primeira conta</Button>
        </>
      }
      description="Com uma conta registrada, o sistema confere o extrato com os pedidos e mostra o saldo no fluxo de caixa."
      icon={<IconBank />}
      title="Nenhuma conta bancária registrada"
    />
  </Card.Body>
</Card>`,
  },
  {
    id: 'como-funciona',
    nome: 'Passos de “como funciona”',
    descricao:
      'Três passos numerados abaixo do vazio, em grade que vira lista numa largura estreita, para a pessoa ver o caminho inteiro antes de começar.',
    componentes: ['NumberedList', 'Card'],
    pattern: 'vazio-da-primeira-vez',
    Previa: PreviaDoComoFunciona,
    largura: true,
    codigo: `<Card.Body>
  <NumberedList aria-label="Como funciona" layout="grid">
    <NumberedList.Item description="Banco, agência e número." title="Registre a conta" />
    <NumberedList.Item description="Arquivo OFX do internet banking." title="Envie o extrato" />
    <NumberedList.Item description="O sistema sugere os pares." title="Concilie" />
  </NumberedList>
</Card.Body>`,
  },
  {
    id: 'vazio-que-vira-tabela',
    nome: 'Vazio que vira tabela',
    descricao:
      'O mesmo cartão alterna entre o vazio e a tabela conforme a lista tenha itens. Ao registrar o primeiro, o vazio e os passos saem e a tabela entra.',
    componentes: ['Card', 'EmptyState', 'NumberedList', 'Table', 'Badge'],
    pattern: 'vazio-da-primeira-vez',
    Previa: PreviaDaTroca,
    largura: true,
    codigo: `const [contas, setContas] = useState<Conta[]>([]);

<Card>
  {contas.length === 0 ? (
    <>
      <Card.Body>
        <EmptyState
          actions={<Button onClick={() => setContas([primeiraConta])}>Registrar a primeira conta</Button>}
          description="Com uma conta registrada, o sistema confere o extrato com os pedidos."
          icon={<IconBank />}
          title="Nenhuma conta bancária registrada"
        />
      </Card.Body>
      <Card.Body>
        <NumberedList aria-label="Como funciona" layout="grid">…</NumberedList>
      </Card.Body>
    </>
  ) : (
    <Card.Body flush>
      <Table label="Contas bancárias">
        <Table.Header>
          <Table.Column id="apelido">Conta</Table.Column>
          <Table.Column id="banco">Banco</Table.Column>
          <Table.Column hideBelow="sm" id="numero">Agência / conta</Table.Column>
          <Table.Column id="situacao">Situação</Table.Column>
        </Table.Header>
        <Table.Body items={contas}>
          {(conta) => (
            <Table.Row id={conta.id}>
              <Table.Cell>{conta.apelido}</Table.Cell>
              <Table.Cell>{conta.banco}</Table.Cell>
              <Table.Cell>{conta.agencia} / {conta.conta}</Table.Cell>
              <Table.Cell><Badge tone="success">Ativa</Badge></Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
      </Table>
    </Card.Body>
  )}
</Card>`,
  },
];
