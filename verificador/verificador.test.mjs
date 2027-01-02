import { describe, expect, it } from 'vitest';
import { corrigir, verificar } from './index.mjs';

const regras = {
  tokens: [
    '--pl-color-border',
    '--pl-color-text',
    '--pl-color-text-secondary',
    '--pl-color-surface',
    '--pl-shell-gap',
    '--pl-space-4',
    '--pl-radius-md',
    '--pl-sh-1',
    '--pl-sh-2',
    '--pl-type-body-size',
  ],
  aliases: { '--pl-text-2': '--pl-color-text-secondary' },
  cores: [
    { nome: '--pl-color-border', valor: '#e9e9e9' },
    { nome: '--pl-color-text', valor: '#26282a' },
    { nome: '--pl-color-surface', valor: '#ffffff' },
  ],
  medidas: {
    espaco: { '16px': '--pl-space-4' },
    raio: { '8px': '--pl-radius-md' },
    fonte: [{ nome: '--pl-type-body-size', valor: '14px' }],
  },
  sombras: ['--pl-sh-1', '--pl-sh-2'],
  pecas: ['Button', 'Checkbox', 'DatePicker', 'DatePickerRange', 'InputText', 'Table'],
  html: { button: 'Button', table: 'Table' },
  entradas: { text: 'InputText', checkbox: 'Checkbox', date: 'DatePicker' },
  descontinuados: { 'AppShell.Panel': 'Sidebar.Panel' },
};

const ESTILOS = "import '@plenustech/design-system/styles.css';\nimport '@plenustech/design-system/reset.css';\n";

function rodar(arquivos) {
  const ler = (arquivo) => arquivos[arquivo];
  const achados = verificar(Object.keys(arquivos), regras, ler);
  return { achados, regras: achados.map((a) => a.regra), corrigido: corrigir(achados, ler) };
}

