import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@plenustech/design-system/styles.css';
import '@plenustech/design-system/reset.css';
import { App } from './App';
import { PreviaDaComposicao } from './composicoes/PreviaDaComposicao';
import { Previa } from './estrutura/Previa';
import { ROTA_DA_PREVIA, ROTA_DA_PREVIA_DA_COMPOSICAO } from './estrutura/janela';
import './showcase.css';

type RotaDePrevia =
  { componente: string; tipo: 'componente' } | { fragment?: string; tela: string; tipo: 'composicao' };

/** Um `%` solto no endereco nao pode derrubar a pagina: o nome fica como veio e a previa diz que nao o conhece. */
function decodificar(valor: string) {
  try {
    return decodeURIComponent(valor);
  } catch {
    return valor;
  }
}

/**
 * `#/previa/<Componente>` e `#/previa-composicao/<tela>[/<fragment>]` sao as paginas dos iframes: so a previa, sem a
 * casca do Showcase.
 */
function lerPrevia(): RotaDePrevia | undefined {
  const [rota = '', primeiro = '', segundo = ''] = window.location.hash.replace(/^#\/?/, '').split('/');

  if (rota === ROTA_DA_PREVIA) {
    return { componente: decodificar(primeiro), tipo: 'componente' };
  }

  if (rota === ROTA_DA_PREVIA_DA_COMPOSICAO) {
    return { fragment: segundo ? decodificar(segundo) : undefined, tela: decodificar(primeiro), tipo: 'composicao' };
  }

  return undefined;
}

function Raiz() {
  const [previa, setPrevia] = useState(lerPrevia);

  useEffect(() => {
    const atualizar = () => setPrevia(lerPrevia());
    window.addEventListener('hashchange', atualizar);
    return () => window.removeEventListener('hashchange', atualizar);
  }, []);

  if (!previa) {
    return <App />;
  }

  return previa.tipo === 'componente' ? (
    <Previa componente={previa.componente} key={previa.componente} />
  ) : (
    <PreviaDaComposicao fragment={previa.fragment} key={`${previa.tela}/${previa.fragment}`} tela={previa.tela} />
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Raiz />
  </StrictMode>,
);
