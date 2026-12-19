import { useState, type ReactNode } from 'react';
import {
  Alert,
  Avatar,
  AvatarGroup,
  AvatarItem,
  Button,
  Calendar,
  Card,
  CardMetric,
  ChartBar,
  ChartDonut,
  ChartGauge,
  ChartLine,
  Checkbox,
  ColorPicker,
  ComboBox,
  DatePicker,
  DatePickerRange,
  DescriptionList,
  FileUpload,
  InputCurrency,
  InputText,
  IconSearch,
  Kbd,
  Meter,
  Pagination,
  PinInput,
  RangeSlider,
  Rating,
  SegmentedControl,
  Select,
  Slider,
  Sparkline,
  Steps,
  Switch,
  Tabs,
  Tag,
  Text,
  TimePicker,
  Timeline,
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
  type DateRange,
  type FileUploadItem,
  type SliderRange,
} from '@plenustech/design-system';

const ACENTO = 'var(--pl-color-primary)';
const moedaCompacta = (valor: number) => formatCurrency(valor, { compact: 'symbol' });
const moedaInteira = (valor: number) => formatCurrency(valor, { decimals: 0 });
const FAIXA_EM_REAIS = { currency: 'BRL', maximumFractionDigits: 0, style: 'currency' } as const;

function Cartao({
  acoes,
  children,
  descricao,
  titulo,
}: {
  acoes?: ReactNode;
  children: ReactNode;
  descricao?: string;
  titulo: string;
}) {
  return (
    <Card>
      <Card.Header description={descricao} title={titulo} />
      <Card.Body>
        <div className="cartao-pilha">{children}</div>
      </Card.Body>
      {acoes && (
        <Card.Footer>
          <div className="cartao-acoes">{acoes}</div>
        </Card.Footer>
      )}
    </Card>
  );
}

function Orcamentos() {
  const [busca, setBusca] = useState('');
  const [periodo, setPeriodo] = useState<DateRange | null>({ end: '2026-12-18', start: '2026-12-01' });
  const [faixa, setFaixa] = useState<SliderRange>([400, 2600]);
  const [filtros, setFiltros] = useState<Record<string, boolean>>({
    Aprovado: false,
    Centro: true,
    'Em aberto': true,
    Norte: false,
  });
  const encontrados = 128 - Object.values(filtros).filter((ligado) => !ligado).length * 14;

  return (
    <Cartao
      acoes={<Button>Aplicar filtro</Button>}
      descricao={`${formatNumber(encontrados)} encontrados neste filtro.`}
      titulo="Orçamentos"
    >
      <InputText
        aria-label="Buscar orçamento"
        icon={<IconSearch />}
        onValueChange={setBusca}
        placeholder="Cliente, placa ou número"
        type="search"
        value={busca}
      />
      <DatePickerRange label="Período" onValueChange={setPeriodo} value={periodo} />
      <RangeSlider
        format={FAIXA_EM_REAIS}
        label="Valor"
        max={5000}
        min={0}
        onValueChange={setFaixa}
        step={100}
        value={faixa}
      />
      <div className="cartao-etiquetas">
        {Object.entries(filtros).map(([nome, ligado]) => (
          <Tag
            key={nome}
            onSelectedChange={(selecionado) => setFiltros((atual) => ({ ...atual, [nome]: selecionado }))}
            selected={ligado}
          >
            {nome}
          </Tag>
        ))}
      </div>
    </Cartao>
  );
}

const FATURAMENTO = [412000, 438000, 431000, 487000, 519000, 566000];
const MESES = ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function Faturamento() {
  return (
    <Cartao
      acoes={<Button variant="secondary">Abrir relatório</Button>}
      descricao="Últimos seis meses"
      titulo="Faturamento"
    >
      <ChartBar
        accent={ACENTO}
        categories={MESES}
        formatValue={moedaCompacta}
        height={170}
        hideTitle
        showTableToggle={false}
        legend="none"
        series={[{ label: 'Faturamento', values: FATURAMENTO }]}
        title="Faturamento dos últimos seis meses"
      />
      <div className="cartao-par">
        <div className="cartao-numero">
          <Text tone="secondary" variant="caption">
            Dezembro
          </Text>
          <Text numeric variant="title">
            {moedaCompacta(566000)}
          </Text>
        </div>
        <div className="cartao-numero">
          <Text tone="secondary" variant="caption">
            Meta
          </Text>
          <Text numeric variant="title">
            {moedaCompacta(600000)}
          </Text>
        </div>
      </div>
    </Cartao>
  );
}

