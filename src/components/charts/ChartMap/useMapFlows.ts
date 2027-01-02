import type { GeoProjection } from 'd3-geo';
import { useEffect, useMemo } from 'react';
import { isDevelopment } from '../core';
import { resolveSeriesColors, type ChartPalette, type SeriesAppearance } from '../palette';
import { rampColor, SEQUENTIAL_TOKENS } from '../scales/colorScale';
import {
  flowGeometry,
  flowLanes,
  flowPosition,
  flowRoutes,
  flowScale,
  flowStrokeWidth,
  type ChartMapFlowSeries,
  type FlowGeometry,
  type FlowRoute,
} from './mapFlows';

/** Do azul da rampa até a cor do texto: a maior medida é a mais visível sobre o mapa nos dois temas. */
export const FLOW_RAMP = [0, 20, 40, 60, 80].map(
  (share) => `color-mix(in oklab, var(--pl-color-text) ${share}%, ${SEQUENTIAL_TOKENS[3]})`,
);

const NO_FLOWS: readonly ChartMapFlowSeries[] = [];

export interface FlowMarkerPoint {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  value: number;
}

export interface FlowMarkerSeries extends SeriesAppearance {
  id: string;
  points: readonly FlowMarkerPoint[];
}

export interface MapFlow extends FlowRoute {
  color: string;
  seriesId: string;
  seriesLabel: string;
  sourceKey: string;
  sourceLabel: string;
  sourcePoint: FlowMarkerPoint;
  targetKey: string;
  targetLabel: string;
  targetPoint: FlowMarkerPoint;
  width: number;
}

export interface DrawnFlow extends MapFlow, FlowGeometry {}

interface MapFlowsOptions {
  accent?: string;
  arrow: 'end' | 'middle' | 'none';
  colorMode: 'series' | 'source' | 'target' | 'value';
  curvature: number;
  flows?: readonly ChartMapFlowSeries[];
  isHidden: (id: string) => boolean;
  markerColors: readonly string[];
  markers?: readonly FlowMarkerSeries[];
  maxWidth: number;
  minWidth: number;
  palette?: ChartPalette;
  projection?: GeoProjection;
  radiusOf: (value: number) => number;
  title: string;
  validPoints: ReadonlySet<FlowMarkerPoint>;
  widthMode: 'value' | 'uniform';
}

/** As rotas visíveis e o traçado delas na vista atual. A escala considera todas as válidas, visíveis ou não. */
export function useMapFlows({
  accent,
  arrow,
  colorMode,
  curvature,
  flows: flowsProp,
  isHidden,
  markerColors,
  markers,
  maxWidth,
  minWidth,
  palette,
  projection,
  radiusOf,
  title,
  validPoints,
  widthMode,
}: MapFlowsOptions) {
  const flows = flowsProp ?? NO_FLOWS;
  // As rotas continuam a rotação das cores depois dos marcadores.
  const seriesColors = useMemo(
    () => resolveSeriesColors([...(markers ?? []), ...flows], { accent, palette }).slice(markers?.length ?? 0),
    [accent, flows, markers, palette],
  );
  const { missing, routes } = useMemo(
    () => flowRoutes(flows, new Set([...validPoints].map((point) => point.id))),
    [flows, validPoints],
  );
  const scale = useMemo(() => flowScale(routes), [routes]);

  const missingKey = missing.join(', ');
  useEffect(() => {
    if (missingKey && isDevelopment()) {
      console.warn(`ChartMap "${title}": rota(s) com id sem marcador, fora do desenho: ${missingKey}.`);
    }
  }, [missingKey, title]);

  const visible = useMemo((): MapFlow[] => {
    const ends = new Map<string, { color: number; key: string; point: FlowMarkerPoint }>();
    (markers ?? []).forEach((series, seriesIndex) => {
      if (isHidden(series.id)) {
        return;
      }

      series.points.forEach((point, pointIndex) => {
        if (validPoints.has(point) && !ends.has(point.id)) {
          ends.set(point.id, { color: seriesIndex, key: `marker:${seriesIndex}:${pointIndex}`, point });
        }
      });
    });

    return routes.flatMap((route) => {
      const series = flows[route.seriesIndex];
      const source = ends.get(route.source);
      const target = ends.get(route.target);

      if (isHidden(series.id) || !source || !target) {
        return [];
      }

      const color =
        colorMode === 'source'
          ? markerColors[source.color]
          : colorMode === 'target'
            ? markerColors[target.color]
            : colorMode === 'value'
              ? route.value === null
                ? 'var(--pl-chart-neutral)'
                : rampColor(FLOW_RAMP, flowPosition(route.value, scale))
              : seriesColors[route.seriesIndex];

      return [
        {
          ...route,
          color,
          seriesId: series.id,
          seriesLabel: series.label,
          sourceKey: source.key,
          sourceLabel: source.point.label,
          sourcePoint: source.point,
          targetKey: target.key,
          targetLabel: target.point.label,
          targetPoint: target.point,
          width: flowStrokeWidth(route.value, scale, widthMode, minWidth, maxWidth),
        },
      ];
    });
  }, [
    colorMode,
    flows,
    isHidden,
    markerColors,
    markers,
    maxWidth,
    minWidth,
    routes,
    scale,
    seriesColors,
    validPoints,
    widthMode,
  ]);

  const drawn = useMemo((): DrawnFlow[] => {
    if (!projection) {
      return [];
    }

    const lanes = flowLanes(visible, curvature, maxWidth);
    const endOf = (point: FlowMarkerPoint) => {
      const [x, y] = projection([point.longitude, point.latitude]) ?? [Number.NaN, Number.NaN];
      return { radius: radiusOf(point.value), x, y };
    };

    return (
      visible
        .flatMap((flow, index) => {
          const geometry = flowGeometry(endOf(flow.sourcePoint), endOf(flow.targetPoint), {
            ...lanes[index],
            arrow,
            width: flow.width,
          });

          return geometry ? [{ ...flow, ...geometry }] : [];
        })
        // As largas por baixo, para não cobrirem as finas.
        .sort((a, b) => b.width - a.width)
    );
  }, [arrow, curvature, maxWidth, projection, radiusOf, visible]);

  const total = useMemo(() => visible.reduce((sum, flow) => sum + (flow.value ?? 0), 0), [visible]);

  return { drawn, scale, seriesColors, total, visible };
}
