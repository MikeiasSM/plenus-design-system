import { useEffect, useState } from 'react';
import {
  Button,
  ChartMap,
  formatCurrency,
  formatNumber,
  formatPercent,
  Skeleton,
  type ChartLegendAlign,
  type MarkVisibility,
  type ChartColorScale,
  type ChartMapFeature,
  type ChartMapFeatureCollection,
  type ChartMapFlowSeries,
  type ChartMapLegendPosition,
  type ChartMapMarkerSeries,
  type ChartMapProps,
  type ChartMapRegionDatum,
} from '@plenustech/design-system';
import { expr, gerarJsx, type Atributo } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';
import { accentDa, OPCOES_DE_ACCENT, VISIBILIDADES } from '../dadosDosGraficos';
import { MALHA_DAS_UFS } from '../dadosDoMapa';
import { DecomposicaoDoMap } from '../estrutura/decomposicao';

/* ---- Dados de exemplo, por UF ------------------------------------------------------------------------------------ */

const porUf = (valores: Record<string, number | null>): ChartMapRegionDatum[] =>
  Object.entries(valores).map(([id, value]) => ({ id, value }));

/** Vendas simuladas; Roraima e Amapá ficam sem dado. */
const VENDAS = porUf({
  SP: 1794832000,
  MG: 925625000,
  RJ: 768099000,
  BA: 564275000,
  RS: 519635000,
  PR: 496949000,
  CE: 454588000,
  PE: 439363000,
  SC: 388279000,
  MA: 337032000,
  GO: 330591000,
  PA: 328312000,
  ES: 180612000,
  PB: 174164000,
  AL: 163154000,
  PI: 161310000,
  RN: 153112000,
  MT: 142565000,
  AM: 140192000,
  DF: 116135000,
  MS: 102941000,
  SE: 101147000,
  RO: 79939000,
  TO: 73209000,
  AC: 52503000,
});

const VARIACAO = porUf({
  SP: 8.4,
  MG: 5.1,
  RJ: -3.2,
  ES: 2.7,
  PR: 11.8,
  SC: 14.6,
  RS: -6.9,
  BA: 4.3,
  PE: 9.7,
  CE: 12.1,
  MA: -2.4,
  PB: 6.8,
  RN: 3.9,
  AL: -8.1,
  SE: 1.2,
  PI: 7.4,
  GO: 18.3,
  DF: 2.1,
  MT: 23.6,
  MS: 15.2,
  PA: -4.6,
  AM: -11.3,
  RO: 6.2,
  TO: 9.1,
  AC: -17.8,
  RR: 4.4,
  AP: null,
});

const COBERTURA = porUf({
  SP: 94,
  RJ: 88,
  MG: 71,
  ES: 76,
  PR: 83,
  SC: 86,
  RS: 79,
  DF: 100,
  GO: 64,
  MS: 58,
  MT: 42,
  BA: 55,
  PE: 68,
  CE: 61,
  MA: 33,
  PB: 57,
  RN: 52,
  AL: 47,
  SE: 62,
  PI: 29,
  PA: 24,
  AM: 12,
  RO: 37,
  TO: 31,
  AC: 18,
  RR: 15,
  AP: null,
});

const REGIONAIS = [
  {
    id: 'norte-co',
    label: 'Regional Norte e Centro-Oeste',
    ufs: ['AC', 'AM', 'AP', 'PA', 'RO', 'TO', 'GO', 'MT', 'MS', 'DF'],
  },
  { id: 'nordeste', label: 'Regional Nordeste', ufs: ['MA', 'PI', 'CE', 'RN', 'PB', 'PE', 'AL', 'SE', 'BA'] },
  { id: 'sudeste', label: 'Regional Sudeste', ufs: ['MG', 'RJ', 'ES'] },
  { id: 'sao-paulo', label: 'Regional São Paulo', ufs: ['SP'] },
  { id: 'sul', label: 'Regional Sul', ufs: ['PR', 'SC', 'RS'] },
];
const CATEGORIAS_DAS_REGIONAIS = REGIONAIS.map(({ id, label }) => ({ id, label }));
const REGIONAL_POR_UF: ChartMapRegionDatum[] = REGIONAIS.flatMap((regional) =>
  regional.ufs.map((id) => ({ category: regional.id, id })),
);

const CAPITAIS: ChartMapMarkerSeries[] = [
  {
    id: 'diretos',
    label: 'Clientes diretos',
    points: (
      [
        ['sao-paulo', 'São Paulo', -23.55, -46.63, 1840],
        ['rio', 'Rio de Janeiro', -22.91, -43.17, 960],
        ['bh', 'Belo Horizonte', -19.92, -43.94, 720],
        ['curitiba', 'Curitiba', -25.43, -49.27, 610],
        ['poa', 'Porto Alegre', -30.03, -51.23, 580],
        ['brasilia', 'Brasília', -15.79, -47.88, 540],
        ['salvador', 'Salvador', -12.97, -38.5, 430],
        ['recife', 'Recife', -8.05, -34.88, 410],
        ['fortaleza', 'Fortaleza', -3.73, -38.52, 390],
        ['goiania', 'Goiânia', -16.69, -49.26, 350],
        ['floripa', 'Florianópolis', -27.6, -48.55, 300],
        ['manaus', 'Manaus', -3.12, -60.02, 230],
        ['belem', 'Belém', -1.46, -48.49, 210],
        ['vitoria', 'Vitória', -20.32, -40.34, 190],
        ['campo-grande', 'Campo Grande', -20.46, -54.62, 170],
        ['cuiaba', 'Cuiabá', -15.6, -56.1, 160],
        ['natal', 'Natal', -5.79, -35.21, 140],
        ['joao-pessoa', 'João Pessoa', -7.12, -34.86, 135],
        ['sao-luis', 'São Luís', -2.53, -44.3, 120],
        ['maceio', 'Maceió', -9.67, -35.74, 110],
        ['teresina', 'Teresina', -5.09, -42.8, 95],
        ['aracaju', 'Aracaju', -10.91, -37.07, 90],
        ['porto-velho', 'Porto Velho', -8.76, -63.9, 60],
        ['palmas', 'Palmas', -10.18, -48.33, 55],
        ['rio-branco', 'Rio Branco', -9.97, -67.81, 30],
        ['macapa', 'Macapá', 0.03, -51.07, 25],
        ['boa-vista', 'Boa Vista', 2.82, -60.67, 22],
      ] as const
    ).map(([id, label, latitude, longitude, value]) => ({ id, label, latitude, longitude, value })),
  },
  {
    id: 'revenda',
    label: 'Clientes via revenda',
    points: (
      [
        ['campinas', 'Campinas', -22.91, -47.06, 320],
        ['ribeirao', 'Ribeirão Preto', -21.18, -47.81, 210],
        ['uberlandia', 'Uberlândia', -18.92, -48.28, 180],
        ['londrina', 'Londrina', -23.31, -51.16, 160],
        ['joinville', 'Joinville', -26.3, -48.85, 190],
        ['caxias', 'Caxias do Sul', -29.17, -51.18, 140],
        ['feira', 'Feira de Santana', -12.27, -38.97, 110],
        ['campina', 'Campina Grande', -7.23, -35.88, 85],
        ['juiz-de-fora', 'Juiz de Fora', -21.76, -43.35, 120],
        ['santarem', 'Santarém', -2.44, -54.71, 45],
      ] as const
    ).map(([id, label, latitude, longitude, value]) => ({ id, label, latitude, longitude, value })),
  },
];

const BAIRROS_DE_MANAUS: ChartMapMarkerSeries[] = [
  {
    id: 'bairros',
    label: 'Clientes por bairro',
    points: (
      [
        ['centro', 'Centro', -3.131, -60.025, 420],
        ['ponta-negra', 'Ponta Negra', -3.082, -60.095, 310],
        ['flores', 'Flores', -3.075, -60.012, 260],
        ['compensa', 'Compensa', -3.105, -60.065, 230],
        ['cidade-nova', 'Cidade Nova', -3.03, -59.98, 380],
        ['alvorada', 'Alvorada', -3.065, -60.055, 150],
      ] as const
    ).map(([id, label, latitude, longitude, value]) => ({ id, label, latitude, longitude, value })),
  },
];
/** Cinquenta e quatro pontos num raio de uns 12 km da capital paulista e cinco longe dela: de longe, o aglomerado vira uma mancha. */

const CLIENTES_ESPARSOS: ChartMapMarkerSeries[] = [
  {
    id: 'clientes',
    label: 'Clientes',
    points: [
      ...Array.from({ length: 54 }, (_, indice) => {
        const angulo = indice * 2.39996;
        const distancia = 0.015 * Math.sqrt(indice + 1);
        return {
          id: `sp-${indice}`,
          label: `Cliente ${indice + 1} da capital paulista`,
          latitude: -23.55 + distancia * Math.sin(angulo),
          longitude: -46.63 + distancia * Math.cos(angulo),
          value: 10 + ((indice * 37) % 90),
        };
      }),
      ...(
        [
          ['manaus', 'Manaus', -3.12, -60.02, 80],
          ['recife', 'Recife', -8.05, -34.88, 60],
          ['porto-alegre', 'Porto Alegre', -30.03, -51.23, 70],
          ['brasilia', 'Brasília', -15.79, -47.88, 90],
          ['fortaleza', 'Fortaleza', -3.73, -38.52, 50],
        ] as const
      ).map(([id, label, latitude, longitude, value]) => ({ id, label, latitude, longitude, value })),
    ],
  },
];
/* Rotas fictícias entre centros de distribuição. */

