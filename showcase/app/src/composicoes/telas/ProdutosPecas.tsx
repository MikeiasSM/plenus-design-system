import {
  Badge,
  Button,
  Dialog,
  Grid,
  InputCurrency,
  InputNumber,
  InputText,
  Select,
  Stack,
  Table,
  formatCurrency,
  formatNumber,
} from '@plenustech/design-system';
import { ESTOQUE_ABAIXO_DO_MINIMO } from '../dados';
import { SeloDaSituacao } from '../Pagina';

export interface Produto {
  descricao: string;
  estoque: number;
  id: string;
  minimo: number;
  preco: number;
  unidade: string;
}

export type NovoProduto = Omit<Produto, 'id'>;

export const NOVO: NovoProduto = { descricao: '', unidade: 'Un', preco: 0, estoque: 0, minimo: 0 };

const UNIDADES = ['Un', 'Jogo', 'Kit', 'Balde'].map((unidade) => ({ label: unidade, value: unidade }));

interface CamposProps {
  aoMudar: (produto: NovoProduto) => void;
  novo: NovoProduto;
}

export function CamposEssenciais({ aoMudar, focarDescricao, novo }: CamposProps & { focarDescricao?: boolean }) {
  return (
    <Stack>
      <InputText
        autoFocus={focarDescricao}
        label="Descrição"
        onValueChange={(descricao) => aoMudar({ ...novo, descricao })}
        required
        value={novo.descricao}
      />
      <Grid columns={3} minColumnWidth={150}>
        <Select
          label="Unidade"
          onValueChange={(unidade) => aoMudar({ ...novo, unidade })}
          options={UNIDADES}
          value={novo.unidade}
        />
        <InputCurrency
          label="Preço"
          onValueChange={(preco) => aoMudar({ ...novo, preco: preco ?? 0 })}
          value={novo.preco}
        />
        <InputNumber
          label="Estoque inicial"
          onValueChange={(estoque) => aoMudar({ ...novo, estoque: estoque ?? 0 })}
          value={novo.estoque}
        />
      </Grid>
    </Stack>
  );
}

interface DialogoProps extends CamposProps {
  aberto: boolean;
  aoAbrirOuFechar: (aberto: boolean) => void;
  aoCriar: () => void;
}

export function DialogoNovoProduto({ aberto, aoAbrirOuFechar, aoCriar, aoMudar, novo }: DialogoProps) {
  return (
    <Dialog
      description="Os campos essenciais. O código é gerado sozinho."
      footer={
        <>
          <Button onClick={() => aoAbrirOuFechar(false)} variant="secondary">
            Cancelar
          </Button>
          <Button disabled={!novo.descricao.trim()} onClick={aoCriar}>
            Criar produto
          </Button>
        </>
      }
      onOpenChange={aoAbrirOuFechar}
      open={aberto}
      title="Novo produto"
    >
      <CamposEssenciais aoMudar={aoMudar} focarDescricao novo={novo} />
    </Dialog>
  );
}

export function TabelaDeProdutos({ produtos, recemCriado }: { produtos: readonly Produto[]; recemCriado?: string }) {
  return (
    <Table label="Produtos">
      <Table.Header>
        <Table.Column id="id">Código</Table.Column>
        <Table.Column id="descricao">Descrição</Table.Column>
        <Table.Column hideBelow="md" id="unidade">
          Unidade
        </Table.Column>
        <Table.Column id="preco" numeric>
          Preço
        </Table.Column>
        <Table.Column id="estoque" numeric>
          Estoque
        </Table.Column>
        <Table.Column id="situacao">Situação</Table.Column>
      </Table.Header>
      <Table.Body items={produtos}>
        {(produto) => (
          <Table.Row id={produto.id}>
            <Table.Cell>{produto.id}</Table.Cell>
            <Table.Cell>
              {produto.descricao} {produto.id === recemCriado && <Badge tone="info">Novo</Badge>}
            </Table.Cell>
            <Table.Cell>{produto.unidade}</Table.Cell>
            <Table.Cell>{formatCurrency(produto.preco)}</Table.Cell>
            <Table.Cell>{formatNumber(produto.estoque)}</Table.Cell>
            <Table.Cell>
              {produto.estoque < produto.minimo && <SeloDaSituacao situacao={ESTOQUE_ABAIXO_DO_MINIMO} />}
            </Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table>
  );
}
