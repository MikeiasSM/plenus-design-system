import {
  Alert,
  Button,
  Card,
  EmptyState,
  FileUpload,
  Grid,
  Select,
  Stack,
  Steps,
  Table,
  Text,
  formatCurrency,
  formatDate,
  type FileUploadItem,
} from '@plenustech/design-system';
import { IconCheck2Circle } from '@plenustech/design-system/icons';
import { LANCAMENTOS, PARES_DO_LANCAMENTO } from '../dados';
import { SeloDaSituacao } from '../Pagina';

export const ETAPAS = [
  {
    key: 'conta',
    label: 'Conta e período',
    titulo: 'Escolha a conta',
    explicacao: 'Qual conta e qual período vão ser conferidos.',
  },
  {
    key: 'extrato',
    label: 'Extrato',
    titulo: 'Envie o extrato',
    explicacao: 'O arquivo OFX traz os lançamentos do banco.',
  },
  {
    key: 'conferencia',
    label: 'Conferência',
    titulo: 'Confira os lançamentos',
    explicacao: 'Cada lançamento do banco é ligado a um pedido ou a uma conta.',
  },
  {
    key: 'revisao',
    label: 'Revisão',
    titulo: 'Revise e conclua',
    explicacao: 'Veja o resultado antes de fechar o período.',
  },
];

export const CONTAS = ['Banco Horizonte · ag. 1020, c/c 40213-7', 'Coop. Vale Verde · ag. 0745, c/c 88120-3'].map(
  (conta) => ({ label: conta, value: conta }),
);
export const PERIODOS = ['Outubro de 2026', 'Setembro de 2026'].map((periodo) => ({ label: periodo, value: periodo }));

export const contarConciliados = (aceitos: readonly string[]) =>
  LANCAMENTOS.filter((lancamento) => lancamento.par === 'ok' || aceitos.includes(lancamento.id)).length;

interface IndicadorProps {
  aoMudar: (chave: string) => void;
  etapa: string;
}

/** O cabeçalho do assistente: as etapas e o título da atual. Só se volta a etapas já feitas. */
export function IndicadorDeEtapas({ aoMudar, etapa }: IndicadorProps) {
  const indice = ETAPAS.findIndex((candidata) => candidata.key === etapa);
  const atual = ETAPAS[indice];

  return (
    <>
      <Card.Body>
        <Steps
          current={etapa}
          items={ETAPAS}
          label="Etapas da conciliação"
          onCurrentChange={(chave) => ETAPAS.findIndex((e) => e.key === chave) < indice && aoMudar(chave)}
        />
      </Card.Body>
      <Card.Header description={atual.explicacao} headingLevel={2} title={atual.titulo} />
    </>
  );
}

interface PassoContaProps {
  aoMudarConta: (conta: string) => void;
  aoMudarPeriodo: (periodo: string) => void;
  conta: string;
  periodo: string;
}

export function PassoConta({ aoMudarConta, aoMudarPeriodo, conta, periodo }: PassoContaProps) {
  return (
    <Grid columns={2} minColumnWidth={252}>
      <Select label="Conta bancária" onValueChange={aoMudarConta} options={CONTAS} value={conta} />
      <Select label="Período" onValueChange={aoMudarPeriodo} options={PERIODOS} value={periodo} />
    </Grid>
  );
}

interface PassoExtratoProps {
  aoMudar: (itens: FileUploadItem[]) => void;
  extrato: FileUploadItem[];
}

export function PassoExtrato({ aoMudar, extrato }: PassoExtratoProps) {
  return (
    <FileUpload
      accept=".ofx"
      hint="Arquivo OFX do internet banking."
      items={extrato}
      label="Extrato do banco"
      onFilesSelected={(arquivos) =>
        aoMudar(
          arquivos.map((arquivo, posicao) => ({
            id: String(posicao),
            name: arquivo.name,
            size: arquivo.size,
            status: 'done',
          })),
        )
      }
      onRemove={() => aoMudar([])}
    />
  );
}

