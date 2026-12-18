import { useState } from 'react';
import {
  Button,
  Checkbox,
  InputText,
  SegmentedControl,
  Switch,
  Tabs,
  createPalette,
  useColorScheme,
  type ColorScheme,
} from '@plenustech/design-system';
import { CHAVE_DO_TEMA } from '../estrutura/janela';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';

const PRONTAS = ['orange', 'blue', 'purple'];
const TEMAS = ['herdado', 'claro', 'escuro'];
const TEMA_NO_ATRIBUTO: Record<string, string | undefined> = { claro: 'light', escuro: 'dark' };
const CORES_DE_MARCA = ['#F26B35', '#4B4B4D', '#000000', '#49619C', '#67BD50', '#6E2A92', '#ED3237', '#FCB52F']; // pl-verificar-ignorar cor-fixa cores da paleta são o assunto do exemplo
// Cores em que o branco e o grafite ficam abaixo de 4,5:1, ou em que o texto não se lê sobre os passos 60 e 70.
const CORES_SEM_TEXTO_PADRAO = ['#FF3B00', '#ED3237', '#7F7F7F', '#EED037', '#F9A8D4']; // pl-verificar-ignorar cor-fixa cores da paleta são o assunto do exemplo

const ABAS = [
  { key: 'resumo', label: 'Resumo', content: null },
  { key: 'contratos', label: 'Contratos', content: null },
  { key: 'faturas', label: 'Faturas', content: null },
];

function Tela() {
  const [aba, setAba] = useState('resumo');

  return (
    <div className="stack" style={{ width: '100%', maxWidth: 420 }}>
      <Tabs items={ABAS} label="Seções do cliente" onSelectedKeyChange={setAba} selectedKey={aba} />
      <div className="row">
        <Button>Emitir fatura</Button>
        <Button variant="secondary">Exportar</Button>
        <Button variant="soft">Filtrar</Button>
      </div>
      <InputText defaultValue="Cooperativa Vale Verde" label="Cliente" />
      <div className="row">
        <Checkbox defaultChecked label="Recorrente" />
        <Switch defaultChecked label="Notificar" />
      </div>
    </div>
  );
}

/** Escopo da paleta: o atributo de uma pronta, ou o que `createPalette` devolve. Recusa vira mensagem. */
function escopo(paleta: string, cor: string, textoBranco: boolean) {
  if (PRONTAS.includes(paleta)) {
    return { props: { 'data-palette': paleta } };
  }

  try {
    return { props: createPalette(cor, textoBranco ? { onSolid: '#FFFFFF' } : {}) }; // pl-verificar-ignorar cor-fixa cores da paleta são o assunto do exemplo
  } catch (erro) {
    return { erro: (erro as Error).message };
  }
}

