import { format } from 'node:util';

type Padrao = RegExp | string;

interface Chamada {
  canal: 'error' | 'warn';
  texto: string;
}

let chamadas: Chamada[] = [];
let esperados: { padrao: Padrao; ocorreu: boolean }[] = [];

const originais = { error: console.error, warn: console.warn };

function confere(padrao: Padrao, texto: string) {
  return typeof padrao === 'string' ? texto.includes(padrao) : padrao.test(texto);
}

/** Declara que o teste em curso provoca o aviso; se ele não ocorrer, o teste falha. */
export function esperarAviso(padrao: Padrao) {
  esperados.push({ padrao, ocorreu: false });
}

export function armarBarreira() {
  chamadas = [];
  esperados = [];

  for (const canal of ['error', 'warn'] as const) {
    console[canal] = (...args: unknown[]) => {
      chamadas.push({ canal, texto: format(...args) });
    };
  }
}

export async function conferirBarreira() {
  // O jsdom emite alguns avisos em timer, depois do ultimo comando do teste.
  await new Promise((resolver) => setTimeout(resolver, 0));

  console.error = originais.error;
  console.warn = originais.warn;

  const inesperados = chamadas.filter((chamada) => {
    const declarado = esperados.find((esperado) => confere(esperado.padrao, chamada.texto));

    if (declarado) {
      declarado.ocorreu = true;
    }

    return !declarado;
  });
  const mortos = esperados.filter((esperado) => !esperado.ocorreu);
  const problemas = [
    ...inesperados.map((chamada) => `console.${chamada.canal} inesperado:\n${chamada.texto.slice(0, 600)}`),
    ...mortos.map((esperado) => `aviso declarado que nao ocorreu: ${String(esperado.padrao)}`),
  ];

  chamadas = [];
  esperados = [];

  if (problemas.length > 0) {
    throw new Error(problemas.join('\n\n'));
  }
}
