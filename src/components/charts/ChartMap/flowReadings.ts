import { sum } from 'd3-array';
import type { ChartTooltipProps, ChartTooltipRow } from '../ChartTooltip';
import type { DrawnFlow, MapFlow } from './useMapFlows';

/** As rotas em destaque: a própria rota, ou as ligadas ao marcador; e os marcadores das pontas delas. */
export function linkedFlows(flows: readonly DrawnFlow[], flowKey: string | null, markerKey: string | null) {
  const own = flows.find((flow) => flow.key === flowKey);
  const linked = own ? [own] : flows.filter((flow) => flow.sourceKey === markerKey || flow.targetKey === markerKey);

  return {
    ends: new Set(linked.flatMap((flow) => [flow.sourceKey, flow.targetKey])),
    key: linked.map((flow) => flow.key).join(' '),
  };
}

/** A rota de maior medida, ou a de menor. Sem medida, conta como a menor. */
export function edgeFlow(flows: readonly DrawnFlow[], largest: boolean) {
  const ordered = [...flows].sort((a, b) => (b.value ?? -1) - (a.value ?? -1));

  return ordered.at(largest ? 0 : -1)?.key;
}

interface FlowTooltipOptions {
  formatPercent: (ratio: number) => string;
  formatTooltipValue: (value: number) => string;
  hasValues: boolean;
  noDataLabel: string;
  showShare: boolean;
  total: number;
  valueLabel: string;
}

/** Balão da rota: origem e destino, a medida, a parte do total e a volta na mesma série. */
export function flowTooltip(
  flow: MapFlow,
  flows: readonly MapFlow[],
  options: FlowTooltipOptions,
): Omit<ChartTooltipProps, 'children'> {
  const rows: ChartTooltipRow[] = [];
  const reverse = flows.flatMap((other) =>
    other.seriesIndex === flow.seriesIndex && other.source === flow.target && other.target === flow.source
      ? (other.value ?? [])
      : [],
  );

  if (flow.value !== null) {
    rows.push({ color: flow.color, label: options.valueLabel, values: [flow.value] });

    if (options.showShare && options.total > 0) {
      rows.push({ format: options.formatPercent, label: '% do total', values: [flow.value / options.total] });
    }
  } else if (options.hasValues) {
    rows.push({ label: options.noDataLabel, values: [] });
  } else {
    rows.push({ color: flow.color, label: flow.seriesLabel, values: [] });
  }

  if (reverse.length > 0) {
    rows.push({ label: 'No sentido contrário', values: [sum(reverse)] });
  }

  return {
    columns: [{ format: options.formatTooltipValue }],
    computed: 'none',
    rows,
    subtitle: flow.seriesLabel,
    title: `${flow.sourceLabel} → ${flow.targetLabel}`,
  };
}
