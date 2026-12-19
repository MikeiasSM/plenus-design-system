import { useState } from 'react';
import { Button } from '@plenustech/design-system';
import { COLUNAS } from './cartoes';

/** Segundos de uma volta e o sentido de cada coluna: o contraste entre elas dá profundidade. */
const MOVIMENTO = [
  { segundos: 90, sentido: 'normal' },
  { segundos: 120, sentido: 'reverse' },
  { segundos: 100, sentido: 'normal' },
  { segundos: 135, sentido: 'reverse' },
] as const;

/**
 * Cada coluna rola sem fim: o trilho traz o conteúdo duas vezes e a animação o leva de 0 a -50%, o que devolve a
 * primeira cópia ao ponto de partida. A segunda cópia é só para o olho, fora da árvore de acessibilidade e do foco.
 */
export function Esteira() {
  const [pausada, setPausada] = useState(false);

  return (
    <section aria-label="Componentes em uso" className="esteira" data-pausada={pausada || undefined}>
      <div className="esteira-barra">
        <Button onClick={() => setPausada((atual) => !atual)} size="sm" variant="ghost">
          {pausada ? 'Retomar animação' : 'Pausar animação'}
        </Button>
      </div>
      <div className="esteira-janela">
        {COLUNAS.map((cartoes, indice) => (
          <div className="esteira-coluna" key={cartoes[0].id}>
            <div
              className="esteira-trilho"
              style={{
                animationDirection: MOVIMENTO[indice].sentido,
                animationDuration: `${MOVIMENTO[indice].segundos}s`,
              }}
            >
              <div className="esteira-grupo">
                {cartoes.map((cartao) => (
                  <div className="esteira-cartao" key={cartao.id}>
                    {cartao.conteudo}
                  </div>
                ))}
              </div>
              <div aria-hidden="true" className="esteira-grupo esteira-copia" inert>
                {cartoes.map((cartao) => (
                  <div className="esteira-cartao" key={cartao.id}>
                    {cartao.conteudo}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
