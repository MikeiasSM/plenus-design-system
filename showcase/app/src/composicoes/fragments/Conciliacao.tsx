import { useState } from 'react';
import { Card, Text, type FileUploadItem } from '@plenustech/design-system';
import {
  ConclusaoDaConciliacao,
  ETAPAS,
  IndicadorDeEtapas,
  PassoConferencia,
  PassoExtrato,
  RodapeDeNavegacao,
} from '../telas/ConciliacaoPecas';
import type { Fragmento } from '../telas';

function PreviaDoAssistente() {
  const [etapa, setEtapa] = useState('conta');
  const indice = ETAPAS.findIndex((candidata) => candidata.key === etapa);

  return (
    <Card>
      <IndicadorDeEtapas aoMudar={setEtapa} etapa={etapa} />
      <Card.Body>
        <Text tone="secondary">O conteúdo da etapa “{ETAPAS[indice].label}” entra aqui.</Text>
      </Card.Body>
      <RodapeDeNavegacao
        aoAvancar={() => setEtapa(ETAPAS[(indice + 1) % ETAPAS.length].key)}
        aoVoltar={() => setEtapa(ETAPAS[indice - 1].key)}
        etapa={etapa}
      />
    </Card>
  );
}

function PreviaDoExtrato() {
  const [extrato, setExtrato] = useState<FileUploadItem[]>([]);

  return (
    <Card>
      <Card.Body>
        <PassoExtrato aoMudar={setExtrato} extrato={extrato} />
      </Card.Body>
    </Card>
  );
}

function PreviaDaConferencia() {
  const [aceitos, setAceitos] = useState<readonly string[]>([]);

  return (
    <Card>
      <Card.Body flush>
        <PassoConferencia aceitos={aceitos} aoAceitar={(id) => setAceitos([...aceitos, id])} />
      </Card.Body>
    </Card>
  );
}

function PreviaDaConclusao() {
  const [reiniciada, setReiniciada] = useState(0);

  return (
    <Card key={reiniciada}>
      <Card.Body>
        <ConclusaoDaConciliacao
          aceitos={[]}
          aoRecomecar={() => setReiniciada(reiniciada + 1)}
          hrefDoInicio="#/composicoes/inicio"
          periodo="Outubro de 2026"
        />
      </Card.Body>
    </Card>
  );
}

