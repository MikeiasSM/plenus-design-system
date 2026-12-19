import { useLayoutEffect, useRef } from 'react';
import { COLUNAS } from './cartoes';

/** Velocidade e sentido de cada coluna: o contraste entre elas dá profundidade. */
const MOVIMENTO = [
  { pixelsPorSegundo: 9, sentido: 'normal' },
  { pixelsPorSegundo: 7.5, sentido: 'reverse' },
  { pixelsPorSegundo: 8.5, sentido: 'normal' },
  { pixelsPorSegundo: 7, sentido: 'reverse' },
] as const;

/** Da esquerda para a direita: a primeira passa por baixo do texto do hero e é só enfeite. */
const ORDEM = [1, 0, 3] as const;

/**
 * A duração sai da altura do grupo, para a velocidade não depender do conteúdo. Quando a altura muda, o tempo da
 * animação é recalculado para a coluna continuar no mesmo deslocamento, sem salto.
 */
function useDuracaoPelaAltura(pixelsPorSegundo: number) {
  const trilho = useRef<HTMLDivElement>(null);
  const grupo = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const elementoTrilho = trilho.current;
    const elementoGrupo = grupo.current;
    if (!elementoTrilho || !elementoGrupo) return;
    let alturaAnterior = 0;

    const medir = () => {
      const altura = elementoGrupo.getBoundingClientRect().height;
      if (!altura || altura === alturaAnterior) return;
      const animacao = elementoTrilho.getAnimations()[0];
      const tempo = animacao?.effect?.getComputedTiming();
      const duracao = altura / pixelsPorSegundo;
      elementoTrilho.style.setProperty('--inicio-duracao', `${duracao}s`);
      if (animacao && alturaAnterior && tempo?.progress != null) {
        const percorrido = ((tempo.progress * alturaAnterior) / altura) % 1;
        animacao.currentTime = (tempo.direction === 'reverse' ? 1 - percorrido : percorrido) * duracao * 1000;
      }
      alturaAnterior = altura;
    };

    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(elementoGrupo, { box: 'border-box' });
    return () => observador.disconnect();
  }, [pixelsPorSegundo]);

  return { grupo, trilho };
}

function Coluna({
  cartoes,
  decorativa = false,
  indice,
}: {
  cartoes: (typeof COLUNAS)[number];
  decorativa?: boolean;
  indice: number;
}) {
  const { pixelsPorSegundo, sentido } = MOVIMENTO[indice];
  const { grupo, trilho } = useDuracaoPelaAltura(pixelsPorSegundo);
  const cartoesDoGrupo = cartoes.map((cartao) => (
    <div className="esteira-cartao" key={cartao.id}>
      {cartao.conteudo}
    </div>
  ));

  return (
    <div className="esteira-coluna" {...(decorativa ? { 'aria-hidden': true, inert: true } : {})}>
      <div className="esteira-trilho" ref={trilho} style={{ animationDirection: sentido }}>
        <div className="esteira-grupo" ref={grupo}>
          {cartoesDoGrupo}
        </div>
        <div aria-hidden="true" className="esteira-grupo esteira-copia" inert>
          {cartoesDoGrupo}
        </div>
      </div>
    </div>
  );
}

/**
 * Cada coluna rola sem fim: o trilho traz o conteúdo duas vezes e a animação o leva de 0 a -50%, o que devolve a
 * primeira cópia ao ponto de partida. A segunda cópia é só para o olho, fora da árvore de acessibilidade e do foco.
 */
export function Esteira() {
  return (
    <section aria-label="Componentes em uso" className="esteira">
      <div className="esteira-janela">
        {ORDEM.map((indice, posicao) => (
          <Coluna cartoes={COLUNAS[indice]} decorativa={posicao === 0} indice={indice} key={indice} />
        ))}
      </div>
    </section>
  );
}
