import { widestLabel, type LabelFont } from './measureText';
import { axisTitleRoom, CHART_EDGE_GAP, CHART_LABEL_OFFSET } from './spacing';
import { linearScale, ticksFor, type NumericRange } from '../scales';

export type AxisLabelRotation = 0 | 45 | 90;
export type AxisLabelAngle = AxisLabelRotation | 'auto';

/**
 * Como o eixo se mostra. `onHover` nao reserva a calha: o desenho ocupa o espaco
 * todo e, depois de um instante com o ponteiro sobre o grafico, encolhe para o
 * eixo entrar; `hidden` dispensa o eixo de vez.
 */
export type AxisVisibility = 'visible' | 'hidden' | 'onHover';

/** Como pontos e rotulos de valor se mostram. `onHover` mostra os da serie sob o ponteiro, e so eles. */
export type MarkVisibility = 'visible' | 'hidden' | 'onHover';

/** Se a marca da serie aparece: sempre, nunca, ou so com a serie sob o ponteiro. */
export function markShown(visibility: MarkVisibility, seriesFocused: boolean) {
  return visibility === 'visible' || (visibility === 'onHover' && seriesFocused);
}

export type AxisPosition = 'bottom' | 'top';

/** Altura do desenho: um numero fixa, `fill` entrega a decisao ao contêiner. */
export type ChartHeight = number | 'fill';

export interface ResolvedHeight {
  fillHeight: boolean;
  value: number;
}

/**
 * Altura efetiva do desenho. Com `fill`, ela vem da medida do contêiner, o que
 * permite ao grafico ocupar a celula de um painel sem que ninguem repita a
 * medida em JavaScript.
 */
export function chartHeight(height: ChartHeight, measured: number): ResolvedHeight {
  return { fillHeight: height === 'fill', value: height === 'fill' ? measured : height };
}

