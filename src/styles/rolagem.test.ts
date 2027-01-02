import { readdirSync, readFileSync, statSync } from 'node:fs';
import { lerCss, normalizarCss } from '../test/folha';
import { dirname, join, relative, resolve, sep } from 'node:path';

function arquivos(dir: string, extensao: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);

    return statSync(caminho).isDirectory()
      ? arquivos(caminho, extensao)
      : caminho.endsWith(extensao) && !caminho.includes('.test.')
        ? [caminho]
        : [];
  });
}

const raiz = resolve(process.cwd(), 'src');
const ler = (caminho: string) => lerCss(resolve(raiz, caminho));
const rolam = arquivos(resolve(raiz, 'components'), '.module.css').filter((caminho) =>
  /overflow(-[xy])?:\s*(auto|scroll)\b/.test(readFileSync(caminho, 'utf8')),
);
const SEM_BARRA = ['components/navigation/Sidebar/Sidebar.module.css'];

describe('barra de rolagem dos contêineres', () => {
  const semComentarios = (caminho: string) =>
    normalizarCss(readFileSync(resolve(raiz, caminho), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
  const folha = semComentarios('styles/scrollbar.css');
  const [padrao, webkit] = folha.split('@supports selector(::-webkit-scrollbar)');

  it('parte da barra fina do navegador, que aparece com o foco dentro e com o ponteiro na área', () => {
    expect(padrao).toMatch(
      /\* \{ --_scrollbar-thumb: transparent; scrollbar-width: thin; scrollbar-color: var\(--_scrollbar-thumb\) transparent; \}/,
    );
    expect(padrao).toMatch(/\*:focus-within \{ --_scrollbar-thumb: var\(--pl-scrollbar-thumb\); \}/);
    expect(padrao).toMatch(
      /@media \(hover: hover\) \{ \*:hover \{ --_scrollbar-thumb: var\(--pl-scrollbar-thumb\); \} $/,
    );
  });

  it('com ponteiro que paira, desenha a barra de 6px, sem setas e sem trilho', () => {
    expect(webkit).toMatch(/^ \{ \* \{ scrollbar-width: auto; scrollbar-color: auto; \}/);
    expect(webkit).toMatch(
      /::-webkit-scrollbar \{ width: var\(--pl-scrollbar-size\); height: var\(--pl-scrollbar-size\); \}/,
    );
    expect(webkit).toMatch(/::-webkit-scrollbar-button \{ display: none; \}/);
    expect(webkit).toMatch(/::-webkit-scrollbar-track, ::-webkit-scrollbar-corner \{ background: transparent; \}/);
    expect(webkit).toMatch(/::-webkit-scrollbar-thumb \{ background: var\(--_scrollbar-thumb\);/);
    expect(webkit).toMatch(
      /::-webkit-scrollbar-thumb:hover, ::-webkit-scrollbar-thumb:active \{ background: var\(--pl-scrollbar-thumb-hover\); \}/,
    );
    expect(webkit).toMatch(/@media \(forced-colors: active\) \{[^{}]*\{ background: CanvasText; \}/);
    expect(webkit).not.toMatch(/:hover::-webkit/);
  });

  it('esconde a barra de quem pede com data-scrollbar="hidden"', () => {
    expect(webkit).toMatch(/\[data-scrollbar='hidden'\] \{ scrollbar-width: none; \}/);
    expect(webkit).toMatch(/\[data-scrollbar='hidden'\]::-webkit-scrollbar \{ display: none; \}/);
  });

  it('a classe dos componentes tem o mesmo desenho da folha da página', () => {
    const daPagina = folha.split(" [data-scrollbar='hidden']")[0];
    const naClasse = daPagina.replace(/(?<=^|[{},] ?)(\*|(?=::-webkit-))/g, ':where(.thin)');

    expect(semComentarios('utils/scrollbar/scrollbar.module.css')).toBe(naClasse);
  });

  it('o reset inclui a folha, sem desenho próprio', () => {
    const reset = ler('styles/reset.css');

    expect(reset).toContain("@import './scrollbar.css';");
    expect(reset).not.toMatch(/scrollbar-(width|color)|::-webkit-scrollbar/);
  });

  it('os tokens têm um valor por tema, recalculado em cada escopo', () => {
    const scroll = ler('tokens/semantic/scroll.css');
    const cores = (suave: number, forte: number) =>
      `--pl-scrollbar-thumb: color-mix(in srgb, var(--pl-color-text) ${suave}%, transparent); ` +
      `--pl-scrollbar-thumb-hover: color-mix(in srgb, var(--pl-color-text) ${forte}%, transparent);`;

    expect(scroll).toContain(':root { --pl-scrollbar-size: 6px; }');
    expect(scroll).toContain(`:root, [data-theme='light'] { ${cores(24, 54)}`);
    expect(scroll).toContain(`[data-theme='dark'] { ${cores(16, 37)}`);
    expect(scroll).toContain(`@media (prefers-color-scheme: dark) { :root:not([data-theme]) { ${cores(16, 37)}`);
    expect(ler('styles/tokens.css')).toContain("@import '../tokens/semantic/scroll.css';");
  });

  it('a cor e a largura da barra ficam só na classe comum', () => {
    const avulsas = arquivos(resolve(raiz, 'components'), '.module.css').filter((caminho) =>
      /scrollbar-color|scrollbar-width:(?!\s*none)/.test(readFileSync(caminho, 'utf8')),
    );

    expect(avulsas.map((caminho) => relative(raiz, caminho).split(sep).join('/'))).toEqual([]);
  });

  it.each(rolam.map((caminho) => [relative(raiz, caminho).split(sep).join('/'), caminho] as const))(
    '%s: o componente que rola usa a classe da barra',
    (nome, caminho) => {
      if (SEM_BARRA.includes(nome)) {
        return;
      }

      const usa = arquivos(dirname(caminho), '.tsx').some((tsx) =>
        readFileSync(tsx, 'utf8').includes('utils/scrollbar/scrollbar'),
      );

      expect(usa).toBe(true);
    },
  );
});
