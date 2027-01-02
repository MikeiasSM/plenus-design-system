import { useId, useRef, useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import { Button } from '../../actions/Button';
import { ButtonIcon } from '../../actions/ButtonIcon';
import { Menu } from '../../overlays/Menu';
import {
  ChartLegend,
  type ChartLegendAlign,
  type ChartLegendEntry,
  type ChartLegendPosition,
  type ChartLegendProps,
  type ChartLegendSwatch,
} from './ChartLegend';
import { EmptyState } from '../../feedback/EmptyState';
import { ChartTooltip, type ChartTooltipProps } from '../ChartTooltip/ChartTooltip';
import { IconChartBar, IconMore } from '../../icons';
import { exportChart, type ChartExportFormat } from './exportChart';
import { TABLE_TOGGLE_MIN_WIDTH } from './decomposition';
import { useShowTableToggle } from '../ChartsProvider';
import { useChartMetrics } from './useChartMetrics';
import { useTouchPin } from './useTouchPin';
import { LegendSlot } from './LegendSlot';
import type { LegendReveal } from './useLegendReveal';
import type { ChartAnchorPoint } from './useMarkNavigation';
import styles from './Chart.module.css';

export interface ChartRootProps extends Omit<ComponentPropsWithRef<'figure'>, 'children' | 'title'> {
  /** Titulo so para o leitor de tela, quando o conteiner ja o mostra. */
  hideTitle?: boolean;
}

/** Cabecalho de cartao dos graficos que usam a moldura comum: subtitulo e menu de exportacao. */
export interface ChartCardProps {
  /**
   * Poe no canto do cabecalho o menu "Opcoes do grafico", com "Baixar PNG" e "Baixar SVG". O arquivo leva o titulo,
   * o subtitulo e a legenda, sempre no tema claro e com fundo branco.
   */
  exportable?: boolean;
  /** Linha abaixo do titulo, como o periodo do dado. Entra tambem no arquivo exportado. */
  subtitle?: string;
}

export function chartRoot(
  { className, hideTitle = false, ...props }: ChartRootProps,
  classNames: { figure: string; title: string },
  reveal: LegendReveal['figureProps'] = {},
) {
  const handlers = Object.fromEntries(
    (Object.keys(reveal) as (keyof LegendReveal['figureProps'])[]).map((name) => [
      name,
      (event: never) => {
        (props[name] as ((event: never) => void) | undefined)?.(event);
        (reveal[name] as ((event: never) => void) | undefined)?.(event);
      },
    ]),
  );

  return {
    figureProps: { ...props, ...handlers, className: [classNames.figure, className].filter(Boolean).join(' ') },
    titleClassName: hideTitle ? styles.titleHidden : classNames.title,
  };
}

export interface ChartFrameProps {
  /** `group` quando as marcas sao controles, percorridos pelo teclado; `img` quando o desenho e uma leitura so. */
  canvasRole?: 'img' | 'group';
  /** Marcas do grafico, em coordenadas da area de desenho. */
  children: ReactNode;
  /** Controles e visão geral, depois do corpo e da legenda. Só com o desenho medido e com dados. */
  footer?: ReactNode;
  /** Região viva ou outro texto só para o leitor de tela. */
  status?: ReactNode;
  /** Recorte desenhado; quando muda, o toque fixado numa marca se solta. */
  resetKey?: string;
  /** Invólucro do desenho, como a área que recebe os gestos de zoom. Sai com o desenho, na visão em tabela. */
  wrapDrawing?: (drawing: ReactNode) => ReactNode;
  /**
   * Leva a origem das marcas para o centro da area, de modo que o filho
   * raciocine em raio e angulo em vez de converter coordenadas.
   */
  centerOrigin?: boolean;
  containerRef: (node: HTMLElement | null) => void;
  empty: boolean;
  emptyMessage: string;
  fillHeight: boolean;
  height: number;
  legend?: readonly ChartLegendEntry[];
  legendAlign?: ChartLegendAlign;
  /** Legenda propria do grafico, no lugar da lista de series, como a de uma escala de cor. */
  legendContent?: ReactNode;
  legendPosition: ChartLegendPosition;
  /** Legenda `onHover`, vinda de `useLegendReveal`. */
  legendReveal?: LegendReveal;
  /** Complemento do nome acessivel do desenho, depois do titulo, como as referencias que ele traz. */
  nameDetail?: string;
  /** A partir de quantas entradas a legenda aparece. */
  minLegendEntries?: number;
  /** Entrada da legenda sob o ponteiro ou o foco, com onde ancorar o balao; `null` ao sair. */
  onHighlightSeries?: ChartLegendProps['onHighlight'];
  /** Ponteiro entrando e saindo da area de desenho, para quem revela os eixos `onHover`. */
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  onToggleSeries?: (label: string) => void;
  root?: ChartRootProps & ChartCardProps;
  /** Largura da area da forma ao lado da legenda, quando ela pede mais que a altura, como a dos rotulos externos. */
  shapeWidth?: number;
  swatch?: ChartLegendSwatch;
  /** Leitura medida a medida, no lugar do desenho, pelo botao "Ver como tabela". */
  table?: ReactNode;
  /** `false` tira o botao "Ver como tabela" e deixa so o desenho; sem a prop, vale o do `ChartsProvider`. */
  showTableToggle?: boolean;
  title: string;
  /** O balao do que esta sob o ponteiro, montado pelo grafico. Sem linhas, nao aparece. */
  tooltip?: Omit<ChartTooltipProps, 'children'>;
  /** Centro da marca em foco pelo teclado, onde o balao se fixa. */
  tooltipAnchor?: ChartTooltipProps['anchor'];
  width: number;
}

/**
 * Moldura de qualquer grafico: titulo, area de desenho, estado vazio e legenda.
 * O que muda entre as familias e o que se desenha dentro dela — eixos, aneis ou
 * a area inteira —, e nao o cerco, que era o mesmo repetido tres vezes.
 */
export function ChartFrame({
  canvasRole = 'img',
  children,
  centerOrigin = false,
  containerRef,
  empty,
  emptyMessage,
  fillHeight,
  footer,
  height,
  legend,
  legendAlign,
  legendContent,
  legendPosition,
  legendReveal,
  minLegendEntries = 1,
  nameDetail,
  onHighlightSeries,
  onPointerEnter,
  onPointerLeave,
  onToggleSeries,
  root = {},
  shapeWidth,
  showTableToggle: showTableToggleProp,
  resetKey,
  status,
  swatch = 'square',
  table,
  title,
  tooltip,
  tooltipAnchor,
  width,
  wrapDrawing,
}: ChartFrameProps) {
  const showTableToggle = useShowTableToggle(showTableToggleProp);
  const tituloId = useId();
  const detalheId = useId();
  const cabecalho = useRef<HTMLElement>(null);
  const [emTabela, setEmTabela] = useState(false);
  const toque = useTouchPin(resetKey);
  // Sobre a legenda, o balao segue o ponteiro, como sobre o desenho; a ancora da marca fica para o teclado.
  const [ponteiroNaLegenda, setPonteiroNaLegenda] = useState<ChartAnchorPoint | null>(null);
  // O botao divide a linha com o titulo: vale a largura do corpo, que a legenda ao lado nao estreita como a do desenho.
  const corpo = useChartMetrics();
  const alternavel =
    table !== undefined && showTableToggle && !empty && (corpo.width === 0 || corpo.width >= TABLE_TOGGLE_MIN_WIDTH);
  const { exportable = false, subtitle, ...raiz } = root;
  const { figureProps, titleClassName } = chartRoot(
    raiz,
    { figure: fillHeight ? `${styles.figure} ${styles.figureFill}` : styles.figure, title: styles.title },
    legendReveal?.figureProps,
  );
  const lateral = legendPosition === 'left' || legendPosition === 'right';
  const plotDaForma = centerOrigin && lateral;
  const mostraTabela = alternavel && emTabela;
  // A tabela mostra o dado inteiro: a legenda, que filtra so o desenho, sai com ele.
  const legenda =
    !mostraTabela &&
    legendPosition !== 'none' &&
    (legendContent ??
      (legend !== undefined && legend.length >= minLegendEntries && (
        <ChartLegend
          align={legendAlign}
          entries={legend}
          onHighlight={onHighlightSeries}
          onPointerAt={onHighlightSeries && setPonteiroNaLegenda}
          onToggle={onToggleSeries}
          position={legendPosition}
          swatch={swatch}
        />
      )));

  const legendaNoLugar = legendReveal && legenda ? <LegendSlot reveal={legendReveal}>{legenda}</LegendSlot> : legenda;

  const desenho = (
    <svg
      aria-labelledby={nameDetail ? `${tituloId} ${detalheId}` : tituloId}
      className={styles.canvas}
      data-chart-canvas=""
      height={height}
      role={canvasRole}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
    >
      {centerOrigin ? <g transform={`translate(${width / 2} ${height / 2})`}>{children}</g> : children}
    </svg>
  );

  const desenhado = wrapDrawing ? wrapDrawing(desenho) : desenho;

  const botaoDaTabela = alternavel && (
    <Button
      aria-pressed={emTabela}
      className={styles.tableToggle}
      onClick={() => setEmTabela((atual) => !atual)}
      size="sm"
      variant="secondary"
    >
      Ver como tabela
    </Button>
  );

  function exportar(format: ChartExportFormat) {
    const figura = cabecalho.current?.closest('figure');

    if (figura) {
      exportChart(figura, { format }).catch((erro: unknown) => console.error(erro));
    }
  }

  const opcoes = `Opções do gráfico ${title}`;
  // Na tabela nao ha desenho para levar ao arquivo.
  const semDesenho = empty || mostraTabela;

  return (
    <figure {...figureProps}>
      {exportable || subtitle ? (
        <figcaption className={styles.header} ref={cabecalho}>
          <span className={styles.heading}>
            <span className={titleClassName} data-chart-title="" id={tituloId}>
              {title}
            </span>
            {subtitle && (
              <span className={styles.subtitle} data-chart-subtitle="">
                {subtitle}
              </span>
            )}
          </span>
          {(botaoDaTabela || exportable) && (
            <span className={styles.actions}>
              {botaoDaTabela}
              {exportable && (
                <Menu
                  items={[
                    { disabled: semDesenho, key: 'png', label: 'Baixar PNG', onSelect: () => exportar('png') },
                    { disabled: semDesenho, key: 'svg', label: 'Baixar SVG', onSelect: () => exportar('svg') },
                  ]}
                  label={opcoes}
                >
                  <ButtonIcon icon={<IconMore size={14} />} label={opcoes} size="sm" variant="ghost" />
                </Menu>
              )}
            </span>
          )}
        </figcaption>
      ) : alternavel ? (
        <figcaption className={styles.header}>
          <span className={titleClassName} data-chart-title="" id={tituloId}>
            {title}
          </span>
          <Button
            aria-pressed={emTabela}
            className={styles.tableToggle}
            onClick={() => setEmTabela((atual) => !atual)}
            size="sm"
            variant="secondary"
          >
            Ver como tabela
          </Button>
        </figcaption>
      ) : (
        <figcaption className={titleClassName} data-chart-title="" id={tituloId}>
          {title}
        </figcaption>
      )}

      <div className={`${styles.body} ${lateral ? styles.bodyRow : styles.bodyColumn}`} ref={corpo.ref}>
        {(legendPosition === 'top' || legendPosition === 'left') && legendaNoLugar}

        <div
          className={[styles.plot, fillHeight && styles.plotFill, plotDaForma && styles.plotShape]
            .filter(Boolean)
            .join(' ')}
          {...toque.props}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          ref={containerRef}
          style={
            fillHeight
              ? plotDaForma && shapeWidth && height > 0
                ? { aspectRatio: shapeWidth / height }
                : undefined
              : { minHeight: height, flexBasis: plotDaForma ? (shapeWidth ?? height) : undefined }
          }
        >
          {/* Sem medida ainda — SSR, aba escondida, contêiner recolhido — o
              desenho espera. Anunciar ausencia de dados ali seria mentira: eles
              estao la, e o que falta e largura. */}
          {empty ? (
            <div className={styles.empty}>
              <EmptyState icon={<IconChartBar />} size="sm" title={emptyMessage} />
            </div>
          ) : mostraTabela ? (
            table
          ) : width === 0 || height === 0 ? null : tooltip ? (
            <ChartTooltip anchor={ponteiroNaLegenda ?? tooltipAnchor} {...tooltip}>
              {desenhado}
            </ChartTooltip>
          ) : (
            desenhado
          )}
        </div>

        {(legendPosition === 'bottom' || legendPosition === 'right') && legendaNoLugar}
      </div>

      {!empty && width > 0 && footer}
      {status}

      {nameDetail && (
        <span hidden id={detalheId}>
          {nameDetail}
        </span>
      )}
    </figure>
  );
}
