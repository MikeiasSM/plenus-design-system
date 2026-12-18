import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach } from 'vitest';
import { disarmClickShield } from '../utils/press/clickShield';
import { armarBarreira, conferirBarreira } from './avisos';

beforeEach(() => {
  disarmClickShield();
  armarBarreira();
});

afterEach(conferirBarreira);

// O jsdom nao tem canvas e avisa a cada chamada; a medida de texto ja cai na estimativa sem ele.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => null;
}

// Os erros do proprio jsdom ("Not implemented") saem pelo console do ambiente, por fora da barreira; aqui eles passam
// pelo `console.error` do teste, que e onde a barreira os ve.
if (typeof window !== 'undefined') {
  const consoleVirtual = (
    globalThis as unknown as {
      _virtualConsole?: {
        on(evento: string, ouvinte: (erro: Error & { detail?: unknown }) => void): void;
        removeAllListeners(evento: string): void;
      };
    }
  )._virtualConsole;

  if (!consoleVirtual) {
    throw new Error('O jsdom nao expoe `_virtualConsole`: sem ele, os erros do jsdom escapam da barreira de avisos.');
  }

  consoleVirtual.removeAllListeners('jsdomError');
  consoleVirtual.on('jsdomError', (erro) => console.error(erro.stack, erro.detail));
}
