import { useId, type MouseEvent } from 'react';
import type { ChartTimelineDependencyVisibility } from './ChartTimeline';
import {
  CLIP_MARGIN,
  type DependencyFlag,
  type DependencyRoute,
  type ResolvedDependency,
} from './timelineDependencies';
import styles from './DependencyLayer.module.css';

/** O recorte é só lateral: em altura, ele sobra para qualquer desenho. */
const CLIP_REACH = 100_000;

const isShown = (id: number, visibility: ChartTimelineDependencyVisibility, highlighted: ReadonlySet<number>) =>
  visibility === 'visible' || (visibility === 'onHover' && highlighted.has(id));

const stateOf = ({ delay, id }: ResolvedDependency, highlighted: ReadonlySet<number>) =>
  [
    delay > 0 && styles.violated,
    highlighted.has(id) && styles.highlighted,
    highlighted.size > 0 && !highlighted.has(id) && styles.dimmed,
  ]
    .filter(Boolean)
    .join(' ');

export interface DependencyLayerProps {
  /** `id` das dependências do caminho realçado; vazio quando não há realce. */
  highlighted: ReadonlySet<number>;
  onClick?: (dependency: ResolvedDependency, event: MouseEvent<SVGPathElement>) => void;
  onEnter?: (dependency: ResolvedDependency, event: MouseEvent<SVGPathElement>) => void;
  onLeave?: (dependency: ResolvedDependency, event: MouseEvent<SVGPathElement>) => void;
  plot: { end: number; start: number };
  routes: readonly DependencyRoute[];
  visibility: ChartTimelineDependencyVisibility;
}

export function DependencyLayer({
  highlighted,
  onClick,
  onEnter,
  onLeave,
  plot,
  routes,
  visibility,
}: DependencyLayerProps) {
  const clipId = `pl-timeline-deps-${useId().replace(/:/g, '')}`;

  if (visibility === 'hidden') {
    return null;
  }

  // A ordem não depende do realce: mover a seta sob o ponteiro repetiria a entrada e a saída dela.
  const ordered = routes
    .filter(({ id }) => isShown(id, visibility, highlighted))
    .sort((m, n) => Number(m.dependency.delay > 0) - Number(n.dependency.delay > 0));

  return (
    <g aria-hidden="true">
      <clipPath id={clipId}>
        <rect
          height={CLIP_REACH * 2}
          width={Math.max(plot.end - plot.start, 0) + CLIP_MARGIN * 2}
          x={plot.start - CLIP_MARGIN}
          y={-CLIP_REACH}
        />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        {ordered.map(({ dependency, head, id, path }) => (
          <g key={id} className={stateOf(dependency, highlighted)}>
            <path className={styles.line} d={path} />
            <path className={styles.head} d={head} />
            <path
              className={onClick ? `${styles.hit} ${styles.clickable}` : styles.hit}
              d={path}
              data-mark=""
              onClick={onClick && ((event) => onClick(dependency, event))}
              onMouseEnter={onEnter && ((event) => onEnter(dependency, event))}
              onMouseLeave={onLeave && ((event) => onLeave(dependency, event))}
            />
          </g>
        ))}
      </g>
    </g>
  );
}

export interface DependencyFlagsProps extends Pick<DependencyLayerProps, 'highlighted' | 'visibility'> {
  flags: readonly DependencyFlag[];
}

/** Avisos de violação, por cima das barras; as setas passam por trás delas. */
export function DependencyFlags({ flags, highlighted, visibility }: DependencyFlagsProps) {
  return (
    <g aria-hidden="true">
      {flags
        .filter(({ id }) => isShown(id, visibility, highlighted))
        .map(({ dependency, height, id, label, width, x, y }) => (
          <g
            key={id}
            className={`${styles.flag} ${stateOf(dependency, highlighted)}`}
            transform={`translate(${x},${y})`}
          >
            <rect height={height} rx={height / 2} width={width} x={-width / 2} y={-height / 2} />
            <text dominantBaseline="central" textAnchor="middle">
              {label}
            </text>
          </g>
        ))}
    </g>
  );
}
