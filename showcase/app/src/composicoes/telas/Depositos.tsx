import { useState } from 'react';
import { PageHeader } from '@plenustech/design-system';
import { DEPOSITOS } from '../dados';
import { Coluna, Pagina } from '../Pagina';
import { CartoesDeDepositos, TabelaDeDepositos, TrocaDeForma, type Forma } from './DepositosPecas';

export function Depositos() {
  const [forma, setForma] = useState<Forma>('cartoes');

  return (
    <Pagina caminho={['Estoque', 'Depósitos']}>
      <PageHeader maxWidth="1120px">
        <PageHeader.Title>Depósitos</PageHeader.Title>
        <PageHeader.Description>
          {DEPOSITOS.length} depósitos ativos. Cada um tem responsável e saldo próprios.
        </PageHeader.Description>
        <PageHeader.Actions>
          <TrocaDeForma aoMudar={setForma} forma={forma} />
        </PageHeader.Actions>
      </PageHeader>
      <Coluna largura={1120}>{forma === 'cartoes' ? <CartoesDeDepositos /> : <TabelaDeDepositos />}</Coluna>
    </Pagina>
  );
}