describe('pl-verificar', () => {
  it('acusa o token que não existe, também como chave de estilo, e sugere o vizinho', () => {
    const { achados } = rodar({
      'src/App.tsx': `${ESTILOS}const s = { ['--pl-shell-height' as string]: '100%', color: 'var(--pl-color-txt)' };`,
    });
    expect(achados.map((a) => [a.regra, a.linha])).toEqual([
      ['token-inexistente', 3],
      ['token-inexistente', 3],
    ]);
    expect(achados[0].mensagem).toContain('`--pl-shell-gap`');
    expect(achados[1].mensagem).toContain('Token de nome próximo: `--pl-color-text`');
  });

  it('não acusa o começo de um nome montado por concatenação, quando algum token começa por ele', () => {
    const comPaleta = { ...regras, tokens: [...regras.tokens, '--pl-palette-50', '--pl-palette-100'] };
    const arquivos = {
      'src/App.tsx': `${ESTILOS}const a = \`var(--pl-palette-\${degrau})\`;\nconst b = 'var(--pl-palette-' + degrau + ')';\nconst c = \`var(--pl-palete-\${degrau})\`;`,
    };
    const achados = verificar(Object.keys(arquivos), comPaleta, (a) => arquivos[a]);

    expect(achados.map((a) => [a.regra, a.linha])).toEqual([['token-inexistente', 5]]);
  });

  it('não acusa o nome em regex literal nem o prefixo citado ou montado, e acusa o vizinho que não existe', () => {
    const comPrefixos = { ...regras, tokens: [...regras.tokens, '--pl-z-modal', '--pl-palette-50'] };
    const arquivos = {
      'src/App.tsx':
        ESTILOS +
        [
          'const camadas = tokensDe(/^--pl-z-/), espacos = tokensDe(/^--pl-space-\\d$/), aspas = /[\'"]/, nome = /--pl-cor-que-nao-existe$/;',
          "const papeis = tokensDe(/^--pl-type-[\\w-]+-size$/).map((n) => n.replace(/^--pl-type-|-size$/g, ''));",
          'const a = <code>--pl-type-{papel}-*</code>;',
          'const b = <p>Tokens <code>--pl-type-*</code> e <code>--pl-palette-*</code>.</p>;',
          "const c = { padding: 'var(--pl-space-99)' };",
          'const d = <code>--pl-tipe-*</code>;',
          "const e = largura / 2 + 'var(--pl-spase-4)'.length / 3;",
        ].join('\n'),
    };
    const achados = verificar(Object.keys(arquivos), comPrefixos, (a) => arquivos[a]);

    expect(achados.map((a) => [a.regra, a.linha, a.mensagem.match(/`(--pl-[^`]+)`/)[1]])).toEqual([
      ['token-inexistente', 7, '--pl-space-99'],
      ['token-inexistente', 8, '--pl-tipe-'],
      ['token-inexistente', 9, '--pl-spase-4'],
    ]);
  });

  it('não acusa o marcador de documentação `-N` quando algum token começa pelo prefixo', () => {
    const { achados } = rodar({
      'src/App.tsx': `${ESTILOS}const gap = { descricao: 'O passo de --pl-space-N entre as células.' };\nconst p = <p>O passo de <code>--pl-space-N</code>.</p>;\nconst q = <p><code>--pl-spase-N</code> e <code>--pl-space-n</code></p>;`,
    });

    expect(achados.map((a) => [a.regra, a.linha, a.mensagem.match(/`(--pl-[^`]+)`/)[1]])).toEqual([
      ['token-inexistente', 5, '--pl-spase-N'],
      ['token-inexistente', 5, '--pl-space-n'],
    ]);
  });

  it('reconhece a variável do createPalette que consta do catálogo, com a reserva necessária', () => {
    const daPaleta = ['--pl-palette-fill-hover', '--pl-palette-solid'];
    const comPaleta = {
      ...regras,
      tokens: [...regras.tokens, ...daPaleta],
      definidasPeloProduto: daPaleta,
    };
    const arquivos = {
      'src/App.tsx': `${ESTILOS}const proprio = variaveis['--pl-palette-fill-hover'] ? 'próprio' : 'rampa';`,
      'a.css':
        '.x { background: var(--pl-palette-fill-hover, var(--pl-color-surface)); color: var(--pl-palette-fill-hovr); } .y { --pl-foo-bar: 1px; }',
    };

    expect(verificar(Object.keys(arquivos), comPaleta, (a) => arquivos[a]).map((a) => [a.arquivo, a.regra])).toEqual([
      ['a.css', 'token-inexistente'],
      ['a.css', 'token-inexistente'],
    ]);
  });

  it('reconhece as variáveis definidas pelo produto que constam do catálogo', () => {
    const doProduto = ['--pl-sheet-border', '--pl-shell-border', '--pl-shell-height'];
    const comGanchos = { ...regras, tokens: [...regras.tokens, ...doProduto], definidasPeloProduto: doProduto };
    const arquivos = {
      'a.css':
        '.casca { --pl-shell-height: 100%; --pl-sheet-border: none; border-color: var(--pl-shell-border, var(--pl-color-border)); }',
    };

    expect(verificar(Object.keys(arquivos), comGanchos, (a) => arquivos[a]).map((a) => a.regra)).toEqual([]);
  });

  it('troca o nome antigo pelo atual', () => {
    const { regras: r, corrigido } = rodar({ 'a.css': '.x { color: var(--pl-text-2); }' });
    expect(r).toEqual(['token-antigo']);
    expect(corrigido.get('a.css')).toBe('.x { color: var(--pl-color-text-secondary); }');
  });

  it('acusa cor fixa e troca a que tem token igual', () => {
    const { achados, corrigido } = rodar({
      'a.css': '.x { border: 1px solid #E9E9E9; background: #fafafa; color: white; }',
    });
    expect(achados.map((a) => a.regra)).toEqual(['cor-fixa', 'cor-fixa', 'cor-fixa']);
    expect(achados[1].mensagem).toContain('Token mais próximo: `--pl-color-surface`');
    expect(corrigido.get('a.css')).toContain('1px solid var(--pl-color-border)');
  });

  it('só troca a cor quando o papel do token combina com a propriedade', () => {
    const { achados, corrigido } = rodar({ 'a.css': '.x { color: #ffffff; background: #ffffff; }' });
    expect(achados[0].mensagem).toContain('token de outro papel');
    expect(achados[0].correcao).toBeUndefined();
    expect(corrigido.get('a.css')).toBe('.x { color: #ffffff; background: var(--pl-color-surface); }');
  });

  it('não confunde texto e dado com cor', () => {
    const { regras: r } = rodar({
      'src/App.tsx': `${ESTILOS}const aviso = 'Seu pedido #4821 saiu para entrega.';\nconst el = <ColorField label="Cor" defaultValue="#ff6600" />;\n// color: #fff`,
    });
    expect(r).toEqual([]);
  });

  it('não lê como cor o número de um dado, e acusa o mesmo valor em estilo, em constante e no CSS', () => {
    const { achados } = rodar({
      'src/App.tsx':
        ESTILOS +
        [
          "const vendas = [{ id: 'v1', pedido: '#1042' }, { id: 'v2', pedido: '#1043' }];",
          'const a = <Linha numero="#1044" />;',
          "const b = <div style={{ color: '#1042' }} />;",
          "const GRAFITE = '#373435';",
          "const c = { total: '#000', corDeFundo: '#123456' };",
        ].join('\n'),
      'a.css': '.x { color: #1042; }',
    });

    expect(achados.map((a) => [a.arquivo, a.regra, a.linha])).toEqual([
      ['a.css', 'cor-fixa', 1],
      ['src/App.tsx', 'cor-fixa', 5],
      ['src/App.tsx', 'cor-fixa', 6],
      ['src/App.tsx', 'cor-fixa', 7],
      ['src/App.tsx', 'cor-fixa', 7],
    ]);
  });

  it('acusa cor em estilo inline e em bloco de CSS numa template string', () => {
    const { regras: r } = rodar({
      'src/App.tsx': `${ESTILOS}const a = <div style={{ color: '#26282a' }} />;\nconst b = \`\n  color: #111;\n  padding: 16px;\n\`;`,
    });
    expect(r).toEqual(['cor-fixa', 'cor-fixa', 'medida-fixa']);
  });

  it('tira a reserva depois de um token que existe, sem acusar o que há nela', () => {
    const { achados, corrigido } = rodar({
      'a.css':
        '.x { border-bottom: 1px solid var(--pl-color-border, #e2e2e2); padding: var(--pl-space-4 , 16px); box-shadow: var(--pl-sh-1, 0 1px 2px rgba(0,0,0,.1)); color: var(--pl-color-txt, #111); }',
    });
    expect(achados.map((a) => a.regra)).toEqual([
      'reserva-desnecessaria',
      'reserva-desnecessaria',
      'reserva-desnecessaria',
      'token-inexistente',
      'cor-fixa',
    ]);
    expect(achados[0].mensagem).toBe(
      'Reserva dispensável `#e2e2e2` em `var(--pl-color-border, …)`: o token está sempre definido com os estilos da biblioteca; a cor fixa da reserva também não acompanha o tema escuro. Forma equivalente: `var(--pl-color-border)`.',
    );
    expect(corrigido.get('a.css')).toBe(
      '.x { border-bottom: 1px solid var(--pl-color-border); padding: var(--pl-space-4); box-shadow: var(--pl-sh-1); color: var(--pl-color-txt, #111); }',
    );

    const inline = rodar({
      'src/App.tsx': `${ESTILOS}const a = <div style={{ borderBottom: '1px solid var(--pl-color-border, #e2e2e2)' }} />;`,
    });
    expect(inline.regras).toEqual(['reserva-desnecessaria']);
    expect(inline.corrigido.get('src/App.tsx')).toContain("borderBottom: '1px solid var(--pl-color-border)'");
  });

  it('troca a medida que tem token igual e deixa a que não tem', () => {
    const { regras: r, corrigido } = rodar({ 'a.css': '.x { padding: 16px 13px; width: 16px; border-radius: 8px; }' });
    expect(r).toEqual(['medida-fixa', 'medida-fixa']);
    expect(corrigido.get('a.css')).toBe(
      '.x { padding: var(--pl-space-4) 13px; width: 16px; border-radius: var(--pl-radius-md); }',
    );
  });

  it('acusa sombra fixa e aceita a do token', () => {
    const { regras: r } = rodar({
      'a.css':
        '.x { box-shadow: 0 1px 2px rgba(0,0,0,.1); } .y { box-shadow: var(--pl-sh-1); } .z { box-shadow: none; }',
    });
    expect(r).toEqual(['sombra-fixa']);
  });

  it('acusa HTML cru onde há peça, com a peça pelo tipo do input', () => {
    const { achados } = rodar({
      'src/App.tsx': `${ESTILOS}export const A = () => (<form><button onClick={() => x > 1}>Ok</button><input type="checkbox" /><input type="hidden" /><table /></form>);`,
    });
    expect(achados.map((a) => a.mensagem.match(/equivalente da biblioteca: `(\w+)`/)[1])).toEqual([
      'Button',
      'Checkbox',
      'Table',
    ]);
  });

  it('acusa data em campo de texto e período com dois DatePicker', () => {
    const { regras: r } = rodar({
      'src/App.tsx': `${ESTILOS}const a = <InputText label="Data de nascimento" />;\nconst b = <><DatePicker label="Data inicial" /><DatePicker label="Data final" /></>;\nconst c = <><DatePicker label="Admissão" /></>;`,
    });
    expect(r).toEqual(['data-em-texto', 'periodo-com-dois-campos']);
  });

  it('acusa a peça descontinuada', () => {
    const { achados } = rodar({ 'src/App.tsx': `${ESTILOS}const a = <AppShell.Panel />;` });
    expect(achados[0].mensagem).toBe('`AppShell.Panel` está descontinuado. Substituto: `Sidebar.Panel`.');
  });

  it('pede os estilos da biblioteca e acrescenta o reset que falta', () => {
    expect(rodar({ 'src/App.tsx': "import { Button } from '@plenustech/design-system';" }).regras).toEqual([
      'estilos-ausentes',
    ]);

    const { regras: r, corrigido } = rodar({
      'src/main.tsx':
        "import '@plenustech/design-system/styles.css';\nimport { Button } from '@plenustech/design-system';",
    });
    expect(r).toEqual(['reset-ausente']);
    expect(corrigido.get('src/main.tsx')).toBe(
      "import '@plenustech/design-system/styles.css';\nimport '@plenustech/design-system/reset.css';\nimport { Button } from '@plenustech/design-system';",
    );
  });

  it('não acusa o que está certo', () => {
    const { regras: r } = rodar({
      'src/main.tsx': ESTILOS,
      'src/App.tsx':
        "import { Button } from '@plenustech/design-system';\nexport const A = () => <Button style={{ padding: 'var(--pl-space-4)', color: 'var(--pl-color-text)' }}>Ok</Button>;",
      'src/a.css': '.x { gap: var(--pl-space-4); color: currentColor; background: transparent; }',
    });
    expect(r).toEqual([]);
  });

  it('sugere a folha do sistema onde o CSS desenha a barra de rolagem, uma vez por bloco', () => {
    const { achados } = rodar({
      'src/app.css': [
        '.lista {',
        '  scrollbar-width: thin;',
        '  scrollbar-color: gray transparent;',
        '}',
        '.lista::-webkit-scrollbar {',
        '  width: 8px;',
        '}',
        '.faixa { scrollbar-width: none; }',
        '.faixa::-webkit-scrollbar { display: none; }',
        '.painel { scrollbar-gutter: stable; scrollbar-width: auto; }',
        '/* pl-verificar-ignorar barra-de-rolagem */',
        '.mapa::-webkit-scrollbar { width: 12px; }',
      ].join('\n'),
    });
    const barra = achados.filter((a) => a.regra === 'barra-de-rolagem');

    expect(barra.map((a) => [a.linha, a.mensagem.includes('data-scrollbar="hidden"'), a.excecao])).toEqual([
      [2, false, undefined],
      [5, false, undefined],
      [8, true, undefined],
      [9, true, undefined],
      [12, false, 'linha'],
    ]);
    expect(barra[0].mensagem).toContain('@plenustech/design-system/scrollbar.css');
  });

  it('diz que a barra está escondida só quando ela inteira some', () => {
    const css = (texto) =>
      rodar({ 'src/app.css': texto })
        .achados.filter((a) => a.regra === 'barra-de-rolagem')
        .map((a) => a.mensagem.includes('escondida'));

    expect(css('.a::-webkit-scrollbar { width: 0rem; height: 0; }')).toEqual([true]);
    expect(css('.a::-webkit-scrollbar { display: NONE }')).toEqual([true]);
    expect(css('.a::-webkit-scrollbar { width: 0.5rem; }')).toEqual([false]);
    expect(css('.a::-webkit-scrollbar { width: 8px; height: 0; }')).toEqual([false]);
    expect(css('.a::-webkit-scrollbar-button { display: none; }')).toEqual([false]);
    expect(css('.a { content: "}"; scrollbar-width: none; }')).toEqual([true]);
    expect(css('[data-x="::-webkit-scrollbar"] { display: none; }')).toEqual([]);
  });

  it('acusa a barra desenhada ou escondida no estilo inline', () => {
    const inline = (estilo) =>
      rodar({ 'src/App.tsx': `${ESTILOS}const a = <div style={{ ${estilo} }} />;` }).achados.map((a) => [
        a.regra,
        a.mensagem.includes('escondida'),
      ]);

    expect(inline("overflowX: 'auto', scrollbarWidth: 'none'")).toEqual([['barra-de-rolagem', true]]);
    expect(inline("scrollbarWidth: 'thin'")).toEqual([['barra-de-rolagem', false]]);
    expect(inline("scrollbarWidth: 'auto', scrollbarGutter: 'stable'")).toEqual([]);
  });

  it('a scrollbar.css sem os estilos da biblioteca deixa os tokens de fora', () => {
    expect(rodar({ 'src/main.tsx': "import '@plenustech/design-system/scrollbar.css';" }).regras).toEqual([
      'estilos-ausentes',
    ]);
  });

  it('não acusa a importação da scrollbar.css', () => {
    expect(
      rodar({
        'src/main.tsx': `${ESTILOS}import '@plenustech/design-system/scrollbar.css';`,
        'src/app.css': "@import '@plenustech/design-system/scrollbar.css';",
      }).regras,
    ).toEqual([]);
  });

  it('excetua a linha marcada pelo produto, e a seguinte quando a marca está sozinha na linha', () => {
    const { achados, corrigido } = rodar({
      'a.css': [
        '/* pl-verificar-ignorar cor-fixa: cor do logotipo de parceiro */',
        '.logo { color: #ffffff; padding: 16px; }',
        '.x { border: 1px solid #e9e9e9; } /* pl-verificar-ignorar */',
        '.y { padding: 16px; }',
      ].join('\n'),
    });
    expect(achados.map((a) => [a.regra, a.linha, a.excecao])).toEqual([
      ['cor-fixa', 2, 'linha'],
      ['medida-fixa', 2, undefined],
      ['cor-fixa', 3, 'linha'],
      ['medida-fixa', 4, undefined],
    ]);
    expect(corrigido.get('a.css')).toContain('.logo { color: #ffffff; padding: var(--pl-space-4); }');
    expect(corrigido.get('a.css')).toContain('.x { border: 1px solid #e9e9e9; }');
    expect(corrigido.get('a.css')).toContain('.y { padding: var(--pl-space-4); }');
  });

  it('excetua a verificação desligada na configuração do produto', () => {
    const arquivos = { 'src/App.tsx': `${ESTILOS}export const A = () => <table />;` };
    const achados = verificar(Object.keys(arquivos), regras, (a) => arquivos[a], { desligar: ['html-cru'] });
    expect(achados.map((a) => [a.regra, a.excecao])).toEqual([['html-cru', 'configuracao']]);
  });

  const grafico = (jsx) => rodar({ 'src/App.tsx': `${ESTILOS}${jsx}` }).regras;

  it('acusa `showLegend` junto de `legend="none"`, e só com valores escritos', () => {
    expect(grafico('const a = <ChartBar legend="none" showLegend="onHover" />;')).toEqual(['legenda-sem-efeito']);
    expect(grafico("const a = <ChartPie legend={'none'} showLegend={'visible'} />;")).toEqual(['legenda-sem-efeito']);
    expect(
      grafico(
        'const a = [<ChartBar legend="none" showLegend="hidden" />, <ChartBar legend="none" showLegend={quando} />, <ChartBar legend="top" showLegend="onHover" />, <ChartWaterfall legend="none" showLegend="visible" />];',
      ),
    ).toEqual([]);
  });

  it('acusa a série desligada sem legenda na tela, uma vez por gráfico', () => {
    expect(grafico('const a = <ChartLine showLegend="hidden" legend="none" defaultHidden={[\'Meta\']} />;')).toEqual([
      'serie-sem-volta',
    ]);
    expect(grafico('const a = <ChartDonut legend="none" defaultHidden={[\'Outros\']} />;')).toEqual([
      'serie-sem-volta',
    ]);
    expect(grafico('const a = <ChartMap regions={r} showLegend="hidden" defaultHiddenClasses={[0]} />;')).toEqual([
      'serie-sem-volta',
    ]);
    expect(
      grafico(
        'const a = [<ChartLine showLegend="hidden" defaultHidden={[]} />, <ChartLine showLegend="hidden" defaultHidden={ocultas} />, <ChartLine showLegend="onHover" defaultHidden={[\'Meta\']} />];',
      ),
    ).toEqual([]);
  });

  it('acusa `segmentGap` sem faixas desenhadas no ChartGauge e no ChartBullet', () => {
    expect(grafico('const a = <ChartGauge segments={faixas} segmentStyle="hidden" segmentGap={2} />;')).toEqual([
      'vao-sem-efeito',
    ]);
    expect(grafico('const a = <ChartBullet value={1} segmentGap={2} />;')).toEqual(['vao-sem-efeito']);
    expect(
      grafico(
        'const a = [<ChartBullet segments={faixas} segmentGap={2} />, <ChartGauge {...props} segmentGap={2} />, <ChartGauge segmentGap={0} />, <ChartGauge segmentGap={vao} />];',
      ),
    ).toEqual([]);
  });

  it('acusa `intent="segment"` vencido por outra propriedade', () => {
    expect(grafico('const a = <ChartGauge segments={faixas} intent="segment" color="red" />;')).toContain(
      'cor-sem-efeito',
    );
    expect(grafico('const a = <ChartBullet segments={faixas} intent="segment" segmentPalette="tones" />;')).toEqual([
      'cor-sem-efeito',
    ]);
    expect(
      grafico(
        'const a = [<ChartBullet segments={faixas} intent="segment" />, <ChartBullet segments={faixas} intent="positive" segmentPalette="tones" />, <ChartGauge segments={faixas} intent="segment" colorBySegment />];',
      ),
    ).toEqual([]);
  });

  it('não acusa a cor que pode faltar nem o que um espalhamento posterior pode trocar', () => {
    expect(
      grafico(
        `const a = [<ChartGauge segments={f} intent="segment" color={cor} />,
          <ChartGauge segments={f} intent="segment" color={alerta ? 'red' : undefined} />,
          <ChartBar legend="none" showLegend="visible" {...props} />,
          <ChartBullet {...props} intent="segment" />,
          <ChartLine legend="none" defaultHidden={['Meta']} hidden={fora} onHiddenChange={setFora} />];`,
      ),
    ).toEqual([]);
  });

  it('acusa a cor da faixa sem faixas, e não a cor de reserva do `colorBySegment`', () => {
    expect(grafico('const a = <ChartBullet value={1} intent="segment" />;')).toEqual(['cor-sem-efeito']);
    expect(
      grafico('const a = <ChartGauge segments={f} value={1} colorBySegment color="var(--pl-color-primary)" />;'),
    ).not.toContain('cor-sem-efeito');
  });

  it('não acusa a função de outro lugar nem a série que o espalhamento pode controlar', () => {
    const estado = 'const [h, setH] = useState(false)';
    expect(
      grafico(`function A() {
        ${estado}
        const entrar = () => buscar()
        const alternar = () => { setH(!h) }
        return <div onMouseEnter={entrar}><ChartBar legend={h ? 'top' : 'none'} /></div>
      }`),
    ).toEqual([]);
    expect(
      grafico(`function P() { ${estado}; const entrar = () => setH(true); return <div onMouseEnter={entrar} />; }
      function T() { ${estado}; const entrar = () => buscar(); return <div onMouseEnter={entrar}><ChartBar legend={h ? 'top' : 'none'} /></div>; }`),
    ).toEqual([]);
    expect(
      grafico(`function A() {
        ${estado}
        const entrar = () => {
          if (ativo) { buscar(); }
          setH(true);
        };
        return <div onMouseEnter={entrar}><ChartBar legend={h ? 'top' : 'none'} /></div>;
      }`),
    ).toEqual(['legenda-a-mao']);
    expect(grafico('const A = (p) => <ChartLine {...p} legend="none" defaultHidden={[1]} />;')).toEqual([]);
  });

  it('a barra de rolagem não se confunde com rótulo, tipo, texto, comentário nem com um eixo só', () => {
    const codigo = `const r = { scrollbarWidth: 'Largura da barra', scrollbarColor: 'Cor da barra' };
      interface O { scrollbarWidth: 'thin' | 'none' }
      const e = "style={{ scrollbarWidth: 'none' }}";`;
    expect(grafico(codigo)).toEqual([]);
    expect(grafico("const s = { scrollbarColor: 'var(--pl-color-border) transparent' };")).toEqual([
      'barra-de-rolagem',
    ]);
    expect(rodar({ 'a.scss': '.a { color: inherit; }\n// &::-webkit-scrollbar { display: none; }' }).regras).toEqual(
      [],
    );
    expect(
      rodar({ 'a.css': '.g::-webkit-scrollbar:horizontal { height: 0; }' }).achados.map((a) =>
        a.mensagem.includes('escondida'),
      ),
    ).toEqual([false]);
  });

  it('a alternativa da série sem volta inclui o lado quando `legend` é `none`', () => {
    const mensagem = (jsx) => rodar({ 'src/App.tsx': `${ESTILOS}const a = ${jsx};` }).achados[0].mensagem;
    expect(mensagem('<ChartLine legend="none" defaultHidden={[1]} />')).toContain('`legend` com o lado');
    expect(mensagem('<ChartLine showLegend="hidden" defaultHidden={[1]} />')).not.toContain('com o lado');
  });

  it('a legenda à mão vale no próprio gráfico e por função com nome, e não fora do elemento nem só para trocar o lado', () => {
    const estado = 'const [h, setH] = useState(false);';
    expect(
      grafico(
        `function A() { ${estado} return <ChartBar onMouseEnter={() => setH(true)} legend={h ? 'top' : 'none'} />; }`,
      ),
    ).toEqual(['legenda-a-mao']);
    expect(
      grafico(
        `function A() { ${estado} const entrar = () => setH(true); return <div onMouseOver={entrar}><ChartBar legend={h === true ? 'top' : 'none'} /></div>; }`,
      ),
    ).toEqual(['legenda-a-mao']);
    expect(
      grafico(
        `function A() { ${estado} return <div><ChartBar legend={h ? 'top' : 'none'} /></div>; }
         function B() { ${estado} return <div onMouseEnter={() => setH(true)}><ChartBar legend={h ? 'right' : 'bottom'} /></div>; }`,
      ),
    ).toEqual([]);
  });

  it('acusa a legenda alternada por estado de ponteiro do elemento em volta', () => {
    const tela = (jsx) =>
      grafico(
        `function A() { const [sobre, setSobre] = useState(false); const [aberto] = useState(false); return ${jsx}; }`,
      );

    expect(
      tela("<div onMouseEnter={() => setSobre(true)}><div /><ChartBar legend={sobre ? 'bottom' : 'none'} /></div>"),
    ).toEqual(['legenda-a-mao']);
    expect(
      tela(
        "<Card onPointerEnter={() => setSobre(true)}><ChartGauge showLegend={!sobre ? 'hidden' : 'visible'} /></Card>",
      ),
    ).toEqual(['legenda-a-mao']);
    expect(
      tela("<div><span onMouseEnter={() => setSobre(true)} /><ChartBar legend={sobre ? 'top' : 'none'} /></div>"),
    ).toEqual([]);
    expect(
      tela("<div onMouseEnter={() => setSobre(true)}><ChartBar legend={aberto ? 'top' : 'none'} /></div>"),
    ).toEqual([]);
  });

  describe('ChartTimeline', () => {
    const IMPORTA = "import { ChartTimeline } from '@plenustech/design-system';\n";
    const tela = (jsx) => rodar({ 'src/App.tsx': `${ESTILOS}${IMPORTA}${jsx}` }).regras;

    it('acusa `virtualized` sem `height`', () => {
      expect(tela('const a = <ChartTimeline rows={r} virtualized />;')).toEqual(['virtualizacao-sem-altura']);
      expect(tela('const a = <ChartTimeline rows={r} virtualized={true} />;')).toEqual(['virtualizacao-sem-altura']);
      expect(
        tela(
          'const a = [<ChartTimeline virtualized height={480} />, <ChartTimeline virtualized={muitas} />, <ChartTimeline virtualized={false} />, <ChartTimeline virtualized {...p} />];',
        ),
      ).toEqual([]);
    });

    it('não acusa componente homônimo, de outro pacote ou sem importação da biblioteca', () => {
      const jsx = 'const a = <ChartTimeline virtualized overscan={2} />;';
      expect(rodar({ 'src/App.tsx': `${ESTILOS}import { ChartTimeline } from './graficos';\n${jsx}` }).regras).toEqual(
        [],
      );
      expect(rodar({ 'src/App.tsx': `${ESTILOS}${jsx}` }).regras).toEqual([]);
      expect(
        rodar({
          'src/App.tsx': `${ESTILOS}import { Card, ChartTimeline as Linha } from '@plenustech/design-system';\nconst a = <Linha virtualized />;`,
        }).regras,
      ).toEqual(['virtualizacao-sem-altura']);
    });

    it('acusa o período controlado sem aviso de mudança', () => {
      expect(tela('const a = <ChartTimeline zoomable visibleRange={{ start: a, end: b }} />;')).toEqual([
        'periodo-travado',
      ]);
      expect(
        tela(
          'function A() { const [periodo] = useState<Periodo | null>(null); return <ChartTimeline zoomable visibleRange={periodo} />; }',
        ),
      ).toEqual(['periodo-travado']);
      expect(
        tela(
          `const a = [<ChartTimeline zoomable visibleRange={periodo} />,
            <ChartTimeline zoomable visibleRange={p.periodo} />,
            <ChartTimeline zoomable visibleRange={null} onVisibleRangeChange={guardar} />,
            <ChartTimeline visibleRange={{ start: a, end: b }} />,
            <ChartTimeline zoomable defaultVisibleRange={{ start: a, end: b }} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa `dependencies` com intervalos literais sem `key`', () => {
      const dependencias = "series={s} dependencies={[{ from: 'a', to: 'b' }]}";
      expect(
        tela(
          `const a = <ChartTimeline ${dependencias} segments={[{ row: 'r', start: 0, end: 1 }, { row: 's', start: 1, end: 2, label: 'key: x' }]} />;`,
        ),
      ).toEqual(['dependencia-sem-chave']);
      expect(
        tela(
          `const a = [<ChartTimeline ${dependencias} segments={[{ key: 'a' }, { key: 'b' }, { row: 'r' }]} />,
            <ChartTimeline ${dependencias} segments={[{ row: 'r', key }]} />,
            <ChartTimeline ${dependencias} segments={[{ ...etapa }]} />,
            <ChartTimeline ${dependencias} segments={[criar(1)]} />,
            <ChartTimeline ${dependencias} segments={etapas} />,
            <ChartTimeline ${dependencias} segments={[{ row: 'r' }].concat(resto)} />,
            <ChartTimeline ${dependencias} segments={[{ row: 'r' }]} milestones={marcos} />,
            <ChartTimeline series={s} dependencies={[]} segments={[{ row: 'r' }]} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa leituras sem faixas e leituras junto de intervalos ou estados literais', () => {
      expect(tela('const a = <ChartTimeline readings={leituras} />;')).toEqual(['leituras-sem-faixas']);
      expect(tela('const a = <ChartTimeline readings={[{ row: 1 }]} thresholds={f} states={[{ row: 1 }]} />;')).toEqual(
        ['leituras-em-conflito'],
      );
      expect(
        tela(
          `const a = [<ChartTimeline readings={leituras} thresholds={faixas} segments={etapas} />,
            <ChartTimeline readings={modo ? leituras : undefined} thresholds={faixas} segments={[{ row: 1 }]} />,
            <ChartTimeline readings={[{ row: 1 }]} thresholds={faixas} segments={[]} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa `series` esquecida, menos quando as leituras bastam', () => {
      expect(tela('const a = <ChartTimeline rows={r} segments={etapas} />;')).toEqual(['series-ausentes']);
      expect(tela('const a = <ChartTimeline readings={l} thresholds={t} milestones={m} />;')).toEqual([
        'series-ausentes',
      ]);
      expect(
        tela(
          `const a = [<ChartTimeline segments={etapas} series={s} />, <ChartTimeline readings={l} thresholds={t} />,
            <ChartTimeline readings={l} thresholds={t} segments={etapas} />, <ChartTimeline segments={etapas} {...p} />,
            <ChartTimeline rows={r} segments={[]} />];`,
        ),
      ).toEqual([]);
    });

    it('lê até o fim a tag com aspas escapadas', () => {
      expect(
        tela("const a = <ChartTimeline virtualized title={'Caixa d\\'água'} rows={r} series={s} height={480} />;"),
      ).toEqual([]);
      expect(
        tela(
          "const a = <ChartTimeline readings={l} formatReading={(v) => v + ' m d\\'água'} thresholds={t} zoomable minVisibleRange={1} />;",
        ),
      ).toEqual([]);
      expect(tela('const a = <ChartTimeline title="C:\\" virtualized />;')).toEqual(['virtualizacao-sem-altura']);
    });

    it('segue a constante do arquivo e a importação inteira, e cala quando o nome pode ser outro', () => {
      const etapas = "const etapas = [{ row: 'r', start: 0, end: 1, label: 'Em análise...' }];\n";
      const grafico = "<ChartTimeline series={s} segments={etapas} dependencies={[{ from: 'a', to: 'b' }]} />";
      expect(tela(`${etapas}const a = ${grafico};`)).toEqual(['dependencia-sem-chave']);
      expect(tela(`${etapas}function A({ etapas }) { return ${grafico}; }`)).toEqual([]);
      expect(
        rodar({
          'src/App.tsx': `${ESTILOS}import * as DS from '@plenustech/design-system';\nconst a = <DS.ChartTimeline virtualized />;`,
        }).regras,
      ).toEqual(['virtualizacao-sem-altura']);
    });

    it('acusa a ponta que não existe e a dependência sem onde apontar', () => {
      const intervalos = "series={s} segments={[{ key: 'a' }, { key: 'b' }]}";
      const { achados } = rodar({
        'src/App.tsx': `${ESTILOS}${IMPORTA}const a = <ChartTimeline ${intervalos} dependencies={[{ from: 'a', to: 'c' }]} />;`,
      });
      expect(achados.map((a) => a.regra)).toEqual(['dependencia-sem-chave']);
      expect(achados[0].mensagem).toContain('`c`');
      expect(tela('const a = <ChartTimeline series={s} states={e} dependencies={d} />;')).toEqual([
        'dependencia-sem-chave',
      ]);
      expect(
        tela(
          `const a = [<ChartTimeline ${intervalos} dependencies={[{ from: 'a', to: 'b' }]} />,
            <ChartTimeline ${intervalos} milestones={m} dependencies={[{ from: 'a', to: 'c' }]} />,
            <ChartTimeline series={s} segments={[{ key: id }]} dependencies={[{ from: 'a', to: 'c' }]} />,
            <ChartTimeline series={s} segments={[{ ['key']: 'a' }]} dependencies={[{ from: 'a', to: 'c' }]} />,
            <ChartTimeline series={s} segments={etapas} dependencies={[{ from: 'a', to: 'c' }]} />,
            <ChartTimeline series={s} states={e} milestones={m} dependencies={d} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa o período travado por estado, memória, constante ou unidade trocada, só na mesma função', () => {
      const tag = '<ChartTimeline zoomable visibleRange={periodo} />';
      for (const origem of [
        'const [periodo] = useState(() => ({ start: a, end: b }));',
        'const periodo = useMemo(() => ({ start: a, end: b }), [a, b]);',
      ]) {
        expect(tela(`function A() { ${origem} return ${tag}; }`)).toEqual(['periodo-travado']);
      }
      expect(tela(`const periodo = { start: 1, end: 2 };\nconst a = ${tag};`)).toEqual(['periodo-travado']);
      expect(
        tela('const a = <ChartTimeline zoomable timeScale="dayHours" minVisibleRange={60 * 60 * 1000} />;'),
      ).toEqual(['periodo-travado']);
      expect(
        tela(
          `function B() { const [periodo] = useState(null); return periodo; }\nfunction A({ periodo }) { return ${tag}; }`,
        ),
      ).toEqual([]);
      expect(tela('const a = <ChartTimeline zoomable timeScale="dayHours" minVisibleRange={0.5} />;')).toEqual([]);
    });

    it('acusa combinações que se anulam', () => {
      expect(tela('const a = <ChartTimeline readings={l} thresholds={[]} />;')).toEqual(['leituras-sem-faixas']);
      for (const props of [
        'onVisibleRangeChange={f}',
        'dependencies={d} showDependencies="hidden" onDependencyClick={f}',
        'dependencies={d} showDependencies="onHover" highlightDependencies="none"',
      ]) {
        expect(tela(`const a = <ChartTimeline ${props} />;`)).toEqual(['cronograma-sem-efeito']);
      }
    });

    it('acusa, numa sugestão por elemento, o que está sem efeito', () => {
      const { achados } = rodar({
        'src/App.tsx': `${ESTILOS}${IMPORTA}const a = <ChartTimeline showZoomControls={false} minVisibleRange={1} overscan={8} onDependencyClick={f} onMilestoneClick={f} thresholds={t} />;`,
      });
      expect(achados.map((a) => a.regra)).toEqual(['cronograma-sem-efeito']);
      for (const propriedade of [
        'showZoomControls',
        'minVisibleRange',
        'overscan',
        'onDependencyClick',
        'onMilestoneClick',
        'thresholds',
      ]) {
        expect(achados[0].mensagem).toContain(`\`${propriedade}\``);
      }
    });

    it('não acusa o que tem o requisito escrito, dinâmico ou por espalhamento', () => {
      expect(
        tela(
          `const a = [<ChartTimeline zoomable showZoomControls={false} minVisibleRange={1} />,
            <ChartTimeline zoomable={pode} showZoomControls={false} />,
            <ChartTimeline minVisibleRange={1} visibleRange={periodo} />,
            <ChartTimeline virtualized height={400} overscan={8} />,
            <ChartTimeline dependencies={d} onDependencyClick={f} showDependencies="onHover" />,
            <ChartTimeline series={s} milestones={m} onMilestoneClick={f} />,
            <ChartTimeline readings={l} thresholds={t} formatReading={f} />,
            <ChartTimeline {...props} showZoomControls={false} overscan={2} />];`,
        ),
      ).toEqual([]);
    });
  });

  describe('zoom dos gráficos cartesianos', () => {
    const IMPORTA =
      "import { ChartArea, ChartBar, ChartCombo, ChartLine, ChartScatter, ChartWaterfall } from '@plenustech/design-system';\n";
    const tela = (jsx) => rodar({ 'src/App.tsx': `${ESTILOS}${IMPORTA}${jsx}` }).regras;

    it('acusa a faixa controlada sem aviso de mudança', () => {
      for (const grafico of ['ChartLine', 'ChartArea', 'ChartBar', 'ChartCombo']) {
        expect(tela(`const a = <${grafico} zoomable visibleRange={{ start: 0, end: 5 }} />;`)).toEqual([
          'faixa-travada',
        ]);
      }
      expect(
        tela('function A() { const [faixa] = useState(null); return <ChartLine zoomable visibleRange={faixa} />; }'),
      ).toEqual(['faixa-travada']);
      expect(
        tela(
          `function A() { const [faixa, setFaixa] = useState(null);
            const B = ({ faixa }) => <ChartLine zoomable visibleRange={faixa} />;
            return <B faixa={faixa} />; }`,
        ),
      ).toEqual([]);
      expect(
        tela(
          `const a = [<ChartLine zoomable visibleRange={faixa} />,
            <ChartLine zoomable visibleRange={p.faixa} />,
            <ChartLine zoomable visibleRange={null} onVisibleRangeChange={guardar} />,
            <ChartLine visibleRange={{ start: 0, end: 5 }} />,
            <ChartLine zoomable={pode} visibleRange={null} />,
            <ChartLine zoomable visibleRange={null} {...p} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa a faixa escrita com datas ou textos', () => {
      expect(tela("const a = <ChartBar defaultVisibleRange={{ start: 'jan', end: 'mar' }} />;")).toEqual([
        'faixa-sem-indice',
      ]);
      expect(
        tela('const a = <ChartBar defaultVisibleRange={{ start: new Date(2027, 0, 1), end: 5 }} zoomable />;'),
      ).toEqual(['faixa-sem-indice']);
      expect(tela("const a = <ChartBar defaultVisibleRange={{ start: Date.parse('2027-01-01'), end: 5 }} />;")).toEqual(
        ['faixa-sem-indice'],
      );
      expect(
        tela("const inicial = { start: 'jan', end: 5 };\nconst a = <ChartBar defaultVisibleRange={inicial} />;"),
      ).toEqual(['faixa-sem-indice']);
      expect(
        tela(
          `const a = [<ChartBar defaultVisibleRange={{ start: 0, end: 5 }} />,
            <ChartBar defaultVisibleRange={{ start: primeiro, end: meses.indexOf('mar') }} />,
            <ChartBar defaultVisibleRange={{ start: new Date().getMonth(), end: 11 }} />,
            <ChartBar defaultVisibleRange={{ start: indiceDe({ start: 'jan', ano: 26 }), end: 11 }} />,
            <ChartBar defaultVisibleRange={faixaDe('jan')} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa o zoom sem botões nem alternativa sem arrasto', () => {
      expect(tela('const a = <ChartLine zoomable showZoomControls={false} />;')).toEqual(['zoom-sem-alternativa']);
      expect(tela('const a = <ChartLine zoomable showZoomControls={false} overview />;')).toEqual([
        'zoom-sem-alternativa',
      ]);
      expect(
        tela('const a = <ChartLine zoomable showZoomControls={false} defaultVisibleRange={{ start: 0, end: 5 }} />;'),
      ).toEqual(['zoom-sem-alternativa']);
      expect(
        tela(
          `const a = [<ChartLine zoomable showZoomControls={false} visibleRange={f} onVisibleRangeChange={g} />,
            <ChartLine zoomable showZoomControls={botoes} />,
            <ChartLine zoomable showZoomControls={false} {...p} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa o que está sem efeito, numa sugestão por elemento', () => {
      const { achados } = rodar({
        'src/App.tsx': `${ESTILOS}${IMPORTA}const a = <ChartLine overview showZoomControls={false} minVisibleCategories={4} onVisibleRangeChange={f} />;`,
      });
      expect(achados.map((a) => a.regra)).toEqual(['zoom-sem-efeito']);
      for (const propriedade of ['overview', 'showZoomControls', 'minVisibleCategories', 'onVisibleRangeChange']) {
        expect(achados[0].mensagem).toContain(`\`${propriedade}\``);
      }
      expect(
        tela('const a = <ChartArea visibleRange={{ start: 0, end: 5 }} defaultVisibleRange={{ start: 0, end: 2 }} />;'),
      ).toEqual(['zoom-sem-efeito']);
    });

    it('não acusa o requisito escrito ou dinâmico, nem o mínimo que ajusta a faixa', () => {
      expect(
        tela(
          `const a = [<ChartLine zoomable overview minVisibleCategories={4} />,
            <ChartLine zoomable={pode} overview />,
            <ChartLine minVisibleCategories={4} visibleRange={f} />,
            <ChartLine minVisibleCategories={4} defaultVisibleRange={{ start: 0, end: 1 }} />,
            <ChartLine overview={false} />,
            <ChartLine visibleRange={f} defaultVisibleRange={g} />,
            <ChartLine overview {...p} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa zoom em gráfico que não o tem', () => {
      expect(tela('const a = <ChartScatter zoomable />;')).toEqual(['zoom-indisponivel']);
      expect(tela('const a = <ChartWaterfall overview visibleRange={f} />;')).toEqual(['zoom-indisponivel']);
      expect(tela('const a = [<ChartScatter zoomable={false} />, <ChartWaterfall {...p} zoomable={pode} />];')).toEqual(
        [],
      );
    });

    it('não acusa componente de outro pacote nem os com zoom próprio', () => {
      const jsx = 'const a = <ChartScatter zoomable />;';
      expect(rodar({ 'src/App.tsx': `${ESTILOS}import { ChartScatter } from './graficos';\n${jsx}` }).regras).toEqual(
        [],
      );
      expect(
        rodar({
          'src/App.tsx': `${ESTILOS}import { ChartMap, ChartTimeline } from '@plenustech/design-system';\nconst a = [<ChartMap zoomable />, <ChartTimeline zoomable showZoomControls={false} />];`,
        }).regras,
      ).toEqual([]);
    });
  });

  describe('paleta, menu de contexto e painéis', () => {
    const IMPORTA = "import { CommandPalette, ContextMenu, Menu, Splitter } from '@plenustech/design-system';\n";
    const tela = (jsx) => rodar({ 'src/App.tsx': `${ESTILOS}${IMPORTA}${jsx}` }).regras;
    const DOIS = '<Splitter.Panel label="a">A</Splitter.Panel><Splitter.Panel label="b">B</Splitter.Panel>';

    it('acusa painel sem nome e recolhimento sem collapsible', () => {
      expect(
        tela('const a = <Splitter><Splitter.Panel>A</Splitter.Panel><Splitter.Panel label="b" /></Splitter>;'),
      ).toEqual(['painel-sem-nome']);
      expect(
        tela(
          `const a = <Splitter><Splitter.Panel label="a" collapsedSize={32} /><Splitter.Panel label="b" collapsible={false} onCollapsedChange={f} /></Splitter>;`,
        ),
      ).toEqual(['painel-sem-efeito', 'painel-sem-efeito']);
      expect(
        tela(
          `const a = <Splitter><Splitter.Panel {...p} /><Splitter.Panel label="b" collapsible collapsedSize={32} />
            <Splitter.Panel label={nome} collapsible={pode} onCollapsedChange={f} /></Splitter>;`,
        ),
      ).toEqual([]);
    });

    it('acusa menos de dois painéis literais', () => {
      expect(tela('const a = <Splitter><Splitter.Panel label="a">A</Splitter.Panel></Splitter>;')).toEqual([
        'paineis-insuficientes',
      ]);
      expect(tela('const a = <Splitter />;')).toEqual(['paineis-insuficientes']);
      expect(
        tela(
          `const a = [<Splitter>{paineis}</Splitter>,
            <Splitter><Splitter.Panel label="a" />{extra}</Splitter>,
            <Splitter><Splitter.Panel label="a" /><PainelDoProduto /></Splitter>,
            <Splitter>
              {/* navegação */}
              <Splitter.Panel label="a"><Splitter orientation="vertical">${DOIS}</Splitter></Splitter.Panel>
              <Splitter.Panel label="b">Texto com 'aspas' e <b>marca</b></Splitter.Panel>
            </Splitter>,
            <Splitter {...p} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa tamanhos controlados que não mudam', () => {
      expect(tela(`const a = <Splitter sizes={tamanhos}>${DOIS}</Splitter>;`)).toEqual(['paineis-travados']);
      expect(
        tela(
          `const a = [<Splitter sizes={t} onSizesChange={f}>${DOIS}</Splitter>,
            <Splitter sizes={t} onSizesCommit={f}>${DOIS}</Splitter>,
            <Splitter sizes={t} disabled>${DOIS}</Splitter>,
            <Splitter defaultSizes={t}>${DOIS}</Splitter>];`,
        ),
      ).toEqual([]);
    });

    it('acusa atalho da paleta que não abre como escrito ou é do navegador', () => {
      for (const atalho of ['Ctrl K', 'Ctrl-K', 'Win+K', 'cmd+k', '⌘K']) {
        expect(tela(`const a = <CommandPalette items={i} label="x" shortcut="${atalho}" />;`)).toEqual([
          'atalho-invalido',
        ]);
      }
      for (const atalho of ['Mod+N', 'Ctrl+T', 'Mod+Shift+W']) {
        expect(tela(`const a = <CommandPalette items={i} shortcut="${atalho}" />;`)).toEqual(['atalho-reservado']);
      }
      for (const atalho of [
        'Mod+K',
        'Ctrl + K',
        '⌘K, Ctrl+K',
        'Mod+Shift+P',
        'Mod+Alt+N',
        '?',
        'F2',
        'Mod++',
        'Mod+,',
      ]) {
        expect(tela(`const a = <CommandPalette items={i} shortcut="${atalho}" />;`)).toEqual([]);
      }
    });

    it('acusa propriedade sem efeito na paleta e no menu de contexto', () => {
      expect(tela('const a = <CommandPalette items={i} searchDelay={400} />;')).toEqual(['paleta-sem-efeito']);
      expect(tela('const a = <CommandPalette items={i} shortcutInFields={false} />;')).toEqual(['paleta-sem-efeito']);
      expect(tela('const a = <CommandPalette items={i} loading={carregando} />;')).toEqual([]);
      expect(tela('const a = <CommandPalette items={i} searchDelay={400} {...p} />;')).toEqual([]);
      expect(
        tela(
          'const a = <ContextMenu items={i} label="x" longPress={false} longPressDelay={300}><div /></ContextMenu>;',
        ),
      ).toEqual(['menu-de-contexto-sem-efeito']);
      expect(tela('const a = <ContextMenu items={i} label="x" placement="top"><div /></ContextMenu>;')).toEqual([
        'menu-de-contexto-sem-efeito',
      ]);
      expect(tela('const a = <ContextMenu items={i} label="x" longPressDelay={300}><div /></ContextMenu>;')).toEqual(
        [],
      );
    });

    it('acusa elemento solto entre os painéis', () => {
      expect(tela('const a = <Splitter><div>A</div><div>B</div></Splitter>;')).toEqual(['filho-fora-de-painel']);
      expect(tela(`const a = <Splitter>${DOIS}<p>nota</p></Splitter>;`)).toEqual(['filho-fora-de-painel']);
      expect(
        tela(
          `const a = <Splitter><Splitter.Panel label="a"><div>A</div></Splitter.Panel><PainelDoProduto /><Splitter.Panel label="b" /></Splitter>;`,
        ),
      ).toEqual([]);
    });

    it('acusa a paleta controlada que não fecha', () => {
      expect(tela('const a = <CommandPalette items={i} open={aberta} />;')).toEqual(['paleta-travada']);
      expect(
        tela(
          `const a = [<CommandPalette items={i} open={aberta} onOpenChange={f} />, <CommandPalette items={i} defaultOpen />,
            <CommandPalette items={i} open={aberta} {...p} />, <CommandPalette items={i} open={false} />];`,
        ),
      ).toEqual([]);
    });

    it('lê o atalho em constante e o painel desestruturado', () => {
      expect(tela("const ATALHO = 'Ctrl K';\nconst a = <CommandPalette items={i} shortcut={ATALHO} />;")).toEqual([
        'atalho-invalido',
      ]);
      expect(tela("const ATALHO = 'Mod+K';\nconst a = <CommandPalette items={i} shortcut={ATALHO} />;")).toEqual([]);
      expect(tela('const a = <CommandPalette items={i} shortcut={atalho} />;')).toEqual([]);
      for (const declara of ['const { Panel } = Splitter;', 'const Panel = Splitter.Panel;']) {
        expect(tela(`${declara}\nconst a = <Splitter><Panel>A</Panel><Panel label="b" /></Splitter>;`)).toEqual([
          'painel-sem-nome',
        ]);
      }
      expect(tela('const { Panel } = Outro;\nconst a = <Panel>A</Panel>;')).toEqual([]);
    });

    it('acusa fragmento como alvo do menu de contexto', () => {
      expect(tela('const a = <ContextMenu items={i} label="x">\n  <>\n    <p />\n  </>\n</ContextMenu>;')).toEqual([
        'menu-de-contexto-alvo',
      ]);
      expect(tela('const a = <ContextMenu items={i} label="x"><div><></></div></ContextMenu>;')).toEqual([]);
    });

    it('acusa item com lista e ação, também em constante e seção', () => {
      const item = "{ key: 'm', label: 'Mover', onSelect: () => mover(), items: [{ key: 'a', label: 'A' }] }";
      for (const jsx of [
        `const a = <Menu label="x" items={[${item}]}><button /></Menu>;`,
        `const ITENS = [{ key: 'g', items: [${item}] }];\nconst a = <CommandPalette items={ITENS} />;`,
        `const a = <ContextMenu label="x" items={[${item}]}><div /></ContextMenu>;`,
        `const a = <ContextMenu label="x" items={(alvo) => [${item}]}><div /></ContextMenu>;`,
        `const a = <Menu label="x" items={useMemo(() => [${item}], [mover])}><button /></Menu>;`,
        `const a = <CommandPalette items={[{ key: 'm', label: 'M', href: '/m', items: [{ key: 'a', label: 'A' }] }]} />;`,
      ]) {
        expect(tela(jsx).filter((regra) => regra !== 'html-cru')).toEqual(['item-com-lista-e-acao']);
      }
      expect(
        tela(
          `const a = <CommandPalette items={[{ key: 'g', items: [{ key: 'a', label: 'A', onSelect: f }] },
            { key: 'm', label: 'M', items: [{ key: 'b', label: 'B' }] }]} />;`,
        ),
      ).toEqual([]);
    });

    it('não acusa componente de outro pacote', () => {
      expect(
        rodar({
          'src/App.tsx': `${ESTILOS}import { Splitter, CommandPalette } from 'outro';\nconst a = [<Splitter />, <CommandPalette shortcut="Ctrl K" />];`,
        }).regras,
      ).toEqual([]);
    });
  });

  describe('árvore, grupo de links, ladrilho e aviso', () => {
    const IMPORTA = "import { Alert, Card, IconTile, LinkList, SortableList } from '@plenustech/design-system';\n";
    const tela = (jsx) => rodar({ 'src/App.tsx': `${ESTILOS}${IMPORTA}${jsx}` }).regras;

    it('acusa propriedade de árvore sem onMove, também pelos itens', () => {
      for (const props of [
        'canDrop={p}',
        'autoScroll={false}',
        'group="g" listId="a"',
        'expandedKeys={k}',
        'defaultExpandedKeys={[]}',
      ]) {
        expect(tela(`const a = <SortableList items={i} label="x" onReorder={r} ${props} />;`)).toEqual([
          'arvore-sem-onmove',
        ]);
      }
      expect(
        tela(
          "const ITENS = [{ key: 'a', title: 'A', children: [] }];\nconst a = <SortableList items={ITENS} label=\"x\" onReorder={r} />;",
        ),
      ).toEqual(['arvore-sem-onmove']);
      expect(
        tela(
          `const a = [<SortableList items={i} onReorder={r} moveMenu level={1} />, <SortableList items={[{ key: 'a', level: 2 }]} onReorder={r} />,
            <SortableList items={i} canDrop={p} {...resto} />, <SortableList items={i} onMove={m} canDrop={p} autoScroll={false} />];`,
        ),
      ).toEqual([]);
    });

    it('lê os itens guardados em useState e useMemo', () => {
      const FILHOS = "[{ key: 'a', title: 'A', children: [] }]";
      const uso = 'return <SortableList items={itens} label="x" onReorder={r} />;';
      for (const codigo of [
        `function A() { const [itens, setItens] = useState(${FILHOS}); ${uso} }`,
        `const INICIAL: SortableListItem[] = ${FILHOS};\nfunction A() { const [itens, setItens] = useState<readonly SortableListItem[]>(INICIAL); ${uso} }`,
        `function A() { const itens = useMemo(() => ${FILHOS}, []); ${uso} }`,
      ]) {
        expect(tela(codigo)).toEqual(['arvore-sem-onmove']);
      }
      expect(tela(`function A() { const [itens] = useState([{ key: 'a', level: 2 }]); ${uso} }`)).toEqual([]);
      expect(tela(`function A() { const [itens] = useState(ler()); ${uso} }`)).toEqual([]);
    });

    it('acusa o que não vale na árvore', () => {
      expect(
        tela("const a = <SortableList items={[{ key: 'a', level: 2 }]} onMove={x ? m : undefined} onReorder={r} />;"),
      ).toEqual([]);
      expect(
        tela(
          'const a = <SortableList items={i} onMove={(m) => set((s) => moveTreeItem(s ?? [], m))} onReorder={r} />;',
        ),
      ).toEqual(['arvore-sem-efeito']);
      expect(
        tela(
          'const a = <SortableList items={i} onMove={m} expandedKeys={k} defaultExpandedKeys={[]} onExpandedKeysChange={f} />;',
        ),
      ).toEqual(['arvore-sem-efeito']);
      expect(tela('const a = <SortableList items={i} onMove={m} onReorder={r} />;')).toEqual(['arvore-sem-efeito']);
      expect(
        tela("const a = <SortableList items={[{ key: 'a', children: [{ key: 'b', level: 2 }] }]} onMove={m} />;"),
      ).toEqual(['arvore-sem-efeito']);
      expect(tela('const a = <SortableList items={i} onMove={x ? m : undefined} onReorder={r} />;')).toEqual([]);
      expect(tela('const a = <SortableList items={i} onMove={m} group="g" />;')).toEqual(['arvore-grupo-sem-id']);
      expect(tela('const a = <SortableList items={i} onMove={m} expandedKeys={k} />;')).toEqual(['arvore-travada']);
      expect(
        tela(
          'const a = <SortableList items={i} onMove={m} group="g" listId="a" expandedKeys={k} onExpandedKeysChange={f} />;',
        ),
      ).toEqual([]);
    });

    it('aceita o modo controlado que é condicional', () => {
      expect(
        tela(
          `const a = [<SortableList items={i} onMove={m} expandedKeys={c ? k : undefined} defaultExpandedKeys={[]} onExpandedKeysChange={f} />,
            <LinkList.Group title="a" collapsible expanded={c ? e : undefined} defaultExpanded onExpandedChange={f} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa o grupo de links sem efeito, travado ou aninhado', () => {
      expect(tela('const a = <LinkList.Group title="a" defaultExpanded />;')).toEqual(['grupo-de-links-sem-efeito']);
      expect(tela('const a = <LinkList.Group title="a" collapsible={false} expanded={e} />;')).toEqual([
        'grupo-de-links-sem-efeito',
      ]);
      expect(tela('const a = <LinkList.Group title="a" collapsible expanded={e} />;')).toEqual([
        'grupo-de-links-travado',
      ]);
      expect(
        tela('const a = <LinkList.Group title="a" collapsible expanded={e} onExpandedChange={f} defaultExpanded />;'),
      ).toEqual(['grupo-de-links-sem-efeito']);
      expect(
        tela('const a = <LinkList><LinkList.Group title="a"><LinkList.Group title="b" /></LinkList.Group></LinkList>;'),
      ).toEqual(['grupo-de-links-aninhado']);
      expect(
        tela(
          `const a = <LinkList><LinkList.Group title="a" /><LinkList.Group title="b" collapsible={c} defaultExpanded></LinkList.Group>
            <LinkList.Group title="c" collapsible expanded={e} onExpandedChange={f} /></LinkList>;`,
        ),
      ).toEqual([]);
    });

    it('acusa ladrilho sem ícone, tom sem ícone e fechamento sem onDismiss', () => {
      expect(tela('const a = <IconTile tone="info" />;')).toEqual(['ladrilho-sem-icone']);
      expect(tela('const a = <IconTile icon={null} />;')).toEqual(['ladrilho-sem-icone']);
      expect(tela('const a = <IconTile icon={x ? <i /> : null} />;')).toEqual([]);
      expect(tela('const a = <Card.Header title="t" icon={false} iconTone="info" />;')).toEqual(['tom-sem-icone']);
      expect(tela('const a = <Card.Header title="t" iconTone="info" />;')).toEqual(['tom-sem-icone']);
      expect(tela('const a = <Alert dismissLabel="Fechar" />;')).toEqual(['fechar-sem-efeito']);
      expect(tela('const a = <Alert returnFocusRef={ref}>x</Alert>;')).toEqual(['fechar-sem-efeito']);
      expect(
        tela(
          `const a = [<IconTile icon={<i />} />, <IconTile {...p} />, <Card.Header title="t" icon={i} iconTone="info" />,
            <EmptyState iconTone="info" title="t" />, <Alert onDismiss={f} dismissLabel="Fechar" returnFocusRef={ref} />];`,
        ),
      ).toEqual([]);
    });

    it('não acusa componente de outro pacote', () => {
      expect(
        rodar({
          'src/App.tsx': `${ESTILOS}import { IconTile, Alert } from './ui';\nconst a = [<IconTile />, <Alert dismissLabel="x" />];`,
        }).regras,
      ).toEqual([]);
    });
  });

  describe('rotas do ChartMap', () => {
    const IMPORTA = "import { ChartMap } from '@plenustech/design-system';\n";
    const tela = (jsx) => rodar({ 'src/App.tsx': `${ESTILOS}${IMPORTA}${jsx}` }).regras;
    const PONTOS = "const marcadores = [{ id: 's', label: 'S', points: [{ id: 'a' }, { id: 'b' }] }];\n";

    it('acusa rotas sem marcadores', () => {
      expect(tela('const a = <ChartMap flows={rotas} />;')).toEqual(['rotas-sem-marcadores']);
      expect(tela('const a = <ChartMap flows={rotas} markers={[]} />;')).toEqual(['rotas-sem-marcadores']);
      expect(
        tela(
          `const a = [<ChartMap flows={rotas} markers={m} />,
            <ChartMap flows={[]} />,
            <ChartMap flows={rotas} {...p} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa propriedade de rota sem flows', () => {
      expect(tela('const a = <ChartMap markers={m} flowColor="value" onFlowClick={abrir} />;')).toEqual([
        'rotas-sem-efeito',
      ]);
      expect(
        tela('const a = [<ChartMap flows={r} markers={m} flowColor="value" />, <ChartMap {...p} flowArrow="none" />];'),
      ).toEqual([]);
    });

    it('acusa a cor pela medida sobre regiões pintadas por rampa', () => {
      for (const escala of [
        '',
        "colorScale={{ type: 'sequential' }}",
        "colorScale={{ type: 'diverging', center: 0 }}",
        "colorScale={{ type: 'classes' }}",
      ]) {
        expect(tela(`const a = <ChartMap data={vendas} ${escala} flows={r} markers={m} flowColor="value" />;`)).toEqual(
          ['rotas-sobre-escala'],
        );
      }
      expect(
        tela(
          `const a = [<ChartMap data={vendas} colorScale={{ type: 'none' }} flows={r} markers={m} flowColor="value" />,
            <ChartMap data={vendas} colorScale={escala} flows={r} markers={m} flowColor="value" />,
            <ChartMap data={[]} flows={r} markers={m} flowColor="value" />,
            <ChartMap data={undefined} flows={r} markers={m} flowColor="value" />,
            <ChartMap flows={r} markers={m} flowColor="value" />,
            <ChartMap data={vendas} flows={r} markers={m} flowColor={cor} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa a curvatura escrita fora de 0 a 1', () => {
      for (const valor of ['-0.2', '1.5', '25']) {
        expect(tela(`const a = <ChartMap flows={r} markers={m} flowCurvature={${valor}} />;`)).toEqual([
          'curvatura-fora-do-intervalo',
        ]);
      }
      expect(
        tela(
          `const a = [<ChartMap flows={r} markers={m} flowCurvature={0} />,
            <ChartMap flows={r} markers={m} flowCurvature={1} />,
            <ChartMap flows={r} markers={m} flowCurvature={curva * 2} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa a rota esperada nos avisos de região e marcador', () => {
      expect(tela("const a = <ChartMap clickableMarks={['marker', 'flow']} />;")).toEqual(['clique-de-rota']);
      expect(tela("const a = <ChartMap onMarkClick={(m) => m.kind === 'flow' && abrir(m)} />;")).toEqual([
        'clique-de-rota',
      ]);
      expect(
        tela("const a = <ChartMap onMarkClick={(m) => { switch (m.kind) { case 'flow': abrir(m); } }} />;"),
      ).toEqual(['clique-de-rota']);
      expect(
        tela(
          `const a = [<ChartMap clickableMarks={['marker']} />,
            <ChartMap onHover={(m) => painel.kind === 'flow' && fechar(m)} />,
            <ChartMap clickableMarks={especies} />,
            <ChartMap onMarkClick={(m) => m.kind === 'marker' && abrir(m)} />];`,
        ),
      ).toEqual([]);
    });

    it('acusa a rota escrita que não será desenhada', () => {
      const rotas = (links) => `flows={[{ id: 'r', label: 'R', links: [${links}] }]}`;
      expect(
        tela(`${PONTOS}const a = <ChartMap markers={marcadores} ${rotas("{ source: 'a', target: 'z' }")} />;`),
      ).toEqual(['rota-sem-ponta']);
      expect(
        tela(
          `${PONTOS}marcadores[0].points.push({ id: 'z' });\nconst a = <ChartMap markers={marcadores} ${rotas("{ source: 'a', target: 'z' }")} />;`,
        ),
      ).toEqual([]);
      expect(tela(`const a = <ChartMap markers={m} ${rotas("{ source: 'a', target: 'a' }")} />;`)).toEqual([
        'rota-sem-ponta',
      ]);
      expect(
        tela(
          `${PONTOS}const a = [<ChartMap markers={marcadores} ${rotas("{ source: 'a', target: 'b', value: 3 }, { source: de, target: para }")} />,
            <ChartMap markers={m} ${rotas("{ source: 'a', target: 'z' }")} />,
            <ChartMap markers={[{ id: 's', label: 'S', points: lidos }]} ${rotas("{ source: 'a', target: 'z' }")} />,
            <ChartMap markers={[...base, { id: 's', label: 'S', points: [{ id: 'a' }] }]} ${rotas("{ source: 'a', target: 'z' }")} />];`,
        ),
      ).toEqual([]);
    });

    it('não acusa componente de outro pacote', () => {
      expect(
        rodar({ 'src/App.tsx': `${ESTILOS}import { ChartMap } from './mapa';\nconst a = <ChartMap flows={r} />;` })
          .regras,
      ).toEqual([]);
    });
  });
});