const CENTROS: ChartMapMarkerSeries[] = [
  {
    id: 'centros',
    label: 'Centros de distribuição',
    points: (
      [
        ['sao', 'São Paulo', -23.55, -46.63, 1840],
        ['rec', 'Recife', -8.05, -34.88, 410],
        ['mao', 'Manaus', -3.12, -60.02, 230],
        ['bsb', 'Brasília', -15.79, -47.88, 540],
        ['poa', 'Porto Alegre', -30.03, -51.23, 520],
        ['for', 'Fortaleza', -3.73, -38.52, 390],
      ] as const
    ).map(([id, label, latitude, longitude, value]) => ({ id, label, latitude, longitude, value })),
  },
];

const ROTAS: ChartMapFlowSeries[] = [
  {
    id: 'entregas',
    label: 'Entregas',
    links: [
      { source: 'sao', target: 'rec', value: 1240 },
      { source: 'sao', target: 'mao', value: 520 },
      { source: 'sao', target: 'poa', value: 880 },
      { source: 'bsb', target: 'for', value: 460 },
      { source: 'sao', target: 'bsb', value: 970 },
    ],
  },
  {
    id: 'devolucoes',
    label: 'Devoluções',
    links: [
      { source: 'rec', target: 'sao', value: 310 },
      { source: 'poa', target: 'sao', value: 140 },
      { source: 'for', target: 'bsb', value: 90 },
    ],
  },
];

const ROTAS_SEM_MEDIDA: ChartMapFlowSeries[] = [
  {
    id: 'atendidas',
    label: 'Rotas atendidas',
    links: [
      { source: 'sao', target: 'bsb' },
      { source: 'bsb', target: 'rec' },
      { source: 'bsb', target: 'mao' },
      { source: 'sao', target: 'poa' },
      { source: 'rec', target: 'for' },
    ],
  },
];

function RotasClicaveis() {
  const [escolhida, setEscolhida] = useState('Nenhuma rota escolhida.');

  return (
    <div className="stack" style={{ width: '100%' }}>
      <ChartMap
        {...MALHA}
        colorScale={{ type: 'none' }}
        flows={ROTAS}
        height={400}
        markers={CENTROS}
        markerValueLabel="Pedidos"
        onFlowClick={(rota) =>
          setEscolhida(`Rota escolhida: ${rota.source} para ${rota.target}, ${rota.value ?? 'sem dado'}.`)
        }
        regionLabels="hidden"
        title="Rotas por centro"
      />
      <p className="note" role="status">
        {escolhida}
      </p>
    </div>
  );
}

const AMAZONAS = { ...MALHA_DAS_UFS, features: MALHA_DAS_UFS.features.filter((feicao) => feicao.id === 'AM') };
const IDS_DOS_BAIRROS = BAIRROS_DE_MANAUS[0].points.map((bairro) => bairro.id);

const REGIOES = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];
const ufsDa = (regiao: string) =>
  MALHA_DAS_UFS.features.filter((feicao) => feicao.properties?.regiao === regiao).map((feicao) => String(feicao.id));

const moedaCompacta = (valor: number) => formatCurrency(valor, { compact: true });
const formatarVariacao = (valor: number) => `${valor > 0 ? '+' : ''}${formatPercent(valor / 100, { decimals: 1 })}`;
const formatarCobertura = (valor: number) => formatPercent(valor / 100);
const totalDe = (dados: readonly ChartMapRegionDatum[]) => dados.reduce((soma, dado) => soma + (dado.value ?? 0), 0);

const MALHA = { featureNameKey: 'properties.nome', geometry: MALHA_DAS_UFS } as const;

/* ---- Playground --------------------------------------------------------------------------------------------------- */

interface Conjunto {
  codigoDosDados: string;
  codigoDoFormato?: string;
  data: readonly ChartMapRegionDatum[];
  formatValue: (valor: number) => string;
  title: string;
  valueLabel: string;
}

const CONJUNTOS: Record<string, Conjunto> = {
  sequential: {
    codigoDosDados: 'vendasPorUf',
    codigoDoFormato: '(valor) => formatCurrency(valor, { compact: true })',
    data: VENDAS,
    formatValue: moedaCompacta,
    title: 'Vendas por UF',
    valueLabel: 'Vendas',
  },
  diverging: {
    codigoDosDados: 'variacaoPorUf',
    codigoDoFormato: 'formatarVariacao',
    data: VARIACAO,
    formatValue: formatarVariacao,
    title: 'Variação de vendas contra 2025',
    valueLabel: 'Variação',
  },
  classes: {
    codigoDosDados: 'coberturaPorUf',
    codigoDoFormato: '(valor) => formatPercent(valor / 100)',
    data: COBERTURA,
    formatValue: formatarCobertura,
    title: 'Cobertura de atendimento por UF',
    valueLabel: 'Municípios atendidos',
  },
  categorical: {
    codigoDosDados: 'regionalPorUf',
    data: REGIONAL_POR_UF,
    formatValue: formatNumber,
    title: 'Regionais responsáveis',
    valueLabel: 'Regional',
  },
  none: {
    codigoDosDados: '',
    data: [],
    formatValue: formatNumber,
    title: 'Clientes por capital',
    valueLabel: 'Clientes',
  },
};

// A cor escolhida troca o azul da rampa na sequencial e nas classes; na categórica, abre a paleta pelo `accent`.
function escalaDe(tipo: string, metodo: string, faixas: number, log: boolean, color?: string): ChartColorScale {
  if (tipo === 'classes') {
    return metodo === 'thresholds'
      ? { color, thresholds: [20, 40, 60, 80], type: 'classes' }
      : { color, count: faixas, method: metodo as 'quantile' | 'equalInterval', type: 'classes' };
  }

  if (tipo === 'categorical') {
    return { categories: CATEGORIAS_DAS_REGIONAIS, type: 'categorical' };
  }

  if (tipo === 'diverging') {
    return { center: 0, type: 'diverging' };
  }

  return tipo === 'none' ? { type: 'none' } : { color, log: log || undefined, type: 'sequential' };
}

function codigoDaEscala(tipo: string, metodo: string, faixas: number, log: boolean, color?: string) {
  const cor = color ? `, color: '${color}'` : '';

  if (tipo === 'classes') {
    return metodo === 'thresholds'
      ? `{ type: 'classes', thresholds: [20, 40, 60, 80]${cor} }`
      : `{ type: 'classes', method: '${metodo}', count: ${faixas}${cor} }`;
  }

  return {
    categorical: "{ type: 'categorical', categories: regionais }",
    diverging: "{ type: 'diverging', center: 0 }",
    none: "{ type: 'none' }",
    sequential: log || cor ? `{ type: 'sequential'${log ? ', log: true' : ''}${cor} }` : undefined,
  }[tipo];
}

function MapaDoPlayground({ props, registrar }: { props: ChartMapProps; registrar: (evento: string) => void }) {
  const [selecionada, setSelecionada] = useState<string | null>(null);

  return (
    <ChartMap
      {...props}
      onMarkClick={
        props.onMarkClick &&
        ((marca) => {
          registrar(
            `onMarkClick: ${marca.kind} · ${marca.id} · ${marca.value ?? ('category' in marca ? marca.category : null) ?? 'sem dado'}`,
          );

          if (marca.kind === 'region') {
            setSelecionada((atual) => (atual === marca.id ? null : marca.id));
          }
        })
      }
      selectedRegion={props.onMarkClick ? selecionada : undefined}
    />
  );
}

