import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Toda variável `--pl-*` que o catálogo manda o produto definir, e que a biblioteca lê sem declarar, consta da tabela de
 * "Ganchos de aparência" em `docs/TOKENS.md`. É dela que sai o grupo `produto/ganchos` do catálogo de tokens, e o
 * `pl-verificar` só reconhece o que está nele.
 */
const raiz = resolve(import.meta.dirname, '..');
const ler = (caminho) => readFileSync(resolve(raiz, caminho), 'utf8');

function* folhas(pasta) {
  for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) yield* folhas(caminho);
    else if (entrada.name.endsWith('.css')) yield caminho;
  }
}

const css = [...folhas(resolve(raiz, 'src'))]
  .map((arquivo) => readFileSync(arquivo, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');
const declaradas = new Set(css.match(/--pl-[\w-]+(?=\s*:)/g));
const lidas = new Set([...css.matchAll(/var\(\s*(--pl-[\w-]+)/g)].map(([, nome]) => nome));
const ganchos = new Set(
  [
    ...(
      ler('docs/TOKENS.md')
        .split(/^### Ganchos de aparência\s*$/m)[1]
        ?.split(/^## /m)[0] ?? ''
    ).matchAll(/^\| `(--[\w-]+)` \|/gm),
  ].map(([, nome]) => nome),
);

describe('ganchos de aparência', () => {
  it('a tabela traz toda variável do catálogo que a biblioteca lê e não declara', () => {
    const doCatalogo = new Set(ler('docs/COMPONENTS-CATALOG.md').match(/--pl-[\w-]+/g));
    const faltando = [...doCatalogo].filter((nome) => lidas.has(nome) && !declaradas.has(nome) && !ganchos.has(nome));

    expect(faltando).toEqual([]);
  });

  it('inclui as variáveis do Tour, do Tag e do FieldRow', () => {
    for (const nome of [
      '--pl-tour-scrim',
      '--pl-tag-radius',
      '--pl-tag-bg',
      '--pl-tag-shadow',
      '--pl-field-row-label-width',
    ]) {
      expect(ganchos.has(nome)).toBe(true);
    }
  });

  it('não traz token que a biblioteca declara', () => {
    expect([...ganchos].filter((nome) => declaradas.has(nome))).toEqual([]);
  });
});
