import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { FOCUSABLE } from '../../../hooks/useScrollFocusable';
import type { LegendReveal } from './useLegendReveal';
import styles from './Chart.module.css';

/** Quanto do corpo a legenda ao lado pode ocupar, como a `.legendSide` fora do contêiner. */
const SIDE_SHARE = 0.45;

export interface LegendSlotProps {
  children: ReactNode;
  reveal: LegendReveal;
}

/**
 * Contêiner da legenda `onHover`: encolhe até zero sem tirá-la do DOM nem da ordem de Tab, e a margem negativa anula
 * o vão do corpo. A legenda é medida no tamanho natural, por dentro dele. Quando nada na figura recebe foco, o próprio
 * contêiner é a parada de Tab que a revela.
 */
export function LegendSlot({ children, reveal }: LegendSlotProps) {
  if (!reveal.active || !children) {
    return <>{children}</>;
  }

  return <RevealingSlot reveal={reveal}>{children}</RevealingSlot>;
}

function RevealingSlot({ children, reveal }: LegendSlotProps) {
  const content = useRef<HTMLDivElement>(null);
  const [focusable, setFocusable] = useState(false);
  const { measure, position, progress, size } = reveal;
  const detectFocusable = useCallback((slot: HTMLElement | null | undefined) => {
    const inside = [...(slot?.closest('figure')?.querySelectorAll(FOCUSABLE) ?? [])];
    setFocusable(inside.every((element) => element === slot));
  }, []);
  const lateral = position === 'left' || position === 'right';

  useLayoutEffect(() => {
    measure(content.current);
    detectFocusable(content.current?.parentElement);
  });

  useLayoutEffect(() => {
    const node = content.current;
    const observer =
      node && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure(node)) : undefined;

    if (node) {
      observer?.observe(node);

      if (node.parentElement?.parentElement) {
        observer?.observe(node.parentElement.parentElement);
      }
    }

    return () => {
      observer?.disconnect();
      measure(null);
    };
  }, [measure]);

  let style: CSSProperties | undefined;

  if (progress < 1) {
    const gap = -(1 - progress) * (size?.gap ?? 0);
    const margin = { bottom: 'marginTop', left: 'marginRight', right: 'marginLeft', top: 'marginBottom' } as const;

    style = {
      [lateral ? 'width' : 'height']: progress * ((lateral ? size?.width : size?.height) ?? 0),
      [margin[position as keyof typeof margin]]: gap,
      opacity: progress,
      overflow: 'clip',
    };
  }

  // A largura natural é limitada pelo corpo, e não pelo contêiner que encolhe; a escala de cor não tem teto.
  const capped = lateral && size && size.bodyWidth > 0 && content.current?.firstElementChild?.matches('ul');

  return (
    <div
      aria-label={focusable ? 'Legenda' : undefined}
      className={`${styles.legendSlot} ${lateral ? styles.legendSlotSide : ''}`}
      data-chart-legend-slot=""
      role={focusable ? 'group' : undefined}
      style={style}
      tabIndex={focusable ? 0 : undefined}
    >
      <div
        className={styles.legendSlotContent}
        ref={content}
        style={capped ? { maxWidth: size.bodyWidth * SIDE_SHARE } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
