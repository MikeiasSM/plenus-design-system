import { act, cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { violacoesDeAcessibilidade } from './axe';
import { componentes, type Entrada } from './componentes';

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 640 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 320 });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
});

const extra = 'classe-extra-conformidade';

function montarComRef(entrada: Entrada, className?: string) {
  let elemento: Element | null = null;
  const resultado = render(
    entrada.render({
      className,
      ref: (instancia) => {
        elemento = instancia ?? elemento;
      },
    }),
  );

  return { ...resultado, elemento: () => elemento };
}

function caminhoAte(alvo: Element) {
  const caminho: number[] = [];

  for (let no: Element = alvo; no !== document.body; no = no.parentElement!) {
    caminho.unshift([...no.parentElement!.children].indexOf(no));
  }

  return caminho;
}

function elementoNoCaminho(caminho: number[]) {
  return caminho.reduce<Element | undefined>((no, indice) => no?.children[indice], document.body);
}

/** O defeito declarado precisa ocorrer; sem declaracao, a verificacao precisa passar. */
async function conferir(entrada: Entrada, regra: string, verificacao: () => unknown) {
  const excecao = entrada.excecoes?.find((candidata) => candidata.regra === regra);

  if (!excecao) {
    await verificacao();
    return;
  }

  let falhou = false;

  try {
    await verificacao();
  } catch {
    falhou = true;
  }

  expect(falhou, `a excecao "${regra}" (${excecao.tarefa}) ja nao ocorre: remova-a da tabela`).toBe(true);
}

describe.each(Object.entries(componentes))('%s', (_nome, entrada: Entrada) => {
  it('declara cada capacidade ou o motivo de nao te-la', () => {
    for (const capacidade of ['ref', 'className', 'interativo'] as const) {
      if (entrada[capacidade] !== true) {
        expect(entrada.semCapacidade?.[capacidade], `motivo de "${capacidade}" ser falso`).toBeTruthy();
      }
    }
  });

  it('nao tem violacao de acessibilidade', async () => {
    render(entrada.render({}));

    let violacoes: Awaited<ReturnType<typeof violacoesDeAcessibilidade>> = [];

    // O axe e assincrono: as atualizacoes do componente que chegam durante a analise precisam estar em `act`.
    await act(async () => {
      violacoes = await violacoesDeAcessibilidade(document.body);
    });

    const declaradas = (entrada.excecoes ?? []).filter((excecao) => excecao.regra.startsWith('axe:'));
    const inesperadas = violacoes.filter((v) => !declaradas.some((excecao) => excecao.regra === `axe:${v.id}`));
    const mortas = declaradas.filter((excecao) => !violacoes.some((v) => `axe:${v.id}` === excecao.regra));

    expect(
      inesperadas.map((v) => `${v.id}: ${v.nodes.map((no) => no.html.slice(0, 120)).join(' | ')}`),
      'violacoes do axe',
    ).toEqual([]);
    expect(
      mortas.map((excecao) => excecao.regra),
      'excecoes do axe que ja nao ocorrem',
    ).toEqual([]);
  });

  it.runIf(entrada.ref)('repassa a ref ao elemento raiz', async () => {
    await conferir(entrada, 'ref', () => {
      const { elemento } = montarComRef(entrada);

      expect(elemento()).toBeInstanceOf(Element);
      expect(elemento()?.isConnected).toBe(true);
    });
  });

  it.runIf(entrada.className)('soma a className as classes proprias do elemento raiz', async () => {
    await conferir(entrada, 'className', () => {
      montarComRef(entrada, extra);
      const raiz = document.querySelector(`.${extra}`);

      expect(raiz).not.toBeNull();

      const caminho = caminhoAte(raiz!);
      cleanup();
      montarComRef(entrada);
      const proprias = [...(elementoNoCaminho(caminho)?.classList ?? [])];

      expect(raiz).toHaveClass(extra, ...proprias);
    });
  });

  it('renderiza no servidor sem lancar', async () => {
    await conferir(entrada, 'ssr', () => {
      vi.stubGlobal('document', undefined);

      try {
        expect(() => renderToString(entrada.render({}))).not.toThrow();
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  it.runIf(entrada.interativo)('leva o foco para dentro com o Tab', async () => {
    await conferir(entrada, 'foco', async () => {
      const { container } = render(entrada.render({}));
      const usuario = userEvent.setup();

      await usuario.tab();

      expect(document.activeElement).not.toBe(document.body);
      expect(document.body.contains(document.activeElement)).toBe(true);
      expect(container.ownerDocument.activeElement).toBeInstanceOf(HTMLElement);
    });
  });
});