const playground = definirPlayground({
  inicial: {
    colorScale: 'sequential',
    log: false,
    method: 'thresholds',
    count: 5,
    noDataStyle: 'hatch',
    regionLabels: 'visible',
    smallRegionLabels: 'callout',
    showDataLabels: 'hidden',
    markers: false,
    showShare: true,
    showTooltip: true,
    onMarkClick: true,
    focus: 'Brasil',
    legend: 'bottom',
    legendAlign: 'center',
    showLegend: 'visible',
    height: 440,
    showTableToggle: true,
    accent: 'nenhuma',
    rotas: false,
    flowWidth: 'value',
    flowMinWidth: 1.5,
    flowMaxWidth: 9,
    flowColor: 'series',
    flowCurvature: 0.25,
    flowArrow: 'end',
  },
  controles: [
    { tipo: 'opcoes', nome: 'colorScale', opcoes: Object.keys(CONJUNTOS) },
    { tipo: 'booleano', nome: 'log' },
    { tipo: 'opcoes', nome: 'method', opcoes: ['thresholds', 'quantile', 'equalInterval'] },
    { tipo: 'numero', nome: 'count', min: 2, max: 7 },
    { tipo: 'opcoes', nome: 'noDataStyle', opcoes: ['hatch', 'neutral'] },
    { tipo: 'opcoes', nome: 'regionLabels', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'smallRegionLabels', opcoes: ['callout', 'hidden'] },
    { tipo: 'opcoes', nome: 'showDataLabels', opcoes: VISIBILIDADES },
    { tipo: 'booleano', nome: 'markers' },
    { tipo: 'booleano', nome: 'showShare' },
    { tipo: 'booleano', nome: 'showTooltip' },
    { tipo: 'booleano', nome: 'onMarkClick' },
    { tipo: 'opcoes', nome: 'focus', opcoes: ['Brasil', ...REGIOES] },
    { tipo: 'opcoes', nome: 'legend', opcoes: ['bottom', 'right', 'top', 'none'] },
    { tipo: 'opcoes', nome: 'showLegend', opcoes: VISIBILIDADES },
    { tipo: 'opcoes', nome: 'legendAlign', opcoes: ['left', 'center', 'right'] },
    { tipo: 'numero', nome: 'height', min: 240, max: 640, passo: 20 },
    { tipo: 'booleano', nome: 'showTableToggle' },
    { tipo: 'opcoes', nome: 'accent', opcoes: OPCOES_DE_ACCENT },
    { tipo: 'booleano', nome: 'rotas' },
    { tipo: 'opcoes', nome: 'flowWidth', opcoes: ['value', 'uniform'] },
    { tipo: 'numero', nome: 'flowMinWidth', min: 0.5, max: 4, passo: 0.5 },
    { tipo: 'numero', nome: 'flowMaxWidth', min: 2, max: 16 },
    { tipo: 'opcoes', nome: 'flowColor', opcoes: ['series', 'source', 'target', 'value'] },
    { tipo: 'numero', nome: 'flowCurvature', min: 0, max: 1, passo: 0.05 },
    { tipo: 'opcoes', nome: 'flowArrow', opcoes: ['end', 'middle', 'none'] },
  ],
  renderizar: (valores, registrar) => {
    const conjunto = CONJUNTOS[valores.colorScale];
    const comMarcadores = valores.rotas || valores.markers || valores.colorScale === 'none';
    const marcadores = valores.rotas ? CENTROS : CAPITAIS;

    return (
      <div style={{ width: '100%' }}>
        <MapaDoPlayground
          key={valores.colorScale}
          props={{
            ...MALHA,
            accent: accentDa(valores.accent),
            colorScale: escalaDe(
              valores.colorScale,
              valores.method,
              valores.count,
              valores.log,
              accentDa(valores.accent),
            ),
            data: conjunto.data,
            focus: valores.focus === 'Brasil' ? undefined : ufsDa(valores.focus),
            formatValue: conjunto.formatValue,
            height: valores.height,
            legend: valores.legend as ChartMapLegendPosition,
            legendAlign: valores.legendAlign as ChartLegendAlign,
            showLegend: valores.showLegend as MarkVisibility,
            markers: comMarcadores ? marcadores : undefined,
            markerValueLabel: valores.rotas ? 'Pedidos' : 'Clientes',
            ...(valores.rotas
              ? {
                  flowArrow: valores.flowArrow as ChartMapProps['flowArrow'],
                  flowColor: valores.flowColor as ChartMapProps['flowColor'],
                  flowCurvature: valores.flowCurvature,
                  flowMaxWidth: valores.flowMaxWidth,
                  flowMinWidth: valores.flowMinWidth,
                  flows: ROTAS,
                  flowWidth: valores.flowWidth as ChartMapProps['flowWidth'],
                  onFlowClick: (rota) => registrar(`onFlowClick: ${rota.source} para ${rota.target}`),
                  onFlowHover: (rota) =>
                    registrar(`onFlowHover: ${rota ? `${rota.source} para ${rota.target}` : null}`),
                }
              : {}),
            noDataStyle: valores.noDataStyle as 'hatch' | 'neutral',
            onHiddenClassesChange: (ocultas) => registrar(`onHiddenClassesChange: [${ocultas.join(', ')}]`),
            onHiddenChange: (ocultas) => registrar(`onHiddenChange: [${ocultas.join(', ')}]`),
            onMarkClick: valores.onMarkClick ? () => undefined : undefined,
            regionLabels: valores.regionLabels as ChartMapProps['regionLabels'],
            showDataLabels: valores.showDataLabels as ChartMapProps['showDataLabels'],
            showShare: valores.showShare,
            showTableToggle: valores.showTableToggle,
            showTooltip: valores.showTooltip,
            smallRegionLabels: valores.smallRegionLabels as 'callout' | 'hidden',
            subtitle:
              valores.colorScale === 'sequential' ? `Total: ${moedaCompacta(totalDe(conjunto.data))}` : undefined,
            title: conjunto.title,
            valueLabel: conjunto.valueLabel,
          }}
          registrar={registrar}
        />
      </div>
    );
  },
  codigo: (valores) => {
    const conjunto = CONJUNTOS[valores.colorScale];
    const comMarcadores = valores.rotas || valores.markers || valores.colorScale === 'none';
    const escala = codigoDaEscala(
      valores.colorScale,
      valores.method,
      valores.count,
      valores.log,
      accentDa(valores.accent),
    );
    const atributos: Atributo[] = [
      ['title', conjunto.title],
      ['geometry', expr('malhaDasUfs')],
      ['featureNameKey', 'properties.nome'],
      ['data', conjunto.codigoDosDados ? expr(conjunto.codigoDosDados) : undefined],
      ['colorScale', escala && expr(escala)],
      ['accent', valores.colorScale === 'categorical' || comMarcadores ? accentDa(valores.accent) : undefined],
      ['valueLabel', valores.colorScale === 'none' ? undefined : conjunto.valueLabel],
      ['formatValue', conjunto.codigoDoFormato && expr(conjunto.codigoDoFormato)],
      [
        'subtitle',
        valores.colorScale === 'sequential' ? expr('`Total: ${formatCurrency(total, { compact: true })}`') : undefined,
      ],
      ['showShare', valores.showShare, false],
      ['noDataStyle', valores.noDataStyle, 'hatch'],
      ['regionLabels', valores.regionLabels, 'visible'],
      ['smallRegionLabels', valores.smallRegionLabels, 'callout'],
      ['showDataLabels', valores.showDataLabels, 'hidden'],
      ['markers', comMarcadores ? expr(valores.rotas ? 'centros' : 'clientesPorCidade') : undefined],
      ['markerValueLabel', comMarcadores ? (valores.rotas ? 'Pedidos' : 'Clientes') : undefined],
      ['flows', valores.rotas ? expr('rotas') : undefined],
      ['flowWidth', valores.rotas ? valores.flowWidth : undefined, 'value'],
      ['flowMinWidth', valores.rotas ? valores.flowMinWidth : undefined, 1.5],
      ['flowMaxWidth', valores.rotas ? valores.flowMaxWidth : undefined, 9],
      ['flowColor', valores.rotas ? valores.flowColor : undefined, 'series'],
      ['flowCurvature', valores.rotas ? valores.flowCurvature : undefined, 0.25],
      ['flowArrow', valores.rotas ? valores.flowArrow : undefined, 'end'],
      ['onFlowClick', valores.rotas ? expr('(rota) => abrirRota(rota.source, rota.target)') : undefined],
      ['focus', valores.focus === 'Brasil' ? undefined : expr(`ufsDo${valores.focus.replace('-', '')}`)],
      ['selectedRegion', valores.onMarkClick ? expr('selecionada') : undefined],
      [
        'onMarkClick',
        valores.onMarkClick ? expr("(marca) => marca.kind === 'region' && setSelecionada(marca.id)") : undefined,
      ],
      ['showTooltip', valores.showTooltip, true],
      ['showTableToggle', valores.showTableToggle, true],
      ['legend', valores.legend, 'bottom'],
      ['legendAlign', valores.legendAlign, 'center'],
      ['showLegend', valores.showLegend, 'visible'],
      ['height', valores.height, 440],
    ];

    return gerarJsx('ChartMap', atributos);
  },
  verificar: (valores) => {
    const verificacoes: Verificacao[] = [
      valores.onMarkClick
        ? {
            nivel: 'ok',
            titulo: 'Grupo nomeado',
            detalhe:
              'O desenho é role="group"; cada UF é um botão, com um único ponto de tabulação e setas entre elas.',
          }
        : {
            nivel: 'ok',
            titulo: 'Nome acessível',
            detalhe: 'O desenho é role="img" nomeado pelo título, com o resumo como descrição.',
          },
      valores.showTableToggle
        ? {
            nivel: 'ok',
            titulo: 'Leitura completa',
            detalhe: '"Ver como tabela" alcança DF, SE e AL, que o dedo não acerta no celular.',
          }
        : {
            nivel: 'atencao',
            titulo: 'Sem tabela',
            detalhe: 'Sem a visão em tabela, as UFs pequenas só se leem pelo ponteiro.',
          },
    ];

    if (valores.legend === 'none' && valores.colorScale !== 'none') {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Cor sem escala',
        detalhe: 'Sem legenda, o tom não se lê: o valor só aparece no balão e na tabela.',
      });
    }

    if (valores.colorScale === 'diverging') {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Sinal escrito',
        detalhe: 'Vermelho e verde se confundem na deuteranopia: o sinal está no balão, na legenda e na tabela.',
      });
    }

    if (valores.rotas && valores.flowColor === 'value' && !['categorical', 'none'].includes(valores.colorScale)) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Duas escalas de cor',
        detalhe: 'A rampa das rotas sobre regiões pintadas se confunde com a das regiões.',
      });
    }

    if (valores.showShare && (valores.colorScale === 'diverging' || valores.colorScale === 'classes')) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Parte de uma taxa',
        detalhe: 'showShare só faz sentido em grandeza somável; variação e cobertura não se somam.',
      });
    }

    if (valores.log && valores.colorScale !== 'sequential') {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Só na sequencial',
        detalhe: 'log vale para a escala sequencial.',
      });
    }

    return verificacoes;
  },
});

