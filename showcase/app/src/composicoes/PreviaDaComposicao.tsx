import { useEffect, useRef, type MouseEvent } from 'react';
import { ToastRegion } from '@plenustech/design-system';
import {
  aplicarTemaNoDocumento,
  mensagemConfiavel,
  temaGuardado,
  type MensagemDaPrevia,
  type MensagemParaAPreviaDaComposicao,
} from '../estrutura/janela';
import { Moldura } from './Moldura';
import { telas } from './telas';

function avisar(mensagem: MensagemDaPrevia) {
  if (window.parent !== window) {
    window.parent.postMessage(mensagem, window.location.origin);
  }
}

/** A tela ou o fragment de uma composição numa janela própria, para o `matchMedia` valer a largura do iframe. */
export function PreviaDaComposicao({ fragment: idDoFragment, tela: idDaTela }: { fragment?: string; tela: string }) {
  const tela = telas.find((candidata) => candidata.id === idDaTela);
  const fragment = tela?.fragments?.find((candidato) => candidato.id === idDoFragment);
  const raiz = useRef<HTMLDivElement>(null);
  const medeAltura = Boolean(fragment);

  useEffect(() => {
    aplicarTemaNoDocumento(temaGuardado());

    function receber(evento: MessageEvent<MensagemParaAPreviaDaComposicao>) {
      if (!mensagemConfiavel(evento, window.parent) || evento.data?.tipo !== 'tema') {
        return;
      }

      aplicarTemaNoDocumento(evento.data.tema);
    }

    window.addEventListener('message', receber);
    avisar({ tipo: 'pronto' });

    return () => window.removeEventListener('message', receber);
  }, []);

  useEffect(() => {
    const alvo = raiz.current;

    if (!alvo || !medeAltura) {
      return undefined;
    }

    const observador = new ResizeObserver(() =>
      avisar({ tipo: 'altura', altura: Math.ceil(alvo.getBoundingClientRect().height) }),
    );
    observador.observe(alvo);

    return () => observador.disconnect();
  }, [medeAltura]);

  // Os links da prévia levariam a janela para outra rota: aqui a demonstração fica onde está.
  function segurarLinks(evento: MouseEvent) {
    if (evento.target instanceof Element && evento.target.closest('a[href^="#"]')) {
      evento.preventDefault();
    }
  }

  if (!tela) {
    return <p style={{ padding: 16 }}>Prévia indisponível para esta composição.</p>;
  }

  const { Componente } = tela;

  return (
    <div onClickCapture={segurarLinks} ref={raiz}>
      <ToastRegion />
      {fragment ? (
        <div className="previa-fragmento">
          <fragment.Previa />
        </div>
      ) : (
        <div className="previa-tela">
          <Moldura item={tela.item} modulo={tela.modulo}>
            <Componente />
          </Moldura>
        </div>
      )}
    </div>
  );
}
