import { useEffect, useRef, useState } from 'react';
import {
  cartesianLayout,
  type AxisVisibility,
  type CartesianLayoutOptions,
  type ChartMargins,
  type ChartPlot,
} from './cartesianLayout';
import type { ChartLegendEntry, ChartLegendPosition } from './ChartLegend';
import { CHART_MIN_PLOT, legendRoom, plotRoom, useFit } from './decomposition';
import type { LegendReveal } from './useLegendReveal';
import { useTweenedNumbers } from './useTweenedNumbers';

/** Ponteiro parado sobre o grafico ate os eixos `onHover` entrarem: so atravessar o grafico nao o faz encolher. */
const ATRASO_DA_REVELACAO = 600;
const DURACAO_DA_REVELACAO = 240;

/** O grafico com legenda mostra a partir de duas entradas. */
const MIN_LEGEND_ENTRIES = 2;

export interface AxisReveal {
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  revealed: boolean;
}

export type CartesianAxisSide = 'x' | 'y' | 'yRight';

/**
 * Partes que o grafico cartesiano retira quando a area nao cabe, na ordem: a legenda, os titulos dos eixos, os
 * rotulos de cada eixo de valor, os eixos e, por ultimo, tudo o que acompanha o traco — grade, pontos e rotulos de dado.
 */
export type CartesianPart = 'legend' | 'titles' | `labels:${CartesianAxisSide}` | 'axes' | 'detail';

export interface CartesianDecomposition {
  fillHeight: boolean;
  legend?: readonly ChartLegendEntry[];
  /** O que a legenda tira da area, quando ela nao e a lista de series e o grafico ja sabe a medida dela. */
  legendRoom?: ChartPlot;
  /** Menor area de marcas que cabe, quando o dado pede menos que o padrao, como a matriz de poucas linhas. */
  minPlot?: ChartPlot;
  legendPosition: ChartLegendPosition;
  /** Legenda `onHover`: o desenho de altura fixa chega já somado a ela. */
  reveal?: LegendReveal;
  /** Os eixos de valor, na ordem em que perdem os rotulos. No `ChartCombo`, o direito primeiro. */
  valueAxes: readonly CartesianAxisSide[];
}

export type CartesianLayoutInput = Omit<CartesianLayoutOptions, 'revealed'> & { decomposition: CartesianDecomposition };

function interpolar(de: ChartMargins, ate: ChartMargins, fator: number): ChartMargins {
  return {
    bottom: de.bottom + (ate.bottom - de.bottom) * fator,
    left: de.left + (ate.left - de.left) * fator,
    right: de.right + (ate.right - de.right) * fator,
    top: de.top + (ate.top - de.top) * fator,
  };
}

function withoutParts(options: Omit<CartesianLayoutOptions, 'revealed'>, removed: ReadonlySet<CartesianPart>) {
  const visibility = (side: CartesianAxisSide, current: AxisVisibility): AxisVisibility =>
    removed.has('axes') || removed.has(`labels:${side}`) ? 'hidden' : current;

  return {
    ...options,
    axisTitles: removed.has('titles') ? {} : options.axisTitles,
    rightRoom: removed.has('detail') ? 0 : options.rightRoom,
    topRoom: removed.has('detail') ? 0 : options.topRoom,
    xAxis: visibility('x', options.xAxis),
    yAxis: visibility('y', options.yAxis),
    yAxisRight: visibility('yRight', options.yAxisRight),
  };
}

/**
 * Layout cartesiano com os eixos `onHover` e a decomposicao por encaixe. Sem eixos revelados, o desenho ocupa o
 * espaco todo; revelados, ele encolhe ate as calhas, numa transicao so. Dado ou tamanho que mudam reposicionam na
 * hora: o que anima e a revelacao. Quando a area dos tracos fica menor que o minimo, as partes saem na ordem de
 * `CartesianPart`, e o grafico recebe em `removed` o que ja saiu.
 */
export function useCartesianLayout({ decomposition, ...options }: CartesianLayoutInput) {
  const dinamico = [options.xAxis, options.yAxis, options.yAxisRight].includes('onHover');
  const [revelado, setRevelado] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const revealed = dinamico && revelado;
  const [progresso = 0] = useTweenedNumbers([revealed ? 1 : 0], { duration: DURACAO_DA_REVELACAO });

  useEffect(() => () => clearTimeout(relogio.current), []);

  const measured = options.width > 0 && options.height > 0;
  const { reveal } = decomposition;
  const estimate =
    decomposition.legendRoom ??
    legendRoom(
      decomposition.legend,
      decomposition.legendPosition,
      options.font,
      options.width,
      decomposition.fillHeight,
      MIN_LEGEND_ENTRIES,
    );
  const legend = reveal ? reveal.room(estimate, options.width) : estimate;
  const base = options.height - (reveal?.extraHeight ?? 0);
  const order: readonly CartesianPart[] = measured
    ? ['legend', 'titles', ...decomposition.valueAxes.map((side) => `labels:${side}` as const), 'axes']
    : [];
  const removed = useFit(
    order,
    (parts, legendShare) => {
      const room = plotRoom({ height: base, width: options.width }, legend, legendShare, !parts.has('legend'));

      return cartesianLayout({ ...withoutParts(options, parts), ...room, revealed: false }).plot;
    },
    decomposition.minPlot ?? CHART_MIN_PLOT,
    measured ? 'detail' : undefined,
    reveal?.progress,
  );

  const effective = withoutParts(options, removed);

  /** Margens e rotacao numa das pontas da legenda, ja com os eixos revelados ou nao. */
  function layoutAt(room: ChartPlot) {
    const recolhido = cartesianLayout({ ...effective, ...room, revealed: false });
    const aberto = dinamico ? cartesianLayout({ ...effective, ...room, revealed: true }) : recolhido;

    return {
      margins: interpolar(recolhido.margins, aberto.margins, progresso),
      rotation: (revealed ? aberto : recolhido).rotation,
    };
  }

  // Com a legenda em passagem, as margens caminham entre o layout com ela escondida e o com ela à vista.
  const swing = reveal?.active && !removed.has('legend') && reveal.size ? reveal.size : null;
  let layout = layoutAt({ height: options.height, width: options.width });

  if (swing && reveal) {
    const lateral = decomposition.legendPosition === 'left' || decomposition.legendPosition === 'right';
    const taken = { height: lateral ? 0 : swing.height + swing.gap, width: lateral ? swing.width + swing.gap : 0 };
    const hidden = {
      height: options.height + reveal.progress * taken.height,
      width: options.width + reveal.progress * taken.width,
    };
    const without = layoutAt(hidden);
    const withLegend = layoutAt({ height: hidden.height - taken.height, width: hidden.width - taken.width });

    layout = {
      margins: interpolar(without.margins, withLegend.margins, reveal.progress),
      rotation: (reveal.target === 1 ? withLegend : without).rotation,
    };
  }

  const { margins } = layout;

  const axisReveal: AxisReveal = {
    onPointerEnter: () => {
      if (dinamico) {
        clearTimeout(relogio.current);
        relogio.current = setTimeout(() => setRevelado(true), ATRASO_DA_REVELACAO);
      }
    },
    onPointerLeave: () => {
      clearTimeout(relogio.current);
      setRevelado(false);
    },
    revealed,
  };

  return {
    axisReveal,
    margins,
    plot: {
      height: Math.max(options.height - margins.top - margins.bottom, 0),
      width: Math.max(options.width - margins.left - margins.right, 0),
    },
    removed,
    rotation: layout.rotation,
  };
}