function RegistrarRecebimento() {
  const [valor, setValor] = useState<number | null>(2640);
  const [forma, setForma] = useState('pix');
  const [data, setData] = useState<string | null>('2026-12-19');
  const [recibo, setRecibo] = useState(true);

  return (
    <Cartao
      acoes={
        <>
          <Button>Registrar</Button>
          <Button variant="secondary">Cancelar</Button>
        </>
      }
      descricao="Retífica Santa Luzia, título 2210"
      titulo="Registrar recebimento"
    >
      <InputCurrency label="Valor" onValueChange={setValor} value={valor} />
      <div className="cartao-par">
        <Select
          label="Forma"
          onValueChange={setForma}
          options={[
            { label: 'Pix', value: 'pix' },
            { label: 'Boleto', value: 'boleto' },
            { label: 'Cartão', value: 'cartao' },
            { label: 'Dinheiro', value: 'dinheiro' },
          ]}
          value={forma}
        />
        <DatePicker label="Data" onValueChange={setData} value={data} />
      </div>
      <Checkbox checked={recibo} label="Enviar recibo ao cliente" onCheckedChange={setRecibo} />
    </Cartao>
  );
}

const COMPROMISSOS = [
  { data: '2026-12-22T08:30', titulo: 'Revisão de 40 mil km' },
  { data: '2026-12-22T14:00', titulo: 'Troca de embreagem' },
];

function Agenda() {
  const [dia, setDia] = useState<string | null>('2026-12-22');

  return (
    <Card>
      <Card.Body>
        <div className="cartao-pilha">
          <Calendar aria-label="Agenda da oficina" onChange={setDia} value={dia} />
          {COMPROMISSOS.map((compromisso) => (
            <div className="cartao-numero" key={compromisso.data}>
              <Text tone="secondary" variant="caption">
                {formatDate(compromisso.data, { format: 'long' })}
              </Text>
              <Text variant="label">{compromisso.titulo}</Text>
            </div>
          ))}
        </div>
      </Card.Body>
    </Card>
  );
}

const GIRO = [58, 55, 56, 51, 52, 49, 47, 48, 45, 44, 42];

function GiroEAtendimento() {
  return (
    <div className="cartao-par">
      <CardMetric>
        <Card.Header title="Giro médio" />
        <CardMetric.Body>
          <CardMetric.Value formatValue={(valor) => `${formatNumber(valor)} dias`} value={42} />
          <Sparkline data={GIRO} label="Giro médio, últimos 11 dias" width="100%" />
        </CardMetric.Body>
      </CardMetric>
      <CardMetric>
        <Card.Header title="Atendimento" />
        <CardMetric.Body>
          <CardMetric.Value formatValue={(valor) => formatNumber(valor, { decimals: 1 })} value={4.6} />
          <div className="cartao-estrelas">
            <Rating readOnly showValue={false} size="sm" value={4.6} />
          </div>
        </CardMetric.Body>
      </CardMetric>
    </div>
  );
}

const EQUIPE = [
  { ativo: true, cargo: 'Vendas', nome: 'Ana Ribeiro' },
  { ativo: false, cargo: 'Oficina', nome: 'Caio Prado' },
  { ativo: true, cargo: 'Financeiro', nome: 'Lia Nunes' },
];

function Equipe() {
  const [ativos, setAtivos] = useState<Record<string, boolean>>(
    Object.fromEntries(EQUIPE.map((pessoa) => [pessoa.nome, pessoa.ativo])),
  );

  return (
    <Cartao descricao="Quem pode aprovar descontos." titulo="Equipe">
      {EQUIPE.map((pessoa) => (
        <div className="cartao-linha" key={pessoa.nome}>
          <AvatarItem avatar={<Avatar name={pessoa.nome} />} description={pessoa.cargo} title={pessoa.nome} />
          <Switch
            aria-label={`${pessoa.nome} aprova descontos`}
            checked={ativos[pessoa.nome]}
            onCheckedChange={(ligado) => setAtivos((atual) => ({ ...atual, [pessoa.nome]: ligado }))}
          />
        </div>
      ))}
    </Cartao>
  );
}

