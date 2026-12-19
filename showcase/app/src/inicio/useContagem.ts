import { useEffect, useRef, useState } from 'react';

const DURACAO_DA_CONTAGEM = 1000;
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Verdadeiro, para sempre, a partir da primeira vez que o elemento aparece na tela. */
export function useAoEntrar<T extends Element>() {
  const ref = useRef<T>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const elemento = ref.current;
    if (!elemento) {
      return;
    }
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisivel(true);
          observador.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return [ref, visivel] as const;
}

/** Conta de 0 a `total` uma vez, quando `ativo`; sem movimento, mostra o total desde o início. */
export function useContagem(total: number, ativo: boolean) {
  const [valor, setValor] = useState(() => (semMovimento() ? total : 0));

  useEffect(() => {
    if (!ativo || semMovimento()) {
      return;
    }
    let quadro = 0;
    let inicio: number | undefined;
    const passo = (agora: number) => {
      inicio ??= agora;
      const andamento = Math.min((agora - inicio) / DURACAO_DA_CONTAGEM, 1);
      setValor(Math.round(total * (1 - (1 - andamento) ** 3)));
      if (andamento < 1) {
        quadro = requestAnimationFrame(passo);
      }
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [ativo, total]);

  return valor;
}
