import { useEffect, useRef, useState } from 'react';

/** Categoria sob o ponteiro: o rotulo e a posicao dele em `categories`. */
export interface ChartCategoryHover {
  category: string;
  index: number;
}

export interface HoveredBand {
  hover: (index: number | null) => void;
  hovered: number | null;
  /** Ponteiro em movimento na faixa: retoma o realce que a troca do recorte soltou. Fora disso, nada faz. */
  resume: (index: number) => void;
}

/**
 * Faixa sob o ponteiro. O grafico a usa para o realce e o consumidor recebe o
 * aviso pela mesma porta, em vez de cada grafico repetir estado e callback.
 * Mudar `resetKey` solta a faixa e avisa a saida: o indice passou a ser de outra categoria.
 */
export function useHoveredBand(onHover?: (index: number | null) => void, resetKey = ''): HoveredBand {
  const [state, setState] = useState<{ index: number | null; key: string }>({ index: null, key: resetKey });
  const last = useRef(state);
  const released = useRef(false);

  function hover(index: number | null) {
    // A saida ja foi avisada na troca do recorte.
    const repeated = index === null && released.current;

    released.current = false;
    last.current = { index, key: resetKey };
    setState(last.current);

    if (!repeated) {
      onHover?.(index);
    }
  }

  useEffect(() => {
    if (last.current.key !== resetKey && last.current.index !== null) {
      last.current = { index: null, key: resetKey };
      released.current = true;
      onHover?.(null);
    }
  });

  return {
    hover,
    hovered: state.key === resetKey ? state.index : null,
    resume: (index) => {
      if (released.current) {
        hover(index);
      }
    },
  };
}
