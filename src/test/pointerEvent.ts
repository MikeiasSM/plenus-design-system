import { afterEach, beforeEach, vi } from 'vitest';

class PointerEventDoJsdom extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType: string;

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
    this.pointerType = init.pointerType ?? '';
  }
}

/**
 * O jsdom nao tem PointerEvent: sem ele o evento sai sem `clientX` e `clientY`, e o balao calcula a posicao em NaN.
 * Chamado no topo do arquivo, vale para todos os testes dele.
 */
export function comPointerEvent() {
  beforeEach(() => {
    vi.stubGlobal('PointerEvent', PointerEventDoJsdom);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
}