export interface ChartMargins {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

export interface ChartPlot {
  height: number;
  width: number;
}

/** Titulos dos eixos, pelo lugar na tela: `x` no eixo das categorias de baixo, `y` no da esquerda. So a presenca importa aqui. */
export interface AxisTitles {
  x?: string;
  y?: string;
  yRight?: string;
}

export interface CartesianLayoutOptions {
  axisTitles?: AxisTitles;
  /**
   * As categorias de baixo ficam em escala de banda, com o rotulo no centro de cada faixa: o primeiro e o ultimo
   * rotulo ficam a meia faixa da borda, e so o que passa dessa meia faixa pede folga lateral.
   */
  bottomBand?: boolean;
  bottomLabels: readonly string[];
  font: LabelFont;
  height: number;
  labelAngle: AxisLabelAngle;
  leftLabels: readonly string[];
  /** Os eixos `onHover` estao a vista e ocupam a calha. */
  revealed?: boolean;
  rightLabels: readonly string[];
  /** Espaco minimo a direita do desenho, para o que passa da ponta dele, como o rotulo de dado de uma barra horizontal. */
  rightRoom?: number;
  topRoom: number;
  width: number;
  xAxis: AxisVisibility;
  xAxisPosition?: AxisPosition;
  yAxis: AxisVisibility;
  yAxisRight: AxisVisibility;
}

export interface CartesianLayout {
  margins: ChartMargins;
  plot: ChartPlot;
  rotation: AxisLabelRotation;
}

/** Se o eixo ocupa a calha agora: o `onHover` so enquanto revelado. */
function ocupa(visibility: AxisVisibility, revealed: boolean) {
  return visibility === 'visible' || (visibility === 'onHover' && revealed);
}

/** O titulo acompanha o eixo `onHover`: surge e some com ele. Nos outros modos, fica sempre. */
function comTitulo(title: string | undefined, visibility: AxisVisibility, revealed: boolean) {
  return Boolean(title) && (visibility !== 'onHover' || revealed);
}

function calha(ocupada: boolean, labels: readonly string[], font: LabelFont) {
  return ocupada ? widestLabel(labels, font) + CHART_LABEL_OFFSET : 0;
}

/**
 * Angulo dos rotulos do eixo de baixo. Em zero grau, dois rotulos vizinhos nao
 * podem se tocar. Girados, o que precisa caber e a distancia perpendicular
 * entre duas linhas de base vizinhas, que vale o passo vezes o seno do angulo.
 */
export function bottomLabelRotation(labels: readonly string[], font: LabelFont, step: number): AxisLabelRotation {
  if (labels.length === 0 || step <= 0) {
    return 0;
  }

  if (widestLabel(labels, font) + CHART_LABEL_OFFSET <= step) {
    return 0;
  }

  return step * Math.SQRT1_2 >= font.lineHeight ? 45 : 90;
}

/** Altura que os rotulos de baixo ocupam, que e a caixa do texto ja girado. */
function alturaDosRotulos(labels: readonly string[], font: LabelFont, rotation: AxisLabelRotation, ocupada: boolean) {
  if (!ocupada) {
    return 0;
  }

  if (rotation === 0) {
    return font.lineHeight + CHART_LABEL_OFFSET;
  }

  const radianos = (rotation * Math.PI) / 180;
  const caixa = widestLabel(labels, font) * Math.sin(radianos) + font.lineHeight * Math.cos(radianos);

  return caixa + CHART_LABEL_OFFSET;
}

/**
 * O que a metade do rotulo mais largo passa da meia faixa da banda nas pontas. A faixa sai da largura util, que
 * encolhe com a propria folga: a conta se repete ate assentar, o que leva poucas voltas.
 */
function excedenteDaBanda(
  meioRotulo: number,
  larguraUtil: number,
  categorias: number,
  esquerda: number,
  direita: number,
) {
  if (categorias === 0 || meioRotulo === 0) {
    return 0;
  }

  let excedente = 0;

  for (let volta = 0; volta < 4; volta += 1) {
    const extra = Math.max(excedente - esquerda, 0) + Math.max(excedente - direita, 0);
    const faixa = Math.max(larguraUtil - extra, 0) / categorias;
    excedente = Math.max(meioRotulo - faixa / 2, 0);
  }

  return excedente;
}

/**
 * Margens derivadas do conteudo, e nao de constantes. A ordem resolve sozinha a
 * dependencia entre elas: as calhas laterais definem a largura util, a largura
 * util define o passo entre categorias, o passo define o angulo dos rotulos e o
 * angulo define a altura que eles ocupam embaixo.
 */
export function cartesianLayout({
  axisTitles = {},
  bottomBand = false,
  bottomLabels,
  font,
  height,
  labelAngle,
  leftLabels,
  revealed = false,
  rightLabels,
  rightRoom = 0,
  topRoom,
  width,
  xAxis,
  xAxisPosition = 'bottom',
  yAxis,
  yAxisRight,
}: CartesianLayoutOptions): CartesianLayout {
  const embaixo = ocupa(xAxis, revealed);
  const meioRotulo = embaixo ? widestLabel(bottomLabels, font) / 2 : 0;

  const left = Math.max(calha(ocupa(yAxis, revealed), leftLabels, font), CHART_EDGE_GAP);
  const right = Math.max(calha(ocupa(yAxisRight, revealed), rightLabels, font), CHART_EDGE_GAP, rightRoom);
  const salaX = comTitulo(axisTitles.x, xAxis, revealed) ? axisTitleRoom(font) : 0;
  const salaY = comTitulo(axisTitles.y, yAxis, revealed) ? axisTitleRoom(font) : 0;
  const salaYDireita = comTitulo(axisTitles.yRight, yAxisRight, revealed) ? axisTitleRoom(font) : 0;
  const plotWidth = Math.max(width - left - right - salaY - salaYDireita, 0);

  const rotation =
    labelAngle === 'auto'
      ? bottomLabelRotation(bottomLabels, font, plotWidth / Math.max(bottomLabels.length, 1))
      : labelAngle;

  // Sem rotacao o rotulo das pontas transborda meia largura para cada lado; a
  // folga so precisa cobrir o que a calha lateral ainda nao cobre. Na banda, o
  // rotulo ja fica a meia faixa da borda, e a folga e so o excedente.
  const bordaDaPonta = bottomBand
    ? excedenteDaBanda(meioRotulo, plotWidth, bottomLabels.length, left, right)
    : meioRotulo;
  const bordaLateral = rotation === 0 ? bordaDaPonta : 0;
  const rotulos = alturaDosRotulos(bottomLabels, font, rotation, embaixo);
  const emCima = xAxisPosition === 'top';
  const girados = emCima && embaixo && rotation !== 0;
  const bordaDosGirados = girados ? widestLabel(bottomLabels, font) * Math.cos((rotation * Math.PI) / 180) : 0;
  const margins: ChartMargins = {
    bottom: emCima ? 0 : rotulos + salaX,
    left: Math.max(left, bordaLateral) + salaY,
    right: Math.max(right, bordaLateral, bordaDosGirados) + salaYDireita,
    top: Math.max(topRoom, emCima ? rotulos : 0, CHART_EDGE_GAP) + (emCima ? salaX : 0),
  };

  return {
    margins,
    plot: {
      width: Math.max(width - margins.left - margins.right, 0),
      height: Math.max(height - margins.top - margins.bottom, 0),
    },
    rotation,
  };
}

/**
 * Rotulos de valor usados apenas para medir a calha do eixo, antes de a area de
 * desenho existir. Eles saem da altura total em vez da altura util, o que pode
 * render uma marca a mais ou a menos: a largura do rotulo mais largo nao muda
 * por isso, e e so ela que a medida precisa.
 */
export function valueLabelsFor(
  domain: NumericRange,
  length: number,
  format: (value: number) => string,
  minTickStep?: number,
) {
  const escala = linearScale({ domain, range: [length, 0] });

  return ticksFor(escala, length, undefined, minTickStep).map(format);
}
