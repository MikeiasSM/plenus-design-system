import type { ChartLegendEntry, ChartLegendPosition } from './ChartLegend';
import { centerTextRadius } from './centerText';
import { CHART_MIN_RING, legendRoom, plotRoom, useFit } from './decomposition';
import type { LabelFont } from './measureText';
import type { LegendReveal } from './useLegendReveal';
import { ringDiameter } from './spacing';

/** Partes da forma radial que saem quando o diametro nao chega ao minimo: a legenda, depois o texto do centro. */
export type RingPart = 'legend' | 'centerText';

export interface RingFitOptions {
  /** Valor escrito no centro, e que fatia do raio o furo ocupa. Sem texto, a forma so perde a legenda. */
  center?: { innerShare: number; value: string };
  font: LabelFont;
  fillHeight: boolean;
  height: number;
  legend: readonly ChartLegendEntry[];
  legendPosition: ChartLegendPosition;
  /** Legenda `onHover`: o desenho de altura fixa chega já somado a ela. */
  reveal?: LegendReveal;
  width: number;
}

/** O que sai de `ChartPie`, `ChartDonut` e `ChartRadial` abaixo do espaco que a forma pede: a legenda e o texto do centro. */
export function useRingFit({
  center,
  fillHeight,
  font,
  height,
  legend,
  legendPosition,
  reveal,
  width,
}: RingFitOptions) {
  const measured = width > 0 && height > 0;
  const estimate = legendRoom(legend, legendPosition, font, width, fillHeight);
  const room = reveal ? reveal.room(estimate, width) : estimate;
  const base = height - (reveal?.extraHeight ?? 0);
  // Ao lado, a area da forma tem a medida dela, e nao o que a legenda deixa: a conta parte da largura do corpo.
  const bodyWidth = room.width > 0 ? (reveal?.bodyWidth ?? 0) : 0;
  const order: readonly RingPart[] = measured ? (center ? ['legend', 'centerText'] : ['legend']) : [];

  return useFit(
    order,
    (parts, legendShare) => {
      const kept = !parts.has('legend');
      const area = plotRoom({ height: base, width }, room, legendShare, kept);

      if (kept && bodyWidth > 0) {
        area.width = Math.min(width, bodyWidth - room.width);
      }

      const diameter = ringDiameter(area.width, area.height);
      const textFits =
        !center ||
        parts.has('centerText') ||
        centerTextRadius(center.value, font) <= (diameter / 2) * center.innerShare;

      // O texto que nao cabe zera a altura: tirar o texto e o que devolve a area, sem mexer no diametro.
      return { height: textFits ? diameter : 0, width: diameter };
    },
    { height: CHART_MIN_RING, width: CHART_MIN_RING },
    undefined,
    reveal?.progress,
  );
}
