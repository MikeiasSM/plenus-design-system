import { useState } from 'react';
import { Card, PageHeader } from '@plenustech/design-system';
import type { FileUploadItem } from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { Coluna, Pagina } from '../Pagina';
import {
  CONTAS,
  ConclusaoDaConciliacao,
  ETAPAS,
  IndicadorDeEtapas,
  PERIODOS,
  PassoConferencia,
  PassoConta,
  PassoExtrato,
  PassoRevisao,
  RodapeDeNavegacao,
} from './ConciliacaoPecas';

export function Conciliacao() {
  const [etapa, setEtapa] = useState('conta');
  const [conta, setConta] = useState(CONTAS[0].value);
  const [periodo, setPeriodo] = useState(PERIODOS[0].value);
  const [extrato, setExtrato] = useState<FileUploadItem[]>([]);
  const [aceitos, setAceitos] = useState<readonly string[]>([]);
  const [concluida, setConcluida] = useState(false);

  const indice = ETAPAS.findIndex((candidata) => candidata.key === etapa);
  const ultima = indice === ETAPAS.length - 1;

  const cabecalho = (
    <PageHeader maxWidth="760px">
      <PageHeader.Title>Conciliação bancária</PageHeader.Title>
      <PageHeader.Description>Confira o extrato do banco com os pedidos e as contas do sistema.</PageHeader.Description>
    </PageHeader>
  );

  if (concluida) {
    return (
      <Pagina caminho={['Financeiro', 'Conciliação']}>
        {cabecalho}
        <Coluna largura={760}>
          <Card>
            <Card.Body>
              <ConclusaoDaConciliacao
                aceitos={aceitos}
                aoRecomecar={() => {
                  setConcluida(false);
                  setEtapa('conta');
                  setExtrato([]);
                  setAceitos([]);
                }}
                hrefDoInicio={`${CAMINHO_DAS_COMPOSICOES}/inicio`}
                periodo={periodo}
              />
            </Card.Body>
          </Card>
        </Coluna>
      </Pagina>
    );
  }

  return (
    <Pagina caminho={['Financeiro', 'Conciliação']}>
      {cabecalho}
      <Coluna largura={760}>
        <Card>
          <IndicadorDeEtapas aoMudar={setEtapa} etapa={etapa} />
          <Card.Body flush={etapa === 'conferencia'}>
            {etapa === 'conta' && (
              <PassoConta aoMudarConta={setConta} aoMudarPeriodo={setPeriodo} conta={conta} periodo={periodo} />
            )}
            {etapa === 'extrato' && <PassoExtrato aoMudar={setExtrato} extrato={extrato} />}
            {etapa === 'conferencia' && (
              <PassoConferencia aceitos={aceitos} aoAceitar={(id) => setAceitos([...aceitos, id])} />
            )}
            {etapa === 'revisao' && <PassoRevisao aceitos={aceitos} conta={conta} periodo={periodo} />}
          </Card.Body>
          <RodapeDeNavegacao
            aoAvancar={() => (ultima ? setConcluida(true) : setEtapa(ETAPAS[indice + 1].key))}
            aoVoltar={() => setEtapa(ETAPAS[indice - 1].key)}
            avancarDesabilitado={etapa === 'extrato' && extrato.length === 0}
            etapa={etapa}
          />
        </Card>
      </Coluna>
    </Pagina>
  );
}
