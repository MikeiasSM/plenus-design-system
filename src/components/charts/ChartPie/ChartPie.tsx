import {
  ChartTable,
  shareTable,
  ChartFrame,
  arcCentroid,
  arcPath,
  chartHeight,
  measureLabel,
  ringDiameter,
  sliceTooltip,
  useChartMetrics,
  useLegendReveal,
  useRingFit,
  useSliceRing,
  type ChartHeight,
  type ChartHoverDetails,
  type ChartLegendAlign,
  type ChartLegendPosition,
  type MarkVisibility,
  type ChartCardProps,
  type ChartRootProps,
  type ChartSlice,
} from '../core';
import { textColorOn, type ChartPalette } from '../palette';
import { formatNumber } from '../../../utils/formatters';
import styles from './ChartPie.module.css';

export type { ChartSlice as ChartPieSlice };

export interface ChartPieProps extends Omit<ChartRootProps, 'hidden'>, ChartCardProps {
  accent?: string;
  /** Fatias ocultas de inicio, enquanto o produto nao controla `hidden`. */
  defaultHidden?: readonly string[];
  emptyMessage?: string;
  formatPercent?: (ratio: number) => string;
  /** Formato dos valores no balao. Sem ele, vale o `formatValue`: o eixo pode sair compacto e o balao, exato. */
  formatTooltipValue?: (value: number) => string;
  formatValue?: (value: number) => string;
  height?: ChartHeight;
  /** Rotulos das fatias desligadas pela legenda (controlado). Substitui o `hidden` nativo da figure. */
  hidden?: readonly string[];
  legend?: ChartLegendPosition;
  legendAlign?: ChartLegendAlign;
  /** Rotulos ocultos, a cada alternancia da legenda. */
  onHiddenChange?: (hidden: readonly string[]) => void;
  /**
   * Fatia sob o ponteiro, o foco ou a entrada da legenda, ja agrupada, ou `null` ao sair. Da legenda, que nao
   * tem ponteiro, vem o segundo argumento: a cor desenhada e o ponto onde ancorar o `ChartTooltip`.
   */
  onHover?: (slice: ChartSlice | null, details?: ChartHoverDetails) => void;
  /** Torna as fatias botoes, percorridas pelas setas. Recebe a fatia ja agrupada. */
  onMarkClick?: (slice: ChartSlice) => void;
  /** Rotulo da fatia que reune as pequenas. `Outros` por padrao. */
  otherLabel?: string;
  /** Cores das series sem cor propria: lista em rotacao ou `{ base }`, que gera os tons. Vence o `accent`. */
  palette?: ChartPalette;
  showDataLabels?: boolean;
  showLegendValues?: boolean;
  /**
   * Quando a legenda aparece; o lado é de `legend`, e `legend="none"` a esconde sempre. O padrão é `visible`. Em
   * `onHover`, com o ponteiro ou o foco no gráfico, e sempre à vista no toque; sem ela, o desenho ocupa o lugar.
   */
  showLegend?: MarkVisibility;
  /** Botao "Ver como tabela". Sem a prop, vale o do `ChartsProvider`, ligado por padrao. */
  showTableToggle?: boolean;
  /** Balao com a fatia sob o ponteiro, o valor e a parte do total. Desligue para montar o proprio `ChartTooltip`. */
  showTooltip?: boolean;
  /** Raio dos cantos de cada fatia. Sem valor, o token de raio pequeno. */
  sliceRadius?: number;
  slices: readonly ChartSlice[];
  /** Fracao do total abaixo da qual a fatia entra no agrupamento, 0,02 por padrao. A regra e o `groupSmallSlices`. */
  smallSliceThreshold?: number;
  title: string;
}