export const fragmentsDeConciliacao: readonly Fragmento[] = [
  {
    id: 'etapas-com-navegacao',
    nome: 'Etapas e rodapé de navegação',
    descricao:
      'O indicador de etapas no topo do cartão e a navegação no rodapé: Voltar desde a segunda etapa, Próximo até a última, que troca por Concluir. Só se volta a etapas já feitas.',
    componentes: ['Card', 'Steps', 'Button'],
    pattern: 'assistente',
    Previa: PreviaDoAssistente,
    largura: true,
    codigo: `const [etapa, setEtapa] = useState('conta');
const indice = ETAPAS.findIndex((candidata) => candidata.key === etapa);
const ultima = indice === ETAPAS.length - 1;

<Card>
  <Card.Body>
    <Steps
      current={etapa}
      items={ETAPAS}
      label="Etapas da conciliação"
      onCurrentChange={(chave) => ETAPAS.findIndex((e) => e.key === chave) < indice && setEtapa(chave)}
    />
  </Card.Body>
  <Card.Header description={ETAPAS[indice].explicacao} headingLevel={2} title={ETAPAS[indice].titulo} />
  <Card.Body>{/* o conteúdo da etapa */}</Card.Body>
  <Card.Footer start={<Button variant="ghost">Salvar e sair</Button>}>
    <Button disabled={indice === 0} onClick={() => setEtapa(ETAPAS[indice - 1].key)} variant="secondary">
      Voltar
    </Button>
    <Button onClick={() => (ultima ? concluir() : setEtapa(ETAPAS[indice + 1].key))}>
      {ultima ? 'Concluir conciliação' : 'Próximo'}
    </Button>
  </Card.Footer>
</Card>`,
  },
  {
    id: 'envio-do-extrato',
    nome: 'Envio do extrato',
    descricao:
      'A etapa de envio de arquivo: aceita só OFX, mostra o arquivo escolhido com opção de remover. Quem usa deixa Próximo desabilitado até haver um arquivo.',
    componentes: ['FileUpload'],
    Previa: PreviaDoExtrato,
    largura: true,
    codigo: `const [extrato, setExtrato] = useState<FileUploadItem[]>([]);

<FileUpload
  accept=".ofx"
  hint="Arquivo OFX do internet banking."
  items={extrato}
  label="Extrato do banco"
  onFilesSelected={(arquivos) =>
    setExtrato(
      arquivos.map((arquivo, posicao) => ({
        id: String(posicao),
        name: arquivo.name,
        size: arquivo.size,
        status: 'done',
      })),
    )
  }
  onRemove={() => setExtrato([])}
/>

<Button disabled={extrato.length === 0} onClick={proxima}>Próximo</Button>`,
  },
  {
    id: 'conferencia-de-lancamentos',
    nome: 'Conferência com par sugerido',
    descricao:
      'Cada lançamento do banco mostra a situação do par. Quando há uma sugestão, a ação Aceitar liga o par na própria linha e o selo passa a Conciliado.',
    componentes: ['Table', 'Button', 'Badge'],
    Previa: PreviaDaConferencia,
    largura: true,
    codigo: `const [aceitos, setAceitos] = useState<readonly string[]>([]);

<Card.Body flush>
  <Table label="Lançamentos do extrato" size="sm">
    <Table.Header>
      <Table.Column id="data" width="90px">Data</Table.Column>
      <Table.Column id="descricao">Lançamento</Table.Column>
      <Table.Column id="valor" numeric>Valor</Table.Column>
      <Table.Column id="par" width="240px">Par</Table.Column>
    </Table.Header>
    <Table.Body items={lancamentos}>
      {(lancamento) => {
        const aceito = aceitos.includes(lancamento.id);
        const par = PARES[aceito ? 'ok' : lancamento.par];

        return (
          <Table.Row id={lancamento.id}>
            <Table.Cell>{formatDate(lancamento.data)}</Table.Cell>
            <Table.Cell>{lancamento.descricao}</Table.Cell>
            <Table.Cell>{formatCurrency(lancamento.valor)}</Table.Cell>
            <Table.Cell>
              {lancamento.par === 'sugerido' && !aceito ? (
                <Button onClick={() => setAceitos([...aceitos, lancamento.id])} size="sm" variant="secondary">
                  Aceitar {lancamento.referencia}
                </Button>
              ) : (
                <Badge tone={par.tom}>{par.rotulo}</Badge>
              )}
            </Table.Cell>
          </Table.Row>
        );
      }}
    </Table.Body>
  </Table>
</Card.Body>`,
  },
  {
    id: 'conclusao-do-assistente',
    nome: 'Conclusão do assistente',
    descricao:
      'A tela final no lugar das etapas: confirma o que foi feito e oferece recomeçar ou voltar ao início, sem deixar a pessoa num beco sem saída.',
    componentes: ['EmptyState', 'Button', 'Card'],
    pattern: 'assistente',
    Previa: PreviaDaConclusao,
    largura: true,
    codigo: `<Card>
  <Card.Body>
    <EmptyState
      actions={
        <>
          <Button onClick={recomecar} variant="secondary">
            Nova conciliação
          </Button>
          <Button href="/">Voltar à tela inicial</Button>
        </>
      }
      description={\`\${conciliados} lançamentos conciliados. O que ficou sem par está na fila de ajuste.\`}
      icon={<IconCheck2Circle />}
      title="Conciliação de outubro de 2026 concluída"
    />
  </Card.Body>
</Card>`,
  },
];
