import type { KeyboardEvent, Ref } from 'react';
import type { MilestoneLabel } from './milestoneLabels';
import { MILESTONE_REACH, type MilestoneShape } from './timelineGeometry';
import styles from './ChartTimeline.module.css';

const HIT = 24;

export const diamondPath = (cx: number, cy: number, reach: number = MILESTONE_REACH) =>
  `M${cx},${cy - reach}L${cx + reach},${cy}L${cx},${cy + reach}L${cx - reach},${cy}Z`;

export interface MilestoneMarkProps {
  color: string | undefined;
  description: string;
  dimmed: boolean;
  interactive: boolean;
  label: MilestoneLabel | undefined;
  onBlur?: () => void;
  onClick?: () => void;
  onFocus?: () => void;
  onKeyDown?: (event: KeyboardEvent<SVGGElement>) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  pressed: boolean | undefined;
  ref?: Ref<SVGGElement>;
  shape: MilestoneShape;
  tabStop: boolean;
}

export function MilestoneMark({
  color,
  description,
  dimmed,
  interactive,
  label,
  onBlur,
  onClick,
  onFocus,
  onKeyDown,
  onMouseEnter,
  onMouseLeave,
  pressed,
  ref,
  shape: { cx, cy, point },
  tabStop,
}: MilestoneMarkProps) {
  return (
    <g
      aria-label={description}
      aria-pressed={pressed}
      className={`${styles.milestone} ${interactive ? styles.clickable : ''} ${dimmed ? styles.dimmed : ''}`}
      data-mark={interactive ? `m${point.id}` : undefined}
      onBlur={onBlur}
      onClick={onClick}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      ref={ref}
      role={interactive ? 'button' : 'graphics-symbol'}
      tabIndex={interactive ? (tabStop ? 0 : -1) : undefined}
    >
      <path className={styles.milestoneShape} d={diamondPath(cx, cy)} fill={color} />
      <rect className={styles.hoverArea} height={HIT} width={HIT} x={cx - HIT / 2} y={cy - HIT / 2} />
      {label && (
        <text
          aria-hidden="true"
          className={styles.milestoneLabel}
          dominantBaseline="central"
          textAnchor={label.anchor}
          x={label.x}
          y={label.y}
        >
          {point.source.label}
        </text>
      )}
    </g>
  );
}