function EstoqueBaixo() {
  const itens = [
    { atual: 9, minimo: 30, nome: 'Filtro de cabine' },
    { atual: 6, minimo: 12, nome: 'Bobina de ignição' },
    { atual: 22, minimo: 40, nome: 'Disco ventilado' },
  ];

  return (
    <Cartao
      acoes={<Button>Gerar pedido de compra</Button>}
      descricao="Itens abaixo do mínimo na filial Centro."
      titulo="Estoque baixo"
    >
      {itens.map((item) => (
        <Meter
          key={item.nome}
          high={item.minimo}
          label={item.nome}
          low={item.minimo / 2}
          max={item.minimo}
          optimum={item.minimo}
          value={item.atual}
          valueLabel={`${item.atual} de ${item.minimo}`}
        />
      ))}
    </Cartao>
  );
}

const GRUPOS = [
  { label: 'Peças', value: 4210 },
  { label: 'Pneus', value: 1840 },
  { label: 'Óleos', value: 960 },
  { label: 'Acessórios', value: 620 },
];

function EstoquePorGrupo() {
  return (
    <Cartao titulo="Estoque por grupo">
      <ChartDonut
        accent={ACENTO}
        centerLabel="itens"
        formatValue={(valor) => formatNumber(valor)}
        height={210}
        hideTitle
        showTableToggle={false}
        legend="bottom"
        showLegendValues
        slices={GRUPOS}
        title="Estoque por grupo"
      />
    </Cartao>
  );
}

function ImportarPlanilha() {
  const [itens, setItens] = useState<readonly FileUploadItem[]>([
    { id: 'estoque', name: 'estoque-dezembro.xlsx', progress: 64, size: 913_000, status: 'uploading' },
  ]);

  return (
    <Cartao descricao="CSV ou Excel, até 10 MB." titulo="Importar planilha">
      <FileUpload
        accept=".csv,.xlsx"
        hideLabel
        items={itens}
        label="Planilha de estoque"
        maxSize={10_000_000}
        onFilesSelected={(arquivos) =>
          setItens((atual) => [
            ...atual,
            ...arquivos.map((arquivo, indice) => ({
              id: `${arquivo.name}-${atual.length + indice}`,
              name: arquivo.name,
              size: arquivo.size,
              status: 'done' as const,
            })),
          ])
        }
        onRemove={(id) => setItens((atual) => atual.filter((item) => item.id !== id))}
      />
    </Cartao>
  );
}

function CertificadoDigital() {
  return (
    <Cartao titulo="Certificado digital">
      <Alert action={<Button size="sm">Renovar</Button>} title="Vence em 12 dias" tone="warning">
        Renove para continuar emitindo notas fiscais.
      </Alert>
    </Cartao>
  );
}

function ConfirmeOAcesso() {
  const [codigo, setCodigo] = useState('4081');

  return (
    <Cartao
      acoes={<Button disabled={codigo.length < 6}>Confirmar</Button>}
      descricao="Enviamos um código para o seu e-mail."
      titulo="Confirme o acesso"
    >
      <PinInput label="Código de verificação" length={6} onChange={setCodigo} value={codigo} />
    </Cartao>
  );
}

function VendasNoBalcao() {
  const [negativo, setNegativo] = useState(false);
  const [baixa, setBaixa] = useState(true);
  const [desconto, setDesconto] = useState(12);

  return (
    <Cartao titulo="Vendas no balcão">
      <Switch checked={negativo} label="Permitir estoque negativo" onCheckedChange={setNegativo} />
      <Switch checked={baixa} label="Baixa automática ao emitir" onCheckedChange={setBaixa} />
      <Slider
        format={{ maximumFractionDigits: 0 }}
        label="Desconto máximo (%)"
        max={30}
        min={0}
        onValueChange={setDesconto}
        value={desconto}
      />
    </Cartao>
  );
}

function ResultadoDoMes() {
  const itens = [
    { termo: 'Receita', valor: 566000 },
    { termo: 'Mercadoria', valor: -295000 },
    { termo: 'Impostos', valor: -88000 },
    { termo: 'Folha', valor: -101000 },
  ];
  const resultado = itens.reduce((soma, item) => soma + item.valor, 0);

  return (
    <Cartao descricao="Dezembro, até hoje." titulo="Resultado do mês">
      <DescriptionList layout="inline">
        {itens.map((item) => (
          <DescriptionList.Item key={item.termo} term={item.termo}>
            {moedaCompacta(item.valor)}
          </DescriptionList.Item>
        ))}
        <DescriptionList.Item emphasis term="Resultado">
          {moedaCompacta(resultado)}
        </DescriptionList.Item>
      </DescriptionList>
    </Cartao>
  );
}