const playground = definirPlayground({
  inicial: { paleta: 'propria', cor: '#67BD50', textoBranco: false, tema: 'herdado' }, // pl-verificar-ignorar cor-fixa cores da paleta são o assunto do exemplo
  controles: [
    { tipo: 'opcoes', nome: 'paleta', opcoes: [...PRONTAS, 'propria'] },
    { tipo: 'texto', nome: 'cor' },
    { tipo: 'booleano', nome: 'textoBranco' },
    { tipo: 'opcoes', nome: 'tema', opcoes: TEMAS },
  ],
  renderizar: (valores) => {
    const resultado = escopo(valores.paleta, valores.cor, valores.textoBranco);

    return resultado.erro ? (
      <p className="note">{resultado.erro}</p>
    ) : (
      <div
        data-theme={TEMA_NO_ATRIBUTO[valores.tema]}
        style={{ background: 'var(--pl-color-background)', borderRadius: 8, padding: 16 }}
      >
        <div {...resultado.props}>
          <Tela />
        </div>
      </div>
    );
  },
  codigo: (valores) => {
    const tema = TEMA_NO_ATRIBUTO[valores.tema];
    const abertura = PRONTAS.includes(valores.paleta)
      ? `<section data-palette="${valores.paleta}">`
      : `<section {...createPalette('${valores.cor}'${valores.textoBranco ? ", { onSolid: '#FFFFFF' }" : ''})}>`;

    return tema
      ? `<div data-theme="${tema}">
  ${abertura}
    …
  </section>
</div>`
      : `${abertura}
  …
</section>`;
  },
  verificar: (valores) => {
    if (PRONTAS.includes(valores.paleta)) {
      return [
        { nivel: 'ok', titulo: 'Paleta pronta', detalhe: 'Contraste medido pelo check:contraste nos dois temas.' },
      ];
    }

    const resultado = escopo(valores.paleta, valores.cor, valores.textoBranco);
    const verificacoes: Verificacao[] = [];

    if (resultado.erro) {
      verificacoes.push({ nivel: 'falha', titulo: 'Cor recusada', detalhe: resultado.erro });
      return verificacoes;
    }

    verificacoes.push({
      nivel: 'ok',
      titulo: 'Traço medido',
      detalhe: 'Links, abas, foco e bordas de seleção usam o tom da rampa que chega a 4,5:1 sobre a superfície.',
    });

    if (valores.textoBranco) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Texto imposto pelo produto',
        detalhe: 'onSolid vence a medida. Abaixo de 4,5:1, o console avisa em desenvolvimento.',
      });
    }

    return verificacoes;
  },
});

function CoresDeMarca() {
  return (
    <div className="stack" style={{ width: '100%' }}>
      {CORES_DE_MARCA.map((cor) => (
        <div className="row" key={cor} {...createPalette(cor)}>
          <code style={{ minWidth: 72 }}>{cor}</code>
          <Button size="sm">Salvar</Button>
          <Checkbox defaultChecked label="Ativo" />
        </div>
      ))}
    </div>
  );
}

function TextoSobreACor() {
  return (
    <div className="stack" style={{ width: '100%' }}>
      {CORES_SEM_TEXTO_PADRAO.map((cor) => {
        const variaveis = createPalette(cor).style as Record<string, string>;

        return (
          <div className="row" key={cor} {...createPalette(cor)}>
            <code style={{ minWidth: 72 }}>{cor}</code>
            <Button size="sm">Salvar</Button>
            <code>texto {variaveis['--pl-palette-on-solid']}</code>
            <code>
              {/* pl-verificar-ignorar token-inexistente falso positivo do verificador, T-028 */}
              {variaveis['--pl-palette-fill-hover'] ? 'hover e pressionado próprios' : 'hover e pressionado da rampa'}
            </code>
          </div>
        );
      })}
    </div>
  );
}

function EsquemaDeCor() {
  const { colorScheme, resolvedColorScheme, setColorScheme } = useColorScheme({ storageKey: CHAVE_DO_TEMA });

  return (
    <div className="stack">
      <SegmentedControl
        items={[
          { label: 'Sistema', value: 'system' },
          { label: 'Claro', value: 'light' },
          { label: 'Escuro', value: 'dark' },
        ]}
        label="Esquema de cor"
        onValueChange={(valor) => setColorScheme(valor as ColorScheme)}
        value={colorScheme}
      />
      <p>
        Escolha: <code>{colorScheme}</code>. Vale na tela: <code>{resolvedColorScheme}</code>.
      </p>
    </div>
  );
}

