import { memo } from 'react';
import type { DrawnFlow } from './useMapFlows';
import styles from './MapFlowLayer.module.css';

/** Largura mínima da área de acerto, em px. */
const MIN_HIT = 16;

/** A área de acerto cobre o traço com folga e a base da seta, que é mais larga que ele. */
const hitWidth = (width: number) => Math.max(MIN_HIT, width * 1.6 + 6);

interface MapFlowLayerProps {
  clickableClass: string;
  describe: (flow: DrawnFlow) => string;
  flows: readonly DrawnFlow[];
  focusedKey: string | null;
  interactive: boolean;
  /** As rotas em destaque; as demais apagam. Sem destaque, `null`. */
  linked: ReadonlySet<string> | null;
  tabStop: string | null;
}

/** O desenho das rotas: halo, traço, seta e a área de acerto, que é a marca do teclado e do ponteiro. */
export const MapFlowLayer = memo(function MapFlowLayer({
  clickableClass,
  describe,
  flows,
  focusedKey,
  interactive,
  linked,
  tabStop,
}: MapFlowLayerProps) {
  const routes = flows.map((flow) => {
    const active = linked?.has(flow.key) ?? false;
    const width = active ? flow.width + 1.5 : flow.width;

    return (
      <g className={`${styles.flow} ${linked && !active ? styles.dimmed : ''}`} key={flow.key}>
        <path aria-hidden="true" className={styles.halo} d={flow.path} strokeWidth={width + 2} />
        <path aria-hidden="true" className={styles.line} d={flow.path} stroke={flow.color} strokeWidth={width} />
        {flow.arrow && <path aria-hidden="true" className={styles.arrow} d={flow.arrow} fill={flow.color} />}
        <path
          aria-label={describe(flow)}
          className={`${styles.hit} ${interactive ? clickableClass : ''}`}
          d={flow.hit}
          data-mark={flow.key}
          role={interactive ? 'button' : 'img'}
          strokeWidth={hitWidth(flow.width)}
          tabIndex={interactive ? (flow.key === tabStop ? 0 : -1) : undefined}
        />
        {focusedKey === flow.key && <path aria-hidden="true" className={styles.focus} d={flow.hit} />}
      </g>
    );
  });

  return (
    <>
      {routes}
      {/* Perto do marcador a faixa da volta cobre a seta da ida: a seta responde pela própria rota. */}
      {flows.map(
        (flow) =>
          flow.arrow && (
            <path
              aria-hidden="true"
              className={`${styles.arrowHit} ${interactive ? clickableClass : ''}`}
              d={flow.arrow}
              data-mark={flow.key}
              key={flow.key}
            />
          ),
      )}
    </>
  );
});