const ETAPAS = [
  { key: 'lancamentos', label: 'Lançamentos' },
  { key: 'conciliacao', label: 'Conciliação' },
  { key: 'impostos', label: 'Impostos' },
  { key: 'fechamento', label: 'Fechamento' },
];

function FechamentoDoMes() {
  const [etapa, setEtapa] = useState('conciliacao');

  return (
    <Cartao descricao="Etapa 2 de 4, com 38 itens a conciliar." titulo="Fechamento do mês">
      <Steps current={etapa} items={ETAPAS} label="Etapas do fechamento" layout="stacked" onCurrentChange={setEtapa} />
    </Cartao>
  );
}

const PESSOAS_DO_PLANTAO = [
  { name: 'Ana Ribeiro' },
  { name: 'Caio Prado' },
  { name: 'Lia Nunes' },
  { name: 'Heitor Matos' },
  { name: 'Bruna Dias' },
];

function Plantao() {
  return (
    <Cartao descricao="Quem atende hoje." titulo="Equipe de plantão">
      <AvatarGroup label="Equipe de plantão" max={3} people={PESSOAS_DO_PLANTAO} />
      <Text tone="secondary" variant="caption">
        Busque qualquer cliente com <Kbd keys={['Ctrl', 'K']} />
      </Text>
    </Cartao>
  );
}

const ORDEM_DE_SERVICO = [
  { date: formatDate('2026-12-15'), key: 'aberta', label: 'Aberta' },
  { date: formatDate('2026-12-16'), key: 'diagnostico', label: 'Em diagnóstico' },
  { date: formatDate('2026-12-18'), description: 'Pastilha de freio dianteira', key: 'peca', label: 'Aguardando peça' },
  { key: 'entregue', label: 'Entregue' },
];

function OrdemDeServico() {
  return (
    <Cartao descricao="Honda Civic, placa QRS-4D81." titulo="Ordem de serviço 1042">
      <Timeline current="peca" items={ORDEM_DE_SERVICO} label="Andamento da ordem de serviço" />
    </Cartao>
  );
}

const VENDEDORES = [
  { label: 'Marcos Almeida', value: 'marcos' },
  { label: 'Patrícia Souza', value: 'patricia' },
  { label: 'Rogério Lima', value: 'rogerio' },
  { label: 'Sueli Ferreira', value: 'sueli' },
];

function Entrega() {
  const [modo, setModo] = useState('entrega');
  const [hora, setHora] = useState<string | null>('15:30');
  const [vendedor, setVendedor] = useState('patricia');

  return (
    <Cartao descricao="Pedido 8841, Loja Centro." titulo="Entrega do pedido">
      <SegmentedControl
        items={[
          { label: 'Entregar', value: 'entrega' },
          { label: 'Retirar na loja', value: 'retirada' },
        ]}
        label="Modo de entrega"
        onValueChange={setModo}
        value={modo}
      />
      <TimePicker
        label={modo === 'entrega' ? 'Janela de entrega' : 'Horário de retirada'}
        onValueChange={setHora}
        value={hora}
      />
      <ComboBox label="Vendedor" onValueChange={setVendedor} options={VENDEDORES} value={vendedor} />
    </Cartao>
  );
}

const SEMANAS = ['S1', 'S2', 'S3', 'S4', 'S5'];

function VendasPorSemana() {
  return (
    <Cartao descricao="Dezembro contra novembro." titulo="Vendas por semana">
      <ChartLine
        accent={ACENTO}
        categories={SEMANAS}
        formatValue={moedaCompacta}
        height={170}
        hideTitle
        showTableToggle={false}
        legend="bottom"
        series={[
          { label: 'Dezembro', values: [96000, 118000, 131000, 142000, 79000] },
          { label: 'Novembro', values: [88000, 102000, 109000, 121000, 98000] },
        ]}
        title="Vendas por semana"
      />
    </Cartao>
  );
}