const CODIGO_DO_ESQUEMA = `const { colorScheme, resolvedColorScheme, setColorScheme } = useColorScheme();

<SegmentedControl
  items={[
    { label: 'Sistema', value: 'system' },
    { label: 'Claro', value: 'light' },
    { label: 'Escuro', value: 'dark' },
  ]}
  label="Esquema de cor"
  onValueChange={(valor) => setColorScheme(valor as ColorScheme)}
  value={colorScheme}
/>

<script>
  try {
    var tema = localStorage.getItem('pl-color-scheme');
    if (tema === 'light' || tema === 'dark') document.documentElement.setAttribute('data-theme', tema);
  } catch (erro) {}
</script>`;

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Esquema de cor da aplicação',
      descricao:
        'useColorScheme dá e troca claro, escuro ou sistema, guarda a escolha e põe data-theme no html. O script no head evita o piscar na carga. Aqui ele troca o tema do próprio Showcase.',
      Previa: EsquemaDeCor,
      codigo: CODIGO_DO_ESQUEMA,
    },
    {
      titulo: 'Paleta numa subárvore',
      descricao: 'data-palette vale em qualquer elemento; o resto da página segue a paleta de fora.',
      Previa: () => (
        <div className="row">
          <Button>Laranja</Button>
          <div data-palette="blue">
            <Button>Azul</Button>
          </div>
          <div data-palette="purple">
            <Button>Roxo</Button>
          </div>
        </div>
      ),
      codigo: '<Button>Laranja</Button>\n<div data-palette="blue">\n  <Button>Azul</Button>\n</div>',
    },
    {
      titulo: 'Cores de marca de um produto',
      descricao:
        'Cada uma por createPalette: o texto sobre a cor é o branco ou o grafite, o que medir mais, ou o preto quando nenhum dos dois chega a 4,5:1.',
      Previa: CoresDeMarca,
      codigo: '<div {...createPalette(\'#FCB52F\')}>\n  <Button size="sm">Salvar</Button>\n</div>',
      largo: true,
    },
    {
      titulo: 'Texto sobre a cor e o hover',
      descricao:
        'Quando nem o branco nem o grafite chegam a 4,5:1, o texto é o que medir mais entre branco, grafite e preto. Se ele não se lê sobre os passos 60 e 70, o hover e o pressionado clareiam ou escurecem o próprio preenchimento, longe do texto. Passe o ponteiro e pressione.',
      Previa: TextoSobreACor,
      codigo: '<div {...createPalette(\'#FF3B00\')}>\n  <Button size="sm">Salvar</Button>\n</div>',
      largo: true,
    },
  ],
  garantias: [
    {
      garantia: 'Contraste das paletas prontas',
      como: (
        <>
          O <code>check:contraste</code> mede laranja, azul e roxo nos dois temas.
        </>
      ),
      teste: 'scripts/check-contraste.mjs',
    },
    {
      garantia: 'Paleta própria medida',
      como: 'Rampa sempre do claro ao escuro, neutra sem croma, traço a 4,5:1 nos dois temas, texto a 4,5:1 sobre o preenchimento, o hover e o pressionado, e recusa abaixo de 1,5:1.',
      teste: 'createPalette.test.ts',
    },
  ],
  notaDaApi:
    'createPalette devolve o atributo data-palette e as variáveis --pl-palette-*, para espalhar num elemento. useColorScheme guarda o esquema de cor e aplica data-theme no html.', // pl-verificar-ignorar token-inexistente falso positivo do verificador, T-028
  api: [
    {
      nome: 'useColorScheme({ defaultColorScheme, storageKey })',
      tipo: 'UseColorSchemeResult',
      descricao:
        'Devolve colorScheme (a escolha: light, dark ou system), resolvedColorScheme (light ou dark, o que vale na tela) e setColorScheme. Padrões: system e pl-color-scheme.',
    },
    {
      nome: 'cor',
      tipo: 'string',
      descricao:
        'Cor da marca em hexadecimal. É o preenchimento: fundo do botão primário, do interruptor e da seleção.',
    },
    {
      nome: 'onSolid',
      tipo: 'string',
      descricao:
        'Texto sobre a cor, imposto pelo produto. Sem ele, o branco ou o grafite, o que medir mais; se nenhum chega a 4,5:1, o que medir mais entre branco, grafite e preto.',
    },
    {
      nome: 'nearestPaletteColor(cor)',
      tipo: 'string',
      descricao:
        'A cor aceita mais próxima da pedida, na mesma matiz, ou a própria cor quando já é aceita. Para a cor escolhida pelo usuário.',
    },
  ],
};
