import type { PointerEvent, SyntheticEvent } from 'react';
import type { ChartAnchorPoint } from './useMarkNavigation';
import { blockRepeatedPress } from '../../../utils/press/press';
import styles from './Chart.module.css';
import { thinScrollbar } from '../../../utils/scrollbar/scrollbar';
import { referenceToneClass, type ChartReferenceTone } from './references';

export type ChartLegendPosition = 'top' | 'bottom' | 'left' | 'right' | 'none';

export interface ChartLegendEntry {
  /** Entrada da marca sob o ponteiro ou o foco no desenho: ela se destaca e as demais recuam. */
  active?: boolean;
  color: string;
  hidden?: boolean;
  label: string;
  /** Entrada de uma linha ou faixa de referencia: tem amostra propria e nao liga nem desliga nada. */
  reference?: { kind: 'line' | 'band'; tone: ChartReferenceTone };
  /** Medida da entrada, alinhada a direita. Serve a legenda em lista do anel. */
  value?: string;
}

export type ChartLegendSwatch = 'square' | 'dot';

/** Onde a legenda horizontal se apoia na largura do grafico. */
export type ChartLegendAlign = 'left' | 'center' | 'right';

const ALINHAMENTO: Record<ChartLegendAlign, string> = {
  left: styles.legendLeft,
  center: styles.legendCenter,
  right: styles.legendRight,
};

export interface ChartLegendProps {
  align?: ChartLegendAlign;
  entries: readonly ChartLegendEntry[];
  /** Entrada sob o ponteiro ou o foco, com o ponto da janela onde ancorar o balao, para o grafico destacar o que ela representa; `null` ao sair. */
  onHighlight?: (label: string | null, anchor?: ChartAnchorPoint, index?: number) => void;
  /** Ponteiro andando sobre a legenda, para o balao acompanha-lo como acompanha o desenho; `null` ao sair. */
  onPointerAt?: (point: ChartAnchorPoint | null) => void;
  onToggle?: (label: string) => void;
  position: ChartLegendPosition;
  swatch?: ChartLegendSwatch;
}

/** Ponta direita da entrada, a meia altura, com a caixa dela: no foco, que nao tem ponteiro, o balao encosta na entrada. */
function anchorOf(event: SyntheticEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();

  return { height: box.height, width: box.width, x: box.right, y: box.top + box.height / 2 };
}

const pointOf = (event: PointerEvent<HTMLElement>) => ({ x: event.clientX, y: event.clientY });

/**
 * Legenda do grafico. Quando existe um alvo para o clique, cada entrada vira um
 * botao que liga e desliga a serie, com o estado exposto por `aria-pressed`.
 */
export function ChartLegend({
  align = 'center',
  entries,
  onHighlight,
  onPointerAt,
  onToggle,
  position,
  swatch = 'square',
}: ChartLegendProps) {
  const lateral = position === 'left' || position === 'right';

  return (
    // A saida e da lista, e nao da entrada: o ponteiro que cruza o espaco entre duas entradas mantem o realce.
    <ul
      data-chart-legend=""
      className={`${styles.legend} ${lateral ? `${styles.legendSide} ${thinScrollbar}` : ALINHAMENTO[align]}`}
      onPointerLeave={
        onHighlight &&
        (() => {
          onHighlight(null);
          onPointerAt?.(null);
        })
      }
    >
      {entries.map((entrada, indice) => {
        const referencia = entrada.reference;
        const amostra = referencia ? (
          <span
            aria-hidden="true"
            className={`${referenceToneClass(referencia.tone)} ${referencia.kind === 'line' ? styles.swatchReferenceLine : styles.swatchReferenceBand}`}
          />
        ) : (
          <span
            aria-hidden="true"
            className={`${styles.swatch} ${swatch === 'dot' ? styles.swatchDot : ''}`}
            style={entrada.hidden ? undefined : { background: entrada.color }}
          />
        );
        const conteudo = (
          <>
            {amostra}
            <span className={styles.legendLabel}>{entrada.label}</span>
            {entrada.value !== undefined && <span className={styles.legendValue}>{entrada.value}</span>}
          </>
        );

        return (
          <li
            className={styles.legendItem}
            data-active={entrada.active || undefined}
            data-hidden={entrada.hidden || undefined}
            data-reference={referencia?.kind}
            key={indice}
            onBlur={onHighlight && !referencia ? () => onHighlight(null) : undefined}
            onFocus={
              onHighlight && !referencia ? (evento) => onHighlight(entrada.label, anchorOf(evento), indice) : undefined
            }
            onPointerEnter={
              onHighlight && !referencia ? (evento) => onHighlight(entrada.label, pointOf(evento), indice) : undefined
            }
            onPointerMove={onPointerAt && ((evento) => onPointerAt(pointOf(evento)))}
          >
            {onToggle && !referencia ? (
              <button
                aria-pressed={!entrada.hidden}
                className={`${styles.legendButton} ${entrada.hidden ? styles.legendOff : ''}`}
                onClick={() => onToggle(entrada.label)}
                onKeyDown={blockRepeatedPress}
                type="button"
              >
                {conteudo}
              </button>
            ) : (
              conteudo
            )}
          </li>
        );
      })}
    </ul>
  );
}
