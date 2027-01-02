import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import styles from './CategoryZoom.module.css';

/** Altura mínima do corpo, o desenho com a legenda, em `fill` antes de a visão geral e, depois, os controles saírem. */
const MIN_BODY = 180;
/** O espaço entre os blocos, igual ao `gap` da figura e do rodapé. */
const GAP = 8;

export interface ZoomFooterProps {
  controls?: ReactNode;
  /** Altura medida do desenho: quando muda, a conta é refeita. */
  drawingHeight: number;
  fillHeight: boolean;
  overview?: ReactNode;
}

/**
 * Controles e visão geral. Em `fill`, cabem no contêiner junto com o desenho. A conta parte da soma do corpo com o
 * rodapé, lidos no mesmo instante, que não muda quando uma parte sai: por isso a decisão não oscila.
 */
export function ZoomFooter({ controls, drawingHeight, fillHeight, overview }: ZoomFooterProps) {
  const root = useRef<HTMLDivElement>(null);
  const controlsNode = useRef<HTMLDivElement>(null);
  const overviewNode = useRef<HTMLDivElement>(null);
  const heights = useRef({ bar: 0, controls: 0, overview: 0 });
  const [fit, setFit] = useState({ controls: true, overview: true });

  useLayoutEffect(() => {
    if (!fillHeight) {
      return;
    }

    const bar = controlsNode.current?.querySelector<HTMLElement>('[data-zoom-bar]')?.offsetHeight;
    const view = overviewNode.current?.offsetHeight;
    heights.current = {
      bar: bar ?? heights.current.bar,
      controls: controlsNode.current?.offsetHeight ?? heights.current.controls,
      overview: view ?? heights.current.overview,
    };

    const footer = root.current?.offsetHeight ?? 0;
    const body = (root.current?.previousElementSibling as HTMLElement | null)?.offsetHeight ?? 0;
    const available = body + (footer ? footer + GAP : 0);
    const barRoom = controls ? heights.current.bar + GAP : 0;
    // Com "Escolher faixa" aberto, quem cede o lugar é a visão geral: os campos em uso não saem.
    const controlsRoom = controls ? heights.current.controls + GAP : 0;
    const overviewRoom = overview ? heights.current.overview + GAP : 0;
    // Sem medida, nada a retirar.
    const measured = available > 0;
    const next = {
      controls: !measured || available - barRoom >= MIN_BODY,
      overview: !measured || available - controlsRoom - overviewRoom >= MIN_BODY,
    };

    if (next.controls !== fit.controls || next.overview !== fit.overview) {
      setFit(next);
    }
  }, [controls, drawingHeight, fillHeight, fit, overview]);

  const showControls = controls && (!fillHeight || fit.controls);
  const showOverview = overview && (!fillHeight || (fit.controls && fit.overview));

  return (
    <div className={styles.footer} hidden={!showControls && !showOverview} ref={root}>
      {showControls && <div ref={controlsNode}>{controls}</div>}
      {showOverview && <div ref={overviewNode}>{overview}</div>}
    </div>
  );
}
