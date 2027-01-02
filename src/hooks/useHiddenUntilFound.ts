import { useEffect, type RefObject } from 'react';

/**
 * Mantém o painel fechado com `hidden="until-found"`: a busca da página acha o texto, e o `beforematch` o abre. O
 * atributo entra depois da montagem, porque o React só conhece o `hidden` booleano. Sem `onFind`, o painel fica fora
 * da busca.
 */
export function useHiddenUntilFound(ref: RefObject<HTMLElement | null>, open: boolean, onFind?: () => void) {
  useEffect(() => {
    const panel = ref.current;

    if (!panel || open || !onFind) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const hide = () => panel.setAttribute('hidden', 'until-found');
    // O navegador tira o `hidden` depois do evento, mesmo que o produto recuse a abertura.
    const find = () => {
      onFind();
      timer = setTimeout(hide);
    };

    hide();
    panel.addEventListener('beforematch', find);

    return () => {
      clearTimeout(timer);
      panel.removeEventListener('beforematch', find);
    };
  }, [ref, open, onFind]);
}