/* ---- Exemplos ------------------------------------------------------------------------------------------------------ */

const NORDESTE = ufsDa('Nordeste');

function Exemplo(props: Partial<ChartMapProps> & Pick<ChartMapProps, 'title'>) {
  return (
    <div style={{ width: '100%' }}>
      <ChartMap {...MALHA} height={400} {...props} />
    </div>
  );
}

/* ---- Municipios do Nordeste, carregados sob demanda ------------------------------------------------------------- */

interface MalhasDoNordeste {
  estados: ChartMapFeatureCollection;
  municipios: ChartMapFeatureCollection;
}

const UFS_DO_NORDESTE = ['MA', 'PI', 'CE', 'RN', 'PB', 'PE', 'AL', 'SE', 'BA'];
let malhasDoNordeste: Promise<MalhasDoNordeste> | undefined;

/** Como um produto faria: o arquivo chega por fetch, uma vez, e nao entra no bundle. */
function lerMalha(arquivo: string) {
  return fetch(`${import.meta.env.BASE_URL}dados-mapa/${arquivo}`).then((resposta) => {
    if (!resposta.ok) {
      throw new Error(`Não carregou ${arquivo}`);
    }

    return resposta.json() as Promise<ChartMapFeatureCollection>;
  });
}

function carregarMalhasDoNordeste() {
  malhasDoNordeste ??= Promise.all([lerMalha('estados.json'), lerMalha('municipios-nordeste.json')]).then(
    ([estados, municipios]) => ({
      estados,
      municipios,
    }),
  );

  return malhasDoNordeste;
}

const ufDa = (feicao: ChartMapFeature) => String(feicao.properties?.uf ?? '');
const numeroDe = (feicao: ChartMapFeature, campo: string) => Number(feicao.properties?.[campo] ?? 0);

function useMalhasDoNordeste() {
  const [malhas, setMalhas] = useState<MalhasDoNordeste | 'falhou' | null>(null);

  useEffect(() => {
    carregarMalhasDoNordeste().then(setMalhas, () => setMalhas('falhou'));
  }, []);

  return malhas;
}

function MalhaPendente({ falhou }: { falhou: boolean }) {
  return falhou ? (
    <p className="note">Não foi possível carregar a malha dos municípios.</p>
  ) : (
    <Skeleton height={440} shape="block" width="100%" />
  );
}

function MunicipiosDoNordeste() {
  const malhas = useMalhasDoNordeste();
  const [uf, setUf] = useState<string | null>(null);

  if (!malhas || malhas === 'falhou') {
    return <MalhaPendente falhou={malhas === 'falhou'} />;
  }

  // Descer e composicao: a pagina troca a geometria para os municipios da UF e deixa as demais como contexto.
  const municipios = malhas.municipios.features.filter((feicao) => !uf || ufDa(feicao) === uf);
  const contexto = malhas.estados.features.filter((feicao) =>
    uf ? ufDa(feicao) !== uf : !UFS_DO_NORDESTE.includes(ufDa(feicao)),
  );
  const somar = (campo: string) => municipios.reduce((soma, feicao) => soma + numeroDe(feicao, campo), 0);
  // Razao nao se soma: no conjunto, recalcula-se sobre os totais.
  const noConjunto = somar('vendas_brl') / somar('populacao');

  return (
    <div className="stack" style={{ width: '100%' }}>
      {uf && (
        <div>
          <Button onClick={() => setUf(null)} size="sm" variant="secondary">
            Voltar ao Nordeste
          </Button>
        </div>
      )}
      <ChartMap
        colorScale={{ count: 7, method: 'quantile', type: 'classes' }}
        data={municipios.map((feicao) => ({
          id: String(feicao.id),
          value: numeroDe(feicao, 'vendas_por_habitante_brl'),
        }))}
        featureLabelKey="properties.uf"
        featureNameKey="properties.nome"
        focus={municipios.map((feicao) => String(feicao.id))}
        formatValue={(valor) => formatCurrency(valor)}
        geometry={{ features: [...contexto, ...municipios] }}
        key={uf ?? 'nordeste'}
        onMarkClick={uf ? undefined : (marca) => marca.kind === 'region' && setUf(ufDa(marca.feature))}
        regionLabels="hidden"
        subtitle={`${formatNumber(municipios.length)} municípios · ${formatCurrency(noConjunto)} por habitante no conjunto`}
        title={uf ? `Vendas por habitante, municípios de ${uf}` : 'Vendas por habitante, municípios do Nordeste'}
        valueLabel="Vendas por habitante"
      />
    </div>
  );
}

function EstadosComMunicipios() {
  const malhas = useMalhasDoNordeste();

  if (!malhas || malhas === 'falhou') {
    return <MalhaPendente falhou={malhas === 'falhou'} />;
  }

  const estados = malhas.estados.features.filter((feicao) => UFS_DO_NORDESTE.includes(ufDa(feicao)));

  return (
    <ChartMap
      data={estados.map((feicao) => ({ id: String(feicao.id), value: numeroDe(feicao, 'vendas_brl') }))}
      featureLabelKey="properties.uf"
      featureNameKey="properties.nome"
      formatValue={moedaCompacta}
      geometry={{ features: estados }}
      height={440}
      showShare
      subdivisions={malhas.municipios}
      title="Vendas por UF do Nordeste"
      valueLabel="Vendas"
    />
  );
}

/* Malha das macrorregioes com os estados fundidos, gerada da MALHA_DAS_UFS: cada feicao e a regiao inteira. */
let malhaDasRegioes: Promise<ChartMapFeatureCollection> | undefined;

const VENDAS_POR_REGIAO = [
  { id: 'Norte', value: 4_200_000 },
  { id: 'Nordeste', value: 9_800_000 },
  { id: 'Centro-Oeste', value: 6_100_000 },
  { id: 'Sudeste', value: 21_400_000 },
  { id: 'Sul', value: 11_300_000 },
];

function RegioesComEstados() {
  const [regioes, setRegioes] = useState<ChartMapFeatureCollection | 'falhou' | null>(null);

  useEffect(() => {
    malhaDasRegioes ??= lerMalha('regioes.json');
    malhaDasRegioes.then(setRegioes, () => setRegioes('falhou'));
  }, []);

  if (!regioes || regioes === 'falhou') {
    return <MalhaPendente falhou={regioes === 'falhou'} />;
  }

  return (
    <ChartMap
      data={VENDAS_POR_REGIAO}
      featureNameKey="properties.nome"
      formatValue={moedaCompacta}
      geometry={regioes}
      height={440}
      subdivisions={MALHA_DAS_UFS}
      title="Vendas por região"
      valueLabel="Vendas"
    />
  );
}

const CODIGO_DA_LARGURA_DE_CELULAR = `<ChartMap
  title="Vendas por UF"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={vendasPorUf}
  valueLabel="Vendas"
  formatValue={(valor) => formatCurrency(valor, { compact: true })}
  legend="right"
/>`;

const CODIGO_DO_MAPA_SEM_DADOS = `<ChartMap
  title="Vendas por UF"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={[]}
/>`;

