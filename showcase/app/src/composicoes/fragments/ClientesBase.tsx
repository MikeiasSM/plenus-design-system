import { Button, PageHeader, Stack } from '@plenustech/design-system';
import { IconDownload } from '@plenustech/design-system/icons';
import type { Fragmento } from '../telas';
import {
  BotaoDeFiltros,
  FiltrosAplicados,
  GraficosDeDistribuicao,
  GrupoDeIndicadores,
  PainelDeFiltrosDaBase,
  useFiltrosDaBase,
} from '../telas/ClientesBasePecas';

function PreviaDosFiltros() {
  const filtros = useFiltrosDaBase();

  return (
    <div className="fragmento-painel">
      <div className="fragmento-painel-pagina">
        <Stack>
          <PageHeader>
            <PageHeader.Title>Base de clientes</PageHeader.Title>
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
          <FiltrosAplicados filtros={filtros} />
        </Stack>
      </div>
      <PainelDeFiltrosDaBase filtros={filtros} />
    </div>
  );
}

export const fragmentsDeClientesBase: readonly Fragmento[] = [
  {
    id: 'filtros-do-painel',
    nome: 'Botão, etiquetas e painel de filtros',
    descricao:
      'O botão Filtros com a contagem, as etiquetas só do que saiu do padrão e o painel lateral. Remover uma etiqueta ou Concluir devolve o foco ao botão.',
    componentes: ['Button', 'Badge', 'Tag', 'SidePanel', 'Select', 'PageHeader', 'VisuallyHidden'],
    pattern: 'painel-de-filtros',
    Previa: PreviaDosFiltros,
    largura: true,
    codigo: `const [aberto, setAberto] = useState(false);
const [empresa, setEmpresa] = useState(empresas[0]);
const [periodo, setPeriodo] = useState(periodos[1]);
const gatilho = useRef<HTMLButtonElement>(null);
const empresaAlterada = empresa !== empresas[0];
const periodoAlterado = periodo !== periodos[1];
const ativos = Number(empresaAlterada) + Number(periodoAlterado);

<Button aria-expanded={aberto} onClick={() => setAberto(!aberto)} ref={gatilho} variant="secondary">
  <IconFilter />
  Filtros
  {ativos > 0 && (
    <>
      <Badge tone="info">{ativos}</Badge>
      <VisuallyHidden>{' aplicados'}</VisuallyHidden>
    </>
  )}
</Button>

{ativos > 0 && (
  <Stack align="center" direction="horizontal" gap={2} wrap>
    {empresaAlterada && (
      <Tag onRemove={() => { setEmpresa(empresas[0]); gatilho.current?.focus(); }}>Empresa: {empresa}</Tag>
    )}
    {periodoAlterado && (
      <Tag onRemove={() => { setPeriodo(periodos[1]); gatilho.current?.focus(); }}>Período: {periodo}</Tag>
    )}
  </Stack>
)}

<SidePanel
  footer={
    <>
      <Button onClick={() => { setEmpresa(empresas[0]); setPeriodo(periodos[1]); }} variant="secondary">
        Limpar
      </Button>
      <Button onClick={() => { setAberto(false); gatilho.current?.focus(); }}>Concluir</Button>
    </>
  }
  onOpenChange={setAberto}
  open={aberto}
  title="Filtros"
>
  <Stack>
    <Select
      label="Empresa"
      onValueChange={setEmpresa}
      options={empresas.map((nome) => ({ label: nome, value: nome }))}
      required
      value={empresa}
    />
    <Select
      label="Período"
      onValueChange={setPeriodo}
      options={periodos.map((nome) => ({ label: nome, value: nome }))}
      required
      value={periodo}
    />
  </Stack>
</SidePanel>`,
  },
  {
    id: 'grupo-de-indicadores',
    nome: 'Grupo de indicadores',
    descricao:
      'Quatro cartões de indicador lado a lado que quebram em linhas conforme a largura, cada um com o valor e uma frase que o explica.',
    componentes: ['Grid', 'CardMetric', 'Card'],
    Previa: GrupoDeIndicadores,
    largura: true,
    codigo: `<Grid columns={4} minColumnWidth={180}>
  <CardMetric>
    <Card.Header description="Cadastros de cliente ativos hoje." headingLevel={2} title="Clientes ativos" />
    <CardMetric.Body>
      <CardMetric.Value formatValue={formatNumber} value={1984} />
    </CardMetric.Body>
  </CardMetric>
  <CardMetric>
    <Card.Header
      description="Cadastros criados no período, inclusive os importados em lote."
      headingLevel={2}
      title="Novos clientes"
    />
    <CardMetric.Body>
      <CardMetric.Value formatValue={formatNumber} value={18} />
    </CardMetric.Body>
  </CardMetric>
  <CardMetric>
    <Card.Header
      description={\`Sem documento, endereço completo ou telefone: \${formatPercent(238 / 1984, { decimals: 1 })} dos ativos.\`}
      headingLevel={2}
      title="Cadastros incompletos"
    />
    <CardMetric.Body>
      <CardMetric.Value formatValue={formatNumber} value={238} />
    </CardMetric.Body>
  </CardMetric>
  <CardMetric>
    <Card.Header
      description={\`Clientes ativos sem rota definida: \${formatPercent(1210 / 1984, { decimals: 1 })} do total.\`}
      headingLevel={2}
      title="Sem rota"
    />
    <CardMetric.Body>
      <CardMetric.Value formatValue={formatNumber} value={1210} />
    </CardMetric.Body>
  </CardMetric>
</Grid>`,
  },
  {
    id: 'graficos-de-distribuicao',
    nome: 'Gráficos de distribuição',
    descricao:
      'Barras horizontais e rosca em cartões, dois por linha. Cada gráfico tem título para o leitor de tela e a coluna mínima acompanha a dos indicadores.',
    componentes: ['Grid', 'Card', 'ChartBar', 'ChartDonut'],
    Previa: GraficosDeDistribuicao,
    largura: true,
    codigo: `<Grid columns={2} minColumnWidth="calc(2 * 180px + var(--pl-space-4))">
  <Card>
    <Card.Header description="Clientes ativos por estado." headingLevel={2} title="Clientes por estado" />
    <Card.Body>
      <ChartBar
        categories={porEstado.map(([nome]) => nome)}
        formatValue={formatNumber}
        height={260}
        hideTitle
        legend="none"
        orientation="horizontal"
        series={[{ label: 'Clientes', values: porEstado.map(([, quantidade]) => quantidade) }]}
        title="Clientes por estado"
      />
    </Card.Body>
  </Card>
  <Card>
    <Card.Header
      description="Produtor rural tem precedência sobre o tipo."
      headingLevel={2}
      title="Clientes por tipo de pessoa"
    />
    <Card.Body>
      <ChartDonut
        centerLabel="Total"
        formatValue={formatNumber}
        height={220}
        hideTitle
        slices={porTipo}
        title="Clientes por tipo de pessoa"
      />
    </Card.Body>
  </Card>
</Grid>`,
  },
];