export function ChartPie({
  accent,
  defaultHidden,
  emptyMessage = 'Sem dados no período',
  formatPercent = (fracao) => `${Math.round(fracao * 100)}%`,
  formatTooltipValue,
  formatValue = formatNumber,
  height = 260,
  hidden,
  legend = 'bottom',
  legendAlign,
  onHiddenChange,
  onHover,
  onMarkClick,
  otherLabel,
  palette,
  showDataLabels = false,
  showLegendValues = false,
  showLegend = 'visible',
  showTableToggle,
  showTooltip = true,
  sliceRadius,
  slices,
  smallSliceThreshold,
  title,
  ...root
}: ChartPieProps) {
  const { font, height: alturaMedida, radius: raioDoCanto, ref, width } = useChartMetrics();
  const { fillHeight, value: alturaBase } = chartHeight(height, alturaMedida);
  const revelacao = useLegendReveal({
    fillHeight,
    hasLegend: slices.length > 0,
    position: legend,
    showLegend,
  });
  const alturaDoDesenho = alturaBase + revelacao.extraHeight;

  const anel = useSliceRing({
    accent,
    palette,
    defaultHidden,
    hidden,
    onHiddenChange,
    onHover,
    onMarkClick,
    otherLabel,
    slices,
    smallSliceThreshold,
  });

  const entradasDaLegenda = anel.slices.map((fatia, indice) => ({
    active: anel.focused === indice,
    color: anel.colors[indice],
    hidden: anel.isHidden(fatia.label),
    label: fatia.label,
    value: showLegendValues ? formatPercent(anel.ratioOf(indice)) : undefined,
  }));
  const removed = useRingFit({
    fillHeight,
    font,
    height: alturaDoDesenho,
    legend: entradasDaLegenda,
    legendPosition: revelacao.position,
    reveal: revelacao,
    width,
  });

  const raio = ringDiameter(width, alturaDoDesenho) / 2;
  const canto = sliceRadius ?? raioDoCanto;

  const destaqueDe = (indice: number) =>
    anel.focused === null || anel.focused === indice ? styles.slice : `${styles.slice} ${styles.sliceDim}`;

  return (
    <ChartFrame
      canvasRole={anel.marks.interactive ? 'group' : 'img'}
      centerOrigin
      containerRef={ref}
      empty={anel.slices.length === 0 || slices.every((fatia) => !(fatia.value > 0))}
      emptyMessage={emptyMessage}
      fillHeight={fillHeight}
      height={alturaDoDesenho}
      legend={entradasDaLegenda}
      legendAlign={legendAlign}
      legendPosition={removed.has('legend') ? 'none' : revelacao.position}
      legendReveal={revelacao}
      onHighlightSeries={anel.highlight}
      onToggleSeries={anel.toggle}
      root={root}
      showTableToggle={showTableToggle}
      table={<ChartTable {...shareTable(anel.slices, formatValue, formatPercent)} title={title} />}
      swatch="dot"
      title={title}
      tooltip={
        showTooltip
          ? sliceTooltip({
              colors: anel.colors,
              formatPercent,
              formatValue: formatTooltipValue ?? formatValue,
              index: anel.focused,
              slices: anel.slices,
              total: anel.total,
            })
          : undefined
      }
      tooltipAnchor={anel.marks.tooltipAnchor}
      width={width}
    >
      <g {...anel.marks.groupProps}>
        {anel.slices.map((fatia, indice) => (
          <path
            {...anel.marks.markProps({ column: indice, row: 0 }, destaqueDe(indice))}
            aria-label={`${fatia.label}: ${formatValue(Math.max(fatia.value, 0))} (${formatPercent(anel.ratioOf(indice))})`}
            d={arcPath({ ...anel.angles[indice], cornerRadius: canto, innerRadius: 0, outerRadius: raio })}
            fill={anel.colors[indice]}
            key={indice}
            onMouseEnter={() => anel.focus(indice)}
            onMouseLeave={() => anel.release(indice)}
          />
        ))}
      </g>

      {showDataLabels &&
        anel.slices.map((fatia, indice) => {
          const rotulo = formatPercent(anel.ratioOf(indice));
          const [x, y] = arcCentroid({ ...anel.angles[indice], innerRadius: 0, outerRadius: raio });
          const angulo = anel.angles[indice].endAngle - anel.angles[indice].startAngle;

          // O rotulo so entra quando a fatia o comporta. Ate meia volta a
          // largura disponivel e a corda no centro do arco; dali em diante a
          // corda volta a encolher, e quem manda e o raio.
          const disponivel = angulo >= Math.PI ? raio : 2 * (raio / 2) * Math.sin(angulo / 2);

          if (anel.isHidden(fatia.label) || measureLabel(rotulo, font) > disponivel) {
            return null;
          }

          return (
            <text
              className={styles.sliceLabel}
              dominantBaseline="middle"
              fill={textColorOn(anel.colors[indice])}
              key={indice}
              textAnchor="middle"
              x={x}
              y={y}
            >
              {rotulo}
            </text>
          );
        })}
    </ChartFrame>
  );
}