function Modos() {
  return (
    <div className="stack">
      <dl className="modes">
        <dt>
          <code>geometry</code>
        </dt>
        <dd>
          O Design System não embute fronteiras: o produto fornece o GeoJSON e responde pela licença dele. O dado casa
          com a feição pelo identificador lido em <code>featureIdKey</code>. Descer de nível é composição: o produto
          troca a geometria, e a documentação recomenda carregar um nível por vez.
        </dd>
        <dt>
          <code>colorScale</code>
        </dt>
        <dd>
          Sequencial, linear ou logarítmica; divergente em torno de um centro; classes por quantis, intervalos iguais ou
          limites fixos; categórica; ou nenhuma, para marcadores sobre fundo neutro. Com menos valores distintos que
          faixas, as faixas diminuem; com um valor só, uma cor e uma entrada na legenda. Mais escuro é maior, nos dois
          temas.
        </dd>
        <dt>
          <code>focusMarkers</code>
        </dt>
        <dd>
          Enquadra os marcadores de ids pedidos, de qualquer série, com margem do raio do maior e teto de 100 vezes a
          aproximação do mapa inteiro, maior que o de <code>focus</code> porque o alvo são pontos: um ponto só mostra a
          vizinhança, não o mapa todo ampliado. Diferente de <code>focus</code>, não cinzeia nada: as regiões seguem
          coloridas e interativas, e as que saem da área só ficam fora do desenho. Juntos, o enquadramento abraça as
          regiões de <code>focus</code> e os marcadores.
        </dd>
        <dt>Sem dado e dado sem região</dt>
        <dd>
          A região sem dado é hachurada e entra na legenda com a contagem. O dado cujo id não está na geometria some do
          desenho, e o componente avisa no console em desenvolvimento.
        </dd>
        <dt>
          <code>regionLabels</code> e <code>smallRegionLabels</code>
        </dt>
        <dd>
          O rótulo vai ao centro visual da maior parte da região e só entra se cabe inteiro, sem tocar outro. Sem espaço
          para o valor, fica a sigla; sem espaço nem para ela, vai para uma coluna junto ao desenho, com linha guia.
          Quando a coluna não comporta todos, como nos municípios, nenhum vai.
        </dd>
        <dt>
          <code>focus</code>
        </dt>
        <dd>
          Enquadra as regiões pedidas, com teto de aproximação: o DF sozinho não ocupa o palco. As demais ficam em
          cinza, como contexto, sem valor nem interação, e a escala e a posição contam só o recorte.
        </dd>
      </dl>
      <div className="subsection">
        <h3>Largura de celular</h3>
        <Demonstracao codigo={CODIGO_DA_LARGURA_DE_CELULAR}>
          <div style={{ maxWidth: 358 }}>
            <ChartMap
              {...MALHA}
              data={VENDAS}
              formatValue={moedaCompacta}
              legend="right"
              title="Vendas por UF"
              valueLabel="Vendas"
            />
          </div>
        </Demonstracao>
        <p className="note">Em 358px a legenda lateral desce para baixo e a altura encolhe até a proporção do país.</p>
      </div>
      <div className="subsection">
        <h3>Sem dados</h3>
        <Demonstracao codigo={CODIGO_DO_MAPA_SEM_DADOS}>
          <ChartMap {...MALHA} data={[]} title="Vendas por UF" />
        </Demonstracao>
        <p className="note">
          Sem valor em região alguma, o gráfico anuncia a ausência com <code>emptyMessage</code>.
        </p>
      </div>
    </div>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Decomposição por encaixe',
      descricao:
        'Arraste o canto da caixa. Sem espaço, o gráfico retira a legenda e a coluna de rótulos das regiões pequenas, e fica só o mapa, em vez de encolher tudo. A leitura continua pelo aria-label de cada marca e pela visão em tabela; o que se perde é o controle da legenda.',
      largo: true,
      Previa: DecomposicaoDoMap,
      codigo: `<div style={{ height: 240, overflow: 'hidden', resize: 'both' }}>
  <ChartMap height="fill" title="..." /* dados */ />
</div>`,
    },
    {
      largo: true,
      titulo: 'UF em escala sequencial',
      descricao:
        'Uma matiz do claro ao escuro, com o total do nível sob o título. Roraima e Amapá sem dado, em hachura.',
      Previa: () => (
        <Exemplo
          data={VENDAS}
          formatValue={moedaCompacta}
          showShare
          subtitle={`Total: ${moedaCompacta(totalDe(VENDAS))}`}
          title="Vendas por UF"
          valueLabel="Vendas"
        />
      ),
      codigo: `<ChartMap
  title="Vendas por UF"
  subtitle={\`Total: \${formatCurrency(total, { compact: true })}\`}
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={vendasPorUf}
  valueLabel="Vendas"
  formatValue={(valor) => formatCurrency(valor, { compact: true })}
  showShare
/>`,
    },
    {
      largo: true,
      titulo: 'Divergente em torno de zero',
      descricao:
        'Queda em perigo, alta em sucesso, domínio simétrico. O sinal está escrito no balão, na legenda e na tabela.',
      Previa: () => (
        <Exemplo
          colorScale={{ center: 0, type: 'diverging' }}
          data={VARIACAO}
          formatValue={formatarVariacao}
          title="Variação de vendas contra 2025"
          valueLabel="Variação"
        />
      ),
      codigo: `<ChartMap
  title="Variação de vendas contra 2025"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={variacaoPorUf}
  colorScale={{ type: 'diverging', center: 0 }}
  valueLabel="Variação"
  formatValue={formatarVariacao}
/>`,
    },
    {
      largo: true,
      titulo: 'Classes por limites fixos',
      descricao: 'Cada faixa da legenda conta as UFs, destaca as dela sob o ponteiro e as desliga no clique.',
      Previa: () => (
        <Exemplo
          colorScale={{ thresholds: [20, 40, 60, 80], type: 'classes' }}
          data={COBERTURA}
          formatValue={formatarCobertura}
          legend="right"
          title="Cobertura de atendimento"
          valueLabel="Municípios atendidos"
        />
      ),
      codigo: `<ChartMap
  title="Cobertura de atendimento"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={coberturaPorUf}
  colorScale={{ type: 'classes', thresholds: [20, 40, 60, 80] }}
  valueLabel="Municípios atendidos"
  formatValue={(valor) => formatPercent(valor / 100)}
  legend="right"
/>`,
    },
    {
      largo: true,
      titulo: 'Categórica por regional',
      descricao: 'A cor nomeia a regional, não mede nada; a legenda desliga cada uma pelo id. Sem rótulo de valor.',
      Previa: () => (
        <Exemplo
          colorScale={{ categories: CATEGORIAS_DAS_REGIONAIS, type: 'categorical' }}
          data={REGIONAL_POR_UF}
          legend="right"
          title="Regionais responsáveis"
          valueLabel="Regional"
        />
      ),
      codigo: `<ChartMap
  title="Regionais responsáveis"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={regionalPorUf}
  colorScale={{ type: 'categorical', categories: regionais }}
  valueLabel="Regional"
  legend="right"
/>`,
    },
    {
      largo: true,
      titulo: 'Marcadores por capital',
      descricao: 'Latitude e longitude sobre fundo neutro, com o raio pela raiz do valor: a área é proporcional.',
      Previa: () => (
        <Exemplo
          colorScale={{ type: 'none' }}
          markers={CAPITAIS}
          markerValueLabel="Clientes"
          regionLabels="hidden"
          title="Clientes por capital"
        />
      ),
      codigo: `<ChartMap
  title="Clientes por capital"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  colorScale={{ type: 'none' }}
  markers={[
    { id: 'diretos', label: 'Clientes diretos', points: capitais },
    { id: 'revenda', label: 'Clientes via revenda', points: cidadesDaRevenda },
  ]}
  markerValueLabel="Clientes"
  regionLabels="hidden"
/>`,
    },
    {
      largo: true,
      titulo: 'Foco nos marcadores',
      descricao:
        'O contorno é grande e os bairros ocupam um canto dele. focusMarkers aproxima o desenho do retângulo dos pontos, com margem do maior raio, e a região segue desenhada e interativa.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartMap
            colorScale={{ type: 'none' }}
            featureNameKey="properties.nome"
            focusMarkers={IDS_DOS_BAIRROS}
            geometry={AMAZONAS}
            height={400}
            markers={BAIRROS_DE_MANAUS}
            markerValueLabel="Clientes"
            regionLabels="hidden"
            title="Clientes por bairro de Manaus"
          />
        </div>
      ),
      codigo: `<ChartMap
  title="Clientes por bairro de Manaus"
  geometry={contornoDoAmazonas}
  featureNameKey="properties.nome"
  colorScale={{ type: 'none' }}
  markers={[{ id: 'bairros', label: 'Clientes por bairro', points: bairros }]}
  markerValueLabel="Clientes"
  focusMarkers={bairros.map((bairro) => bairro.id)}
  regionLabels="hidden"
/>`,
    },
    {
      largo: true,
      titulo: 'Marcadores esparsos com aglomerado',
      descricao:
        'Cinquenta e quatro clientes concentrados na capital paulista e cinco bem longe: no enquadramento do país o aglomerado vira uma mancha. Com zoomable, os botões, Ctrl ou ⌘ com a rolagem, a pinça com dois dedos, o arraste e as teclas + - 0 aproximam até separar os pontos, e o raio deles segue em pixels.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ChartMap
            colorScale={{ type: 'none' }}
            featureNameKey="properties.nome"
            geometry={MALHA_DAS_UFS}
            height={440}
            markers={CLIENTES_ESPARSOS}
            markerMaxSize={10}
            markerValueLabel="Pedidos"
            regionLabels="hidden"
            title="Clientes por localização"
            zoomable
          />
        </div>
      ),
      codigo: `<ChartMap
  title="Clientes por localização"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  colorScale={{ type: 'none' }}
  markers={[{ id: 'clientes', label: 'Clientes', points: clientes }]}
  markerValueLabel="Pedidos"
  markerMaxSize={10}
  regionLabels="hidden"
  zoomable
/>`,
    },
    {
      largo: true,
      titulo: 'Rotas de ida e volta',
      descricao:
        'flows liga marcadores pelos ids. A espessura mede o volume, a seta aponta o destino, e ida e volta curvam para lados opostos. Passar numa rota ou num centro realça o que está ligado.',
      Previa: () => (
        <Exemplo
          colorScale={{ type: 'none' }}
          markers={CENTROS}
          markerValueLabel="Pedidos"
          regionLabels="hidden"
          flows={ROTAS}
          showShare
          title="Volume entre centros"
        />
      ),
      codigo: `<ChartMap
  title="Volume entre centros"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  colorScale={{ type: 'none' }}
  markers={centros}
  flows={[
    { id: 'entregas', label: 'Entregas', links: [{ source: 'sao', target: 'rec', value: 1240 }] },
    { id: 'devolucoes', label: 'Devoluções', links: [{ source: 'rec', target: 'sao', value: 310 }] },
  ]}
  showShare
/>`,
    },
    {
      largo: true,
      titulo: 'Medida na cor das rotas',
      descricao:
        'flowColor="value" pinta as rotas pela rampa sequencial, com a rampa na legenda; com flowWidth="uniform", a espessura é a mesma em todas.',
      Previa: () => (
        <Exemplo
          colorScale={{ type: 'none' }}
          markers={CENTROS}
          markerValueLabel="Pedidos"
          regionLabels="hidden"
          flowColor="value"
          flows={ROTAS}
          flowWidth="uniform"
          title="Volume pela cor"
        />
      ),
      codigo: `<ChartMap
  title="Volume pela cor"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  colorScale={{ type: 'none' }}
  markers={centros}
  flows={rotas}
  flowColor="value"
  flowWidth="uniform"
/>`,
    },
    {
      largo: true,
      titulo: 'Rotas em linha reta',
      descricao:
        'Sem medida e com flowCurvature={0}: um traço único por ligação, sem seta, e a legenda sem chave de espessura.',
      Previa: () => (
        <Exemplo
          colorScale={{ type: 'none' }}
          markers={CENTROS}
          markerValueLabel="Pedidos"
          regionLabels="hidden"
          flowArrow="none"
          flowCurvature={0}
          flows={ROTAS_SEM_MEDIDA}
          title="Rotas atendidas"
        />
      ),
      codigo: `<ChartMap
  title="Rotas atendidas"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  colorScale={{ type: 'none' }}
  markers={centros}
  flows={[{ id: 'atendidas', label: 'Rotas atendidas', links: [{ source: 'sao', target: 'bsb' }] }]}
  flowArrow="none"
  flowCurvature={0}
/>`,
    },
    {
      largo: true,
      titulo: 'Rotas clicáveis',
      descricao:
        'Com onFlowClick, as rotas viram botões e entram no mesmo grupo de teclado do mapa: um Tab, setas pela posição, Enter ou Espaço para ativar.',
      Previa: RotasClicaveis,
      codigo: `<ChartMap
  title="Rotas por centro"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  colorScale={{ type: 'none' }}
  markers={centros}
  flows={rotas}
  onFlowClick={(rota) => abrirRota(rota.source, rota.target)}
/>`,
    },
    {
      largo: true,
      titulo: 'Municípios do Nordeste',
      descricao:
        'Os 1.794 municípios, carregados sob demanda, em sete quantis: a concentração nas capitais apagaria a escala linear. As outras UFs ficam como contexto. Clicar num município desce para a UF dele, e a página troca a geometria. Geografia, área e população: IBGE, referência 2025; vendas simuladas.',
      Previa: MunicipiosDoNordeste,
      codigo: `const [uf, setUf] = useState<string | null>(null);
const municipios = malhaDosMunicipios.features.filter((feicao) => !uf || feicao.properties.uf === uf);
const contexto = malhaDasUfs.features.filter((feicao) =>
  uf ? feicao.properties.uf !== uf : !ufsDoNordeste.includes(feicao.properties.uf),
);

<ChartMap
  title="Vendas por habitante, municípios do Nordeste"
  geometry={{ features: [...contexto, ...municipios] }}
  focus={municipios.map((feicao) => String(feicao.id))}
  featureNameKey="properties.nome"
  featureLabelKey="properties.uf"
  data={municipios.map((feicao) => ({ id: String(feicao.id), value: feicao.properties.vendas_por_habitante_brl }))}
  colorScale={{ type: 'classes', method: 'quantile', count: 7 }}
  valueLabel="Vendas por habitante"
  formatValue={(valor) => formatCurrency(valor)}
  regionLabels="hidden"
  onMarkClick={uf ? undefined : (marca) => marca.kind === 'region' && setUf(marca.feature.properties.uf)}
/>`,
    },
    {
      largo: true,
      titulo: 'Foco no Nordeste',
      descricao:
        'focus enquadra as nove UFs; o resto do país fica em cinza, como contexto, e a escala conta só o recorte.',
      Previa: () => (
        <Exemplo
          data={VENDAS}
          focus={NORDESTE}
          formatValue={moedaCompacta}
          showDataLabels="visible"
          showShare
          title="Vendas no Nordeste"
          valueLabel="Vendas"
        />
      ),
      codigo: `<ChartMap
  title="Vendas no Nordeste"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={vendasPorUf}
  focus={['MA', 'PI', 'CE', 'RN', 'PB', 'PE', 'AL', 'SE', 'BA']}
  valueLabel="Vendas"
  formatValue={(valor) => formatCurrency(valor, { compact: true })}
  showDataLabels="visible"
  showShare
/>`,
    },
    {
      largo: true,
      titulo: 'Regiões com as divisas dos estados',
      descricao:
        'A geometria traz cada macrorregião com os estados fundidos, e o valor, o balão, o clique e o rótulo são da região. subdivisions traça os estados por dentro, mais fino e esmaecido que a borda da região, sem sigla nem interação. Vendas simuladas.',
      Previa: RegioesComEstados,
      codigo: `<ChartMap
  title="Vendas por região"
  geometry={malhaDasRegioes}
  subdivisions={malhaDasUfs}
  featureNameKey="properties.nome"
  data={[
    { id: 'Norte', value: 4200000 },
    { id: 'Nordeste', value: 9800000 },
    { id: 'Centro-Oeste', value: 6100000 },
    { id: 'Sudeste', value: 21400000 },
    { id: 'Sul', value: 11300000 },
  ]}
  valueLabel="Vendas"
  formatValue={(valor) => formatCurrency(valor, { compact: true })}
/>`,
    },
    {
      largo: true,
      titulo: 'UFs com as divisas dos municípios',
      descricao:
        'Cada feição é a UF inteira, e o valor é dela. subdivisions traça os 1.794 municípios por dentro, mais fino e esmaecido que a borda da UF, sem interação nem entrada na tabela. Malhas carregadas sob demanda; vendas simuladas.',
      Previa: EstadosComMunicipios,
      codigo: `const estados = malhaDasUfs.features.filter((feicao) => ufsDoNordeste.includes(feicao.properties.uf));

<ChartMap
  title="Vendas por UF do Nordeste"
  geometry={{ features: estados }}
  subdivisions={malhaDosMunicipios}
  featureNameKey="properties.nome"
  featureLabelKey="properties.uf"
  data={estados.map((feicao) => ({ id: String(feicao.id), value: feicao.properties.vendas_brl }))}
  valueLabel="Vendas"
  formatValue={(valor) => formatCurrency(valor, { compact: true })}
  showShare
/>`,
    },
  ],
  faca: {
    Previa: () => (
      <Exemplo
        colorScale={{ method: 'quantile', type: 'classes' }}
        data={VENDAS}
        formatValue={moedaCompacta}
        height={300}
        legend="none"
        regionLabels="hidden"
        title="Vendas por UF, por quintis"
      />
    ),
    texto: 'Valor concentrado em poucas regiões, como vendas e densidade: quantis ou logarítmica distribuem a cor.',
    codigo: `<ChartMap
  title="Vendas por UF, por quintis"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={vendasPorUf}
  colorScale={{ type: 'classes', method: 'quantile' }}
  formatValue={(valor) => formatCurrency(valor, { compact: true })}
  regionLabels="hidden"
  legend="none"
  height={300}
/>`,
  },
  evite: {
    Previa: () => (
      <Exemplo
        colorScale={{ categories: CATEGORIAS_DAS_REGIONAIS, type: 'categorical' }}
        data={REGIONAL_POR_UF}
        height={300}
        legend="none"
        title="Regionais"
      />
    ),
    texto: 'Mapa sem legenda: a cor sozinha não diz o que a região é. A legenda nomeia a escala e é o controle dela.',
    codigo: `<ChartMap
  title="Regionais"
  geometry={malhaDasUfs}
  featureNameKey="properties.nome"
  data={regionalPorUf}
  colorScale={{ type: 'categorical', categories: regionais }}
  legend="none"
  height={300}
/>`,
  },
  Modos,
  teclado: [
    {
      teclas: ['Tab'],
      acao: 'Com onMarkClick, onFlowClick ou a seleção de região, entra no mapa por uma marca só: a selecionada, a última focada ou a primeira. Sem eles, o desenho não recebe foco.',
    },
    { teclas: ['←', '→', '↑', '↓'], acao: 'Marca vizinha naquela direção, pelo centro de cada uma.' },
    {
      teclas: ['Enter', 'Espaço'],
      acao: 'Dispara onMarkClick, ou onFlowClick na rota, e alterna a região escolhida; na legenda, liga e desliga a faixa ou a série.',
    },
    { teclas: ['Home', 'End'], acao: 'Numa rota, vai à de maior e à de menor medida.' },
  ],
  garantias: [
    {
      garantia: 'Toque',
      como: 'O primeiro toque fixa o realce e o balão; tocar na marca fixada ativa onMarkClick; tocar fora ou rolar solta. A rolagem da página não é afetada.',
      teste: 'toque.test.tsx',
    },
    {
      garantia: 'Decomposição por encaixe',
      como: 'Sem espaço, as partes saem na ordem da família e a leitura segue pelo aria-label das marcas.',
      teste: 'decomposicao.test.tsx',
    },
    {
      garantia: 'Nome acessível',
      como: (
        <>
          O desenho é <code>role=&quot;img&quot;</code> nomeado pelo <code>title</code>, com o resumo de maior, menor e
          sem dado como descrição; com clique, <code>role=&quot;group&quot;</code>.
        </>
      ),
      teste: 'ChartMap.test.tsx',
    },
    {
      garantia: 'Descrição da região',
      como: 'aria-label com nome, valor e posição: "São Paulo, R$ 1,8 bi, 1º de 25"; sem dado, diz "Sem dado".',
      teste: 'ChartMap.test.tsx',
    },
    {
      garantia: 'Teclado',
      como: 'Tabulação móvel, setas pela direção, Enter e Espaço, com o contorno do foco na cor primária.',
      teste: 'ChartMap.test.tsx',
    },
    {
      garantia: 'Visão em tabela',
      como: (
        <>
          Botão com <code>aria-pressed</code>; tabela nativa com busca sem acento e cabeçalhos que ordenam, com{' '}
          <code>aria-sort</code>.
        </>
      ),
      teste: 'ChartMap.test.tsx',
    },
    {
      garantia: 'Cor nunca sozinha',
      como: 'Valor, faixa e categoria estão no balão, no rótulo e na tabela; o rótulo tem o halo da superfície, no contraste de texto do tema.',
      teste: 'ChartMap.test.tsx',
    },
    {
      garantia: 'Escalas',
      como: 'Linear, logarítmica, divergente simétrica, quantis, intervalos iguais e limites fixos, com as faixas reduzidas a valores distintos.',
      teste: 'mapScales.test.ts',
    },
    {
      garantia: 'Rótulos',
      como: 'Centro visual da maior parte; cabe pelos quatro cantos, sem colisão; sigla sozinha; coluna com linha guia.',
      teste: 'mapLabels.test.ts',
    },
    {
      garantia: 'Número inválido',
      como: 'NaN e infinito são sem dado e não viram geometria.',
      teste: 'ChartMap.test.tsx',
    },
    {
      garantia: 'Rotas no teclado',
      como: 'Com onFlowClick, entram no mesmo grupo das marcas; Home e End vão à maior e à menor medida.',
      teste: 'ChartMap.flows.test.tsx',
    },
    {
      garantia: 'Rotas sem depender da cor',
      como: 'Cada rota diz origem, destino, série e medida no aria-label, e a tabela "Rotas" lista as visíveis.',
      teste: 'ChartMap.flows.test.tsx',
    },
  ],
  api: [
    { nome: 'title', tipo: 'string', descricao: 'Título visível e nome acessível do desenho.' },
    {
      nome: 'subtitle',
      tipo: 'string',
      descricao: 'Linha sob o título, como o total do nível. Razões se recalculam sobre os totais, no produto.',
    },
    {
      nome: 'geometry',
      tipo: 'ChartMapFeatureCollection',
      descricao:
        'Fronteiras em GeoJSON, do produto. Polígonos e multipolígonos; anel com menos de quatro posições é descartado, e o sentido da RFC 7946 é aceito.',
    },
    {
      nome: 'featureIdKey',
      tipo: 'string',
      padrao: "'id'",
      descricao: (
        <>
          Caminho do identificador na feição, como <code>properties.sigla</code>. É por ele que o dado casa.
        </>
      ),
    },
    {
      nome: 'featureNameKey',
      tipo: 'string',
      padrao: "'properties.name'",
      descricao: 'Caminho do nome no balão, na tabela e na descrição.',
    },
    {
      nome: 'featureLabelKey',
      tipo: 'string',
      padrao: 'o identificador',
      descricao: 'Caminho do texto curto do rótulo: a sigla na UF, o nome na região.',
    },
    {
      nome: 'data',
      tipo: 'readonly ChartMapRegionDatum[]',
      padrao: '[]',
      descricao: (
        <>
          <code>{'{ id, value?, category? }'}</code>. Feição sem item, ou com valor inválido, fica sem dado.
        </>
      ),
    },
    {
      nome: 'colorScale',
      tipo: 'ChartColorScale',
      padrao: "{ type: 'sequential' }",
      descricao: (
        <>
          <code>sequential</code> (com <code>log</code> e <code>domain</code>), <code>diverging</code> (com{' '}
          <code>center</code>), <code>classes</code> por <code>method</code> e <code>count</code> ou por{' '}
          <code>thresholds</code> e <code>labels</code>, <code>categorical</code> com <code>categories</code>, ou{' '}
          <code>none</code>. Na sequencial e nas classes, <code>color</code> troca o azul por outra cor, de que saem os
          tons: mais escuro é maior.
        </>
      ),
    },
    { nome: 'accent', tipo: 'string', descricao: 'Cor de tema que abre a paleta das categorias e dos marcadores.' },
    {
      nome: 'valueLabel',
      tipo: 'string',
      padrao: "'Valor'",
      descricao: 'Nome da medida no balão, na legenda e na tabela.',
    },
    {
      nome: 'formatValue',
      tipo: '(value: number) => string',
      padrao: 'formatNumber',
      descricao: 'Formato na legenda, nos rótulos, na descrição e na tabela.',
    },
    {
      nome: 'formatTooltipValue',
      tipo: '(value: number) => string',
      padrao: 'formatValue',
      descricao: 'Formato só do balão.',
    },
    {
      nome: 'formatPercent',
      tipo: '(ratio: number) => string',
      padrao: '1 casa',
      descricao: 'Formato da parte do total.',
    },
    {
      nome: 'showShare',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Parte do total no balão e na tabela. Só em grandeza somável.',
    },
    {
      nome: 'noDataLabel',
      tipo: 'string',
      padrao: "'Sem dado'",
      descricao: 'Texto da ausência na legenda, no balão e na tabela.',
    },
    {
      nome: 'noDataStyle',
      tipo: "'hatch' | 'neutral'",
      padrao: "'hatch'",
      descricao: 'Hachura ou cinza liso para a região sem dado.',
    },
    {
      nome: 'regionLabels',
      tipo: "'visible' | 'onHover' | 'hidden'",
      padrao: "'visible'",
      descricao: 'Rótulo da região: sempre, só sob o ponteiro ou o foco, ou nunca.',
    },
    {
      nome: 'smallRegionLabels',
      tipo: "'callout' | 'hidden'",
      padrao: "'callout'",
      descricao: 'O rótulo que não cabe vai para a coluna com linha guia, ou some.',
    },
    {
      nome: 'showDataLabels',
      tipo: "'visible' | 'onHover' | 'hidden'",
      padrao: "'hidden'",
      descricao: 'Valor abaixo da sigla, onde couber.',
    },
    {
      nome: 'markers',
      tipo: 'readonly ChartMapMarkerSeries[]',
      descricao: (
        <>
          <code>{'{ id, label, points, color?, intent? }'}</code>, com{' '}
          <code>{'{ id, label, latitude, longitude, value }'}</code> por ponto.
        </>
      ),
    },
    { nome: 'markerValueLabel', tipo: 'string', padrao: "'Valor'", descricao: 'Nome da medida dos marcadores.' },
    {
      nome: 'markerMaxSize',
      tipo: 'number',
      padrao: '20',
      descricao: 'Raio máximo em px; o raio cresce pela raiz do valor.',
    },
    {
      nome: 'markerMinSize',
      tipo: 'number',
      padrao: '3',
      descricao: 'Raio mínimo em px, para o marcador pequeno continuar alcançável.',
    },
    {
      nome: 'hidden',
      tipo: 'readonly string[]',
      descricao: 'Categorias, séries de marcadores e séries de rotas desligadas, pelo id, no modo controlado.',
    },
    { nome: 'defaultHidden', tipo: 'readonly string[]', descricao: 'As desligadas de início, no modo não controlado.' },
    {
      nome: 'onHiddenChange',
      tipo: '(hidden: readonly string[]) => void',
      descricao: 'Clique na legenda de categoria ou de série.',
    },
    {
      nome: 'hiddenClasses',
      tipo: 'readonly number[]',
      descricao: 'Faixas desligadas, pelo índice, no modo controlado.',
    },
    {
      nome: 'defaultHiddenClasses',
      tipo: 'readonly number[]',
      descricao: 'As desligadas de início, no modo não controlado.',
    },
    {
      nome: 'onHiddenClassesChange',
      tipo: '(hidden: readonly number[]) => void',
      descricao: 'Clique numa faixa da legenda.',
    },
    {
      nome: 'subdivisions',
      tipo: 'ChartMapFeatureCollection',
      descricao:
        'Contorno por dentro das regiões, como as divisas das UFs numa visão por macrorregião. Mesma projeção da geometria; traço fino, sem preenchimento, rótulo nem interação, fora da tabela e da legenda. A borda da região segue por cima.',
    },
    {
      nome: 'focus',
      tipo: 'readonly string[]',
      descricao: 'Ids que o enquadramento abraça, com teto de aproximação; o resto fica como contexto.',
    },
    {
      nome: 'focusMarkers',
      tipo: 'readonly string[]',
      descricao:
        'Ids de marcador que o enquadramento abraça, com margem do maior raio e teto de 100 vezes a aproximação do mapa inteiro. As regiões seguem desenhadas e interativas; com focus, o enquadramento abraça as regiões e esses marcadores.',
    },
    {
      nome: 'zoomable',
      tipo: 'boolean',
      padrao: 'false',
      descricao: (
        <>
          Liga zoom e arraste, sobre a projeção do mapa. Botões Aproximar, Afastar e Voltar ao enquadramento (saem
          abaixo de 200px); Ctrl ou ⌘ com a rolagem, ancorado no cursor; arraste com o botão pressionado; dois dedos
          aproximam e arrastam, e um dedo segue rolando a página; no teclado, <code>+</code>, <code>-</code>,{' '}
          <code>0</code> e Shift com as setas. A área do mapa passa a usar <code>touch-action: pan-x pan-y</code>. A
          marca focada por teclado fora da vista leva a vista até ela.
        </>
      ),
    },
    {
      nome: 'view',
      tipo: 'ChartMapView',
      descricao: (
        <>
          <code>{'{ center: [longitude, latitude], scale }'}</code>, no modo controlado. <code>scale</code> 1 é o
          enquadramento inicial (o de <code>focus</code> e <code>focusMarkers</code>), no mínimo; o máximo é 100 vezes o
          mapa inteiro.
        </>
      ),
    },
    {
      nome: 'defaultView',
      tipo: 'ChartMapView',
      descricao: 'A vista de início, no modo não controlado. Sem ela, o enquadramento inicial.',
    },
    {
      nome: 'onViewChange',
      tipo: '(view: ChartMapView) => void',
      descricao: 'A vista nova, a cada aproximação, afastamento ou arraste.',
    },
    {
      nome: 'clickableMarks',
      tipo: "readonly ('region' | 'marker')[]",
      padrao: "['region', 'marker']",
      descricao: (
        <>
          Espécies que viram botão e avisam <code>onMarkClick</code>. As demais seguem como desenho, fora do Tab.
        </>
      ),
    },
    { nome: 'selectedRegion', tipo: 'string | null', descricao: 'Região com contorno de seleção, no modo controlado.' },
    {
      nome: 'defaultSelectedRegion',
      tipo: 'string | null',
      descricao: 'Região escolhida de início, no modo não controlado. Com ela, as regiões viram botões.',
    },
    {
      nome: 'onSelectedRegionChange',
      tipo: '(id: string | null) => void',
      descricao: 'O clique escolhe a região, ou desfaz a escolha na já escolhida. Com ela, as regiões viram botões.',
    },
    {
      nome: 'onMarkClick',
      tipo: '(mark: ChartMapMark) => void',
      descricao: (
        <>
          Clique, Enter ou Espaço na região ou no marcador; <code>mark.kind</code> os distingue:{' '}
          <code>{"{ kind: 'region', id, name, value, category, feature }"}</code> ou{' '}
          <code>{"{ kind: 'marker', id, series, value }"}</code>. Com ele, as regiões e os marcadores viram botões.
        </>
      ),
    },
    {
      nome: 'onHover',
      tipo: '(mark: ChartMapMark | null) => void',
      descricao:
        'Região ou marcador sob o ponteiro ou o foco, ou null ao sair, para painéis vizinhos. Quem só quer o id da região lê mark.id.',
    },
    {
      nome: 'showTooltip',
      tipo: 'boolean',
      padrao: 'true',
      descricao: 'Balão: valor, faixa, parte do total e posição; no marcador, cidade, série e valor.',
    },
    {
      nome: 'legend',
      tipo: "'top' | 'bottom' | 'right' | 'none'",
      padrao: "'bottom'",
      descricao: "Abaixo de 640px, 'right' cai para 'bottom'.",
    },
    {
      nome: 'showLegend',
      tipo: "'visible' | 'hidden' | 'onHover'",
      padrao: "'visible'",
      descricao:
        'Quando a legenda aparece. Escondida, não reserva lugar: o desenho o ocupa. Em onHover, revela com o ponteiro ou o foco no gráfico, sem mudar a altura da figura. legend="none" vence.',
    },
    {
      nome: 'legendAlign',
      tipo: "'left' | 'center' | 'right'",
      padrao: "'center'",
      descricao: 'Apoio da legenda horizontal.',
    },
    {
      nome: 'height',
      tipo: "number | 'fill'",
      padrao: '440',
      descricao: 'Altura máxima, ou a do contêiner. A largura estreita encolhe a altura até a proporção da geometria.',
    },
    {
      nome: 'showTableToggle',
      tipo: 'boolean',
      padrao: 'true',
      descricao: 'Botão "Ver como tabela". Sem a prop, vale o do ChartsProvider. Com a tabela aberta, a legenda sai.',
    },
    { nome: 'emptyMessage', tipo: 'string', padrao: "'Sem dados'", descricao: 'Quando nenhuma região tem valor.' },
    {
      nome: 'palette',
      tipo: 'ChartPalette',
      descricao: (
        <>
          Lista de cores em rotação, ou <code>{'{ base }'}</code>, que gera os tons. Vence o <code>accent</code>.
        </>
      ),
    },
    {
      nome: 'flows',
      tipo: 'readonly ChartMapFlowSeries[]',
      descricao: (
        <>
          Rotas entre marcadores, pelos ids: <code>{'{ id, label, links, color?, intent? }'}</code>, com{' '}
          <code>{'{ source, target, value? }'}</code> por ligação. Até cerca de 100 rotas.
        </>
      ),
    },
    {
      nome: 'flowWidth',
      tipo: "'value' | 'uniform'",
      padrao: "'value'",
      descricao: 'Espessura linear pela medida, ou a mesma em todas.',
    },
    { nome: 'flowMinWidth', tipo: 'number', padrao: '1.5', descricao: 'Piso da espessura, em px.' },
    { nome: 'flowMaxWidth', tipo: 'number', padrao: '9', descricao: 'Espessura da rota de maior medida, em px.' },
    {
      nome: 'flowColor',
      tipo: "'series' | 'source' | 'target' | 'value'",
      padrao: "'series'",
      descricao:
        'Cor da série, do marcador de origem ou de destino, ou a rampa sequencial pela medida. A rampa não vai junto com regiões pintadas.',
    },
    { nome: 'flowCurvature', tipo: 'number', padrao: '0.25', descricao: 'De 0, reta, a 1.' },
    {
      nome: 'flowArrow',
      tipo: "'end' | 'middle' | 'none'",
      padrao: "'end'",
      descricao: 'Seta no destino, no meio da rota ou nenhuma.',
    },
    {
      nome: 'flowValueLabel',
      tipo: 'string',
      padrao: "'Volume'",
      descricao: 'Nome da medida das rotas na legenda, no balão e na tabela.',
    },
    {
      nome: 'onFlowClick',
      tipo: '(flow: ChartMapFlowEvent) => void',
      descricao: 'Clique, Enter ou Espaço na rota: { series, source, target, value }. Com ele, as rotas viram botões.',
    },
    {
      nome: 'onFlowHover',
      tipo: '(flow: ChartMapFlowEvent | null) => void',
      descricao: 'Rota sob o ponteiro ou o foco, ou null ao sair. As rotas não chegam a onHover nem a onMarkClick.',
    },
  ],
};