interface ConferenciaProps {
  aceitos: readonly string[];
  aoAceitar: (id: string) => void;
}

export function PassoConferencia({ aceitos, aoAceitar }: ConferenciaProps) {
  return (
    <Table label="Lançamentos do extrato" size="sm">
      <Table.Header>
        <Table.Column id="data" width="90px">
          Data
        </Table.Column>
        <Table.Column id="descricao">Lançamento</Table.Column>
        <Table.Column id="valor" numeric>
          Valor
        </Table.Column>
        <Table.Column id="par" width="240px">
          Par
        </Table.Column>
      </Table.Header>
      <Table.Body items={LANCAMENTOS}>
        {(lancamento) => {
          const aceito = aceitos.includes(lancamento.id);
          const par = PARES_DO_LANCAMENTO[aceito ? 'ok' : lancamento.par];

          return (
            <Table.Row id={lancamento.id}>
              <Table.Cell>{formatDate(lancamento.data)}</Table.Cell>
              <Table.Cell>{lancamento.descricao}</Table.Cell>
              <Table.Cell>{formatCurrency(lancamento.valor)}</Table.Cell>
              <Table.Cell>
                {lancamento.par === 'sugerido' && !aceito ? (
                  <Button onClick={() => aoAceitar(lancamento.id)} size="sm" variant="secondary">
                    Aceitar {lancamento.referencia}
                  </Button>
                ) : (
                  <SeloDaSituacao situacao={par} />
                )}
              </Table.Cell>
            </Table.Row>
          );
        }}
      </Table.Body>
    </Table>
  );
}

interface RevisaoProps {
  aceitos: readonly string[];
  conta: string;
  periodo: string;
}

export function PassoRevisao({ aceitos, conta, periodo }: RevisaoProps) {
  const semPar = LANCAMENTOS.filter((lancamento) => lancamento.par === 'sem').length;

  return (
    <Stack>
      <Text as="p">
        {contarConciliados(aceitos)} de {LANCAMENTOS.length} lançamentos conciliados em {periodo.toLowerCase()}, conta{' '}
        {conta}.
      </Text>
      {semPar > 0 && (
        <Alert title={`${semPar} lançamentos sem par`} tone="info">
          Ficam na fila de ajuste e não travam a conclusão.
        </Alert>
      )}
    </Stack>
  );
}

interface RodapeProps {
  aoAvancar: () => void;
  aoVoltar: () => void;
  avancarDesabilitado?: boolean;
  etapa: string;
}

/** A navegação do assistente: Voltar desde a segunda etapa, e o último passo troca Próximo por Concluir. */
export function RodapeDeNavegacao({ aoAvancar, aoVoltar, avancarDesabilitado, etapa }: RodapeProps) {
  const indice = ETAPAS.findIndex((candidata) => candidata.key === etapa);
  const ultima = indice === ETAPAS.length - 1;

  return (
    <Card.Footer start={<Button variant="ghost">Salvar e sair</Button>}>
      <Button disabled={indice === 0} onClick={aoVoltar} variant="secondary">
        Voltar
      </Button>
      <Button disabled={avancarDesabilitado} onClick={aoAvancar}>
        {ultima ? 'Concluir conciliação' : 'Próximo'}
      </Button>
    </Card.Footer>
  );
}

interface ConclusaoProps {
  hrefDoInicio: string;
  aceitos: readonly string[];
  aoRecomecar: () => void;
  periodo: string;
}

export function ConclusaoDaConciliacao({ aceitos, aoRecomecar, hrefDoInicio, periodo }: ConclusaoProps) {
  return (
    <EmptyState
      actions={
        <>
          <Button onClick={aoRecomecar} variant="secondary">
            Nova conciliação
          </Button>
          <Button href={hrefDoInicio}>Voltar à tela inicial</Button>
        </>
      }
      description={`${contarConciliados(aceitos)} lançamentos conciliados. O que ficou sem par está na fila de ajuste.`}
      icon={<IconCheck2Circle />}
      title={`Conciliação de ${periodo.toLowerCase()} concluída`}
    />
  );
}