function MetaDoTrimestre() {
  return (
    <Cartao descricao="Faturamento contra a meta." titulo="Meta do trimestre">
      <ChartGauge
        accent={ACENTO}
        formatValue={(valor) => formatPercent(valor / 100)}
        height={170}
        hideTitle
        max={100}
        min={0}
        title="Atingimento da meta do trimestre"
        value={78}
      />
    </Cartao>
  );
}

function Cliente() {
  const resumo = (
    <DescriptionList layout="inline">
      <DescriptionList.Item term="Limite">{moedaInteira(25000)}</DescriptionList.Item>
      <DescriptionList.Item term="Em aberto">{moedaInteira(4820)}</DescriptionList.Item>
    </DescriptionList>
  );

  return (
    <Cartao titulo="Auto Peças Aurora">
      <Tabs
        items={[
          { content: resumo, key: 'resumo', label: 'Resumo' },
          {
            content: <Text variant="caption">12 contratos ativos.</Text>,
            count: 12,
            key: 'contratos',
            label: 'Contratos',
          },
          {
            content: <Text variant="caption">3 faturas vencem esta semana.</Text>,
            count: 3,
            key: 'faturas',
            label: 'Faturas',
          },
        ]}
        label="Seções do cliente"
      />
    </Cartao>
  );
}

const CORES_DAS_ETIQUETAS = [
  { color: '#2f6fd6', label: 'Azul', value: 'azul' }, // pl-verificar-ignorar cor-fixa amostras de cor são o dado do exemplo
  { color: '#2e9b5a', label: 'Verde', value: 'verde' }, // pl-verificar-ignorar cor-fixa amostras de cor são o dado do exemplo
  { color: '#e0a000', label: 'Amarelo', value: 'amarelo' }, // pl-verificar-ignorar cor-fixa amostras de cor são o dado do exemplo
  { color: '#d6453d', label: 'Vermelho', value: 'vermelho' }, // pl-verificar-ignorar cor-fixa amostras de cor são o dado do exemplo
];

function EtiquetaDaPrateleira() {
  const [cor, setCor] = useState<string | null>('verde');

  return (
    <Cartao descricao="Cor das etiquetas do corredor 4." titulo="Etiquetas de prateleira">
      <ColorPicker label="Cor da etiqueta" onValueChange={setCor} options={CORES_DAS_ETIQUETAS} value={cor} />
    </Cartao>
  );
}

function NotasFiscais() {
  const [pagina, setPagina] = useState(3);

  return (
    <Cartao descricao="248 notas emitidas em 2026." titulo="Notas fiscais">
      <Pagination compact onPageChange={setPagina} page={pagina} pageSize={10} totalItems={248} />
    </Cartao>
  );
}

/** Quatro colunas, cada uma com cartões de componentes diferentes; nenhum componente se repete entre cartões, fora o Button. */
export const COLUNAS: readonly (readonly { id: string; conteudo: ReactNode }[])[] = [
  [
    { conteudo: <Orcamentos />, id: 'orcamentos' },
    { conteudo: <GiroEAtendimento />, id: 'giro' },
    { conteudo: <Equipe />, id: 'equipe' },
    { conteudo: <CertificadoDigital />, id: 'certificado' },
    { conteudo: <FechamentoDoMes />, id: 'fechamento' },
    { conteudo: <Plantao />, id: 'plantao' },
  ],
  [
    { conteudo: <Faturamento />, id: 'faturamento' },
    { conteudo: <EstoqueBaixo />, id: 'estoque-baixo' },
    { conteudo: <ConfirmeOAcesso />, id: 'acesso' },
    { conteudo: <OrdemDeServico />, id: 'ordem' },
    { conteudo: <Entrega />, id: 'entrega' },
  ],
  [
    { conteudo: <RegistrarRecebimento />, id: 'recebimento' },
    { conteudo: <EstoquePorGrupo />, id: 'estoque-grupo' },
    { conteudo: <VendasNoBalcao />, id: 'balcao' },
    { conteudo: <MetaDoTrimestre />, id: 'meta' },
    { conteudo: <VendasPorSemana />, id: 'semana' },
  ],
  [
    { conteudo: <Agenda />, id: 'agenda' },
    { conteudo: <ImportarPlanilha />, id: 'importar' },
    { conteudo: <ResultadoDoMes />, id: 'resultado' },
    { conteudo: <NotasFiscais />, id: 'notas' },
    { conteudo: <Cliente />, id: 'cliente' },
    { conteudo: <EtiquetaDaPrateleira />, id: 'etiquetas' },
  ],
];
