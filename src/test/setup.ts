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

// Os erros do proprio jsdom ("Not implemented") saem pelo console do Node, por fora da barreira; aqui eles passam
// pelo `console.error` do teste, que e onde a barreira os ve. O Vitest expoe a instancia `JSDOM` como `jsdom`.
if (typeof window !== 'undefined') {
  const consoleVirtual = (
    globalThis as unknown as {
      jsdom?: {
        virtualConsole?: {
          on(evento: string, ouvinte: (erro: { type: string; message: string; cause?: Error }) => void): void;
          removeAllListeners(evento: string): void;
        };
      };
    }
  ).jsdom?.virtualConsole;

  if (!consoleVirtual) {
    throw new Error('O jsdom nao expoe `virtualConsole`: sem ele, os erros do jsdom escapam da barreira de avisos.');
  }

  consoleVirtual.removeAllListeners('jsdomError');
  consoleVirtual.on('jsdomError', (erro) =>
    console.error(erro.type === 'unhandled-exception' && erro.cause ? erro.cause.stack : erro.message),
  );
}

// O CSS dos modulos nao chega ao jsdom. O jsdom 26 devolvia `display` vazio para o elemento sem regra, e o calculo do
// nome acessivel separa por espaco todo filho que nao seja "inline"; o 31 devolve "inline" para o `<span>`, e o
// `VisuallyHidden` (absoluto, logo em bloco no navegador) deixa de separar o texto vizinho. Aqui o `<span>` sem regra
// volta a separar, como o do navegador que recebe o CSS.
if (typeof window !== 'undefined') {
  const computedStyleOriginal = window.getComputedStyle.bind(window);

  window.getComputedStyle = (elemento, pseudo) => {
    const estilo = computedStyleOriginal(elemento, pseudo);

    if (pseudo !== undefined && pseudo !== null) {
      return estilo;
    }

    return new Proxy(estilo, {
      get(alvo, propriedade) {
        const valor: unknown = Reflect.get(alvo, propriedade, alvo);

        if (propriedade === 'getPropertyValue') {
          return (nome: string) => {
            const resultado = alvo.getPropertyValue(nome);

            return nome === 'display' && resultado === 'inline' ? '' : resultado;
          };
        }

        return typeof valor === 'function' ? valor.bind(alvo) : valor;
      },
    });
  };
}

// O jsdom 31 passou a ter `matchMedia`, e o codigo que so anima quando ele existe (o movimento dos graficos) passaria a
// animar em todo teste. A base continua sendo o ambiente sem `matchMedia`; o teste que precisa dele o instala.
if (typeof window !== 'undefined') {
  Reflect.deleteProperty(window, 'matchMedia');
}
