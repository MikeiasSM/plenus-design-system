import { fireEvent } from '@testing-library/react';

/** O ponteiro que aperta: o navegador dispara o evento de ponteiro e, em seguida, o de mouse. */
export function pressionar(alvo: Element | Document | Window, init?: MouseEventInit) {
  fireEvent.pointerDown(alvo, init);
  fireEvent.mouseDown(alvo, init);
}

/** O ponteiro que solta: o navegador dispara o evento de ponteiro, o de mouse e, por fim, o `click`. */
export function soltar(alvo: Element | Document | Window, init?: MouseEventInit) {
  fireEvent.pointerUp(alvo, init);
  fireEvent.mouseUp(alvo, init);
  fireEvent.click(alvo, init);
}
