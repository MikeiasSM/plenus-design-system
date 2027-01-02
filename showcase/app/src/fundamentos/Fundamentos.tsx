import type { ReactNode } from 'react';
import { Card, CodeBlock, LinkList, Table } from '@plenustech/design-system';
import { fundamentos } from '../catalogo';
import { Cabecalho } from '../estrutura/Cabecalho';
import { GradeDeCores } from './Amostras';
import { tokens, tokensDe, type Token } from './tokens';
import './fundamentos.css';

interface Secao {
  conteudo: ReactNode;
  id: string;
  resumo: string;
  subtitulo: ReactNode;
  titulo: string;
}

const porNumero = (a: Token, b: Token) => a.nome.localeCompare(b.nome, undefined, { numeric: true });

const CORES_SEMANTICAS = [
  {
    titulo: 'Fundo, superfícies, borda e texto',
    padrao: /^--pl-color-(background|surface|border|text|ink|on-ink|scrim)/,
  },
  { titulo: 'Primária', padrao: /^--pl-color-(primary|on-primary)/ },
  {
    titulo: 'Sucesso, atenção, perigo e informação',
    padrao: /^--pl-color-(success|warning|danger|info|on-(success|warning|danger|info))/,
  },
];

const PAPEIS_TIPOGRAFICOS = tokensDe(/^--pl-type-[\w-]+-size$/).map(({ nome }) =>
  nome.replace(/^--pl-type-|-size$/g, ''),
);

const usaFonteDeTitulo = (papel: string) => /^(display|headline|title)/.test(papel);

const camadas = tokensDe(/^--pl-z-/).sort(
  (a, b) => Number(a.declarado) - Number(b.declarado) || a.nome.localeCompare(b.nome),
);

const ESTRATEGIA = [
  ['Tokens', 'Fonte dos valores visuais: primitivos e semânticos, em src/tokens, reunidos por src/styles/tokens.css.'],
  [
    'CSS global',
    'Reset, normalização e regras do documento, em src/styles/reset.css e base.css. Nada específico de componente.',
  ],
  [
    'Componentes',
    'Um par Componente.tsx e Componente.module.css por componente, que consome tokens e não define cor, fonte, espaço ou raio próprios.',
  ],
  ['CSS Modules', 'O escopo isola cada componente; alterar um não afeta outro implicitamente.'],
  ['Produtos', 'A composição de páginas fica nas aplicações que consomem o pacote, nunca no CSS global.'],
] as const;

function Cores() {
  return (
    <>
      {CORES_SEMANTICAS.map(({ padrao, titulo }) => (
        <div className="fundamentos-grupo" key={titulo}>
          <h3>{titulo}</h3>
          <GradeDeCores tokens={tokensDe(padrao)} />
        </div>
      ))}
      <div className="fundamentos-grupo">
        <h3>Paleta ativa</h3>
        <p className="section-sub">
          A rampa que alimenta a cor primária; <code>data-palette</code> troca a paleta em qualquer subárvore.
        </p>
        <GradeDeCores tokens={tokensDe(/^--pl-palette-/)} />
      </div>
      <div className="fundamentos-grupo">
        <h3>Séries dos gráficos</h3>
        <GradeDeCores tokens={tokensDe(/^--pl-chart-series-\d$/)} />
      </div>
      <div className="fundamentos-grupo">
        <h3>Primitivos</h3>
        <GradeDeCores tokens={tokensDe(/^--pl-(brand|neutral|status)-/)} />
      </div>
    </>
  );
}

function Tipografia() {
  return (
    <>
      <div className="fundamentos-grupo">
        <h3>Famílias</h3>
        <ul className="fundamentos-familias">
          {tokensDe(/^--pl-font-(heading|body|mono)$/).map(({ declarado, nome }) => (
            <li key={nome}>
              <code>{nome}</code>
              <span style={{ fontFamily: `var(${nome})`, fontSize: 'var(--pl-type-title-size)' }}>
                Pedido #48211 entregue em 7 de novembro
              </span>
              <small>{declarado}</small>
            </li>
          ))}
        </ul>
      </div>
      <div className="fundamentos-grupo">
        <h3>Escala</h3>
        <ul className="fundamentos-escala">
          {PAPEIS_TIPOGRAFICOS.map((papel) => {
            const valor = (campo: string) =>
              tokens.find(({ nome }) => nome === `--pl-type-${papel}-${campo}`)?.declarado;

            return (
              <li key={papel}>
                <span>
                  <code>--pl-type-{papel}-*</code>
                  <small>
                    {valor('size')} / {valor('line-height')} · {valor('weight')}
                  </small>
                </span>
                <span
                  style={{
                    fontFamily:
                      papel === 'code'
                        ? 'var(--pl-font-mono)'
                        : usaFonteDeTitulo(papel)
                          ? 'var(--pl-font-heading)'
                          : 'var(--pl-font-body)',
                    fontSize: `var(--pl-type-${papel}-size)`,
                    fontWeight: `var(--pl-type-${papel}-weight)`,
                    lineHeight: `var(--pl-type-${papel}-line-height)`,
                  }}
                >
                  Base de Clientes e Pedidos
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

function Espacamento() {
  const medidas = [...tokensDe(/^--pl-space-\d$/).sort(porNumero), ...tokensDe(/^--pl-shell-gap$/)];

  return (
    <ul className="fundamentos-medidas">
      {medidas.map(({ declarado, nome }) => (
        <li key={nome}>
          <code>{nome}</code>
          <span className="fundamentos-barra" style={{ width: `var(${nome})` }} />
          <small>{declarado}</small>
        </li>
      ))}
    </ul>
  );
}

function RaiosESombras() {
  return (
    <div className="fundamentos-formas">
      {tokensDe(/^--pl-radius-/).map(({ declarado, nome }) => (
        <figure key={nome}>
          <span className="fundamentos-forma" style={{ borderRadius: `var(${nome})` }} />
          <figcaption>
            <code>{nome}</code>
            <small>{declarado.split(/\s/)[0]}</small>
          </figcaption>
        </figure>
      ))}
      {tokensDe(/^--pl-sh-\d$/)
        .sort(porNumero)
        .map(({ nome }) => (
          <figure key={nome}>
            <span className="fundamentos-forma" style={{ boxShadow: `var(${nome})` }} />
            <figcaption>
              <code>{nome}</code>
            </figcaption>
          </figure>
        ))}
    </div>
  );
}

function TabelaDeTokens({
  coluna,
  label,
  tokens: linhas,
}: {
  coluna: string;
  label: string;
  tokens: readonly Token[];
}) {
  return (
    <Card>
      <Card.Body flush>
        <Table label={label}>
          <Table.Header>
            <Table.Column id="token">Token</Table.Column>
            <Table.Column id="valor" width="240px">
              {coluna}
            </Table.Column>
          </Table.Header>
          <Table.Body items={linhas.map(({ declarado, nome }) => ({ id: nome, declarado }))}>
            {(linha) => (
              <Table.Row id={linha.id}>
                <Table.Cell>
                  <code>{linha.id}</code>
                </Table.Cell>
                <Table.Cell>{linha.declarado}</Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </Card.Body>
    </Card>
  );
}

const FOLHAS = [
  {
    id: 'styles.css',
    folha: '@plenustech/design-system/styles.css',
    traz: 'A folha inteira: tokens, temas e todos os componentes, cerca de 25 KB com gzip.',
  },
  {
    id: 'base.css',
    folha: '@plenustech/design-system/styles/base.css',
    traz: 'Os tokens, os temas e a base de página que os componentes pressupõem. Vem sempre, e uma vez.',
  },
  {
    id: 'componente.css',
    folha: '@plenustech/design-system/styles/<Componente>.css',
    traz: 'O CSS de um componente, pelo nome do módulo, já com as folhas de que ele depende: Select.css traz as de List, Field e Label.',
  },
  {
    id: 'reset.css',
    folha: '@plenustech/design-system/reset.css',
    traz: 'Opcional: tipografia do corpo, títulos, links, controles nativos e barra de rolagem.',
  },
  {
    id: 'scrollbar.css',
    folha: '@plenustech/design-system/scrollbar.css',
    traz: 'Opcional: só a barra de rolagem, para quem não importa o reset.css, que já a inclui.',
  },
];

const ITENS_DE_ROLAGEM = Array.from({ length: 16 }, (_, indice) => `Item ${indice + 1}`);

const IMPORTACAO_POR_COMPONENTE = `import '@plenustech/design-system/styles/base.css';
import '@plenustech/design-system/styles/Button.css';
import '@plenustech/design-system/styles/Select.css';`;

function EstrategiaDeCss() {
  return (
    <>
      <ol className="fundamentos-camadas">
        {ESTRATEGIA.map(([nome, descricao], indice) => (
          <li key={nome}>
            <span aria-hidden="true">{indice + 1}</span>
            <strong>{nome}</strong>
            <p>{descricao}</p>
          </li>
        ))}
      </ol>
      <div className="fundamentos-grupo">
        <h3>Folhas do pacote</h3>
        <p className="section-sub">
          A aplicação importa a folha inteira ou, para carregar só o que a tela usa, a base e uma folha por componente.
          As duas formas não se misturam: <code>styles.css</code> já contém tudo.
        </p>
        <Card>
          <Card.Body flush>
            <Table label="Folhas do pacote">
              <Table.Header>
                <Table.Column id="folha">Importação</Table.Column>
                <Table.Column id="traz">O que traz</Table.Column>
              </Table.Header>
              <Table.Body items={FOLHAS}>
                {(linha) => (
                  <Table.Row id={linha.id}>
                    <Table.Cell>
                      <code>{linha.folha}</code>
                    </Table.Cell>
                    <Table.Cell>{linha.traz}</Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table>
          </Card.Body>
        </Card>
        <CodeBlock code={IMPORTACAO_POR_COMPONENTE} syntax="typescript" />
        <p className="section-sub">
          Um componente que recebe outros como filhos, como o <code>Dialog</code> com um <code>Button</code> dentro, não
          traz o CSS deles: importe a folha de cada um que a tela usa. Numa tela com <code>Button</code>,{' '}
          <code>InputText</code>, <code>Select</code>, <code>Dialog</code> e <code>Table</code>, a base e as folhas
          somam cerca de 8 KB com gzip.
        </p>
      </div>
      <div className="fundamentos-grupo">
        <h3>Barra de rolagem</h3>
        <p className="section-sub">
          A barra aparece suave com o ponteiro na área ou o foco dentro dela, e escurece com o ponteiro sobre ela. A
          faixa abaixo usa <code>data-scrollbar="hidden"</code>: o item cortado na borda indica que há mais.
        </p>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- área que rola sem nada focável */}
        <div aria-label="Lista que rola" className="fundamentos-rolagem" role="region" tabIndex={0}>
          <ul>
            {ITENS_DE_ROLAGEM.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div
          aria-label="Faixa com a barra escondida"
          className="fundamentos-faixa"
          data-scrollbar="hidden"
          role="region"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- área que rola sem nada focável
          tabIndex={0}
        >
          {ITENS_DE_ROLAGEM.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>
    </>
  );
}

const SECOES: readonly Secao[] = [
  {
    id: 'cores',
    resumo: 'Cores semânticas, paleta ativa, séries dos gráficos e primitivos.',
    titulo: 'Cores',
    subtitulo: (
      <>
        Cada quadrado usa o próprio token; o valor é o que o tema atual resolve. Troque o tema no topo para ver os dois.
        Escalas e regras de uso: <code>TOKENS-REFERENCE-COLORS.md</code>.
      </>
    ),
    conteudo: <Cores />,
  },
  {
    id: 'tipografia',
    resumo: 'Famílias, tamanhos, alturas de linha e pesos dos tokens.',
    titulo: 'Tipografia',
    subtitulo: (
      <>
        Famílias, tamanhos, alturas de linha e pesos vêm dos tokens <code>--pl-type-*</code>. Papéis e regras:{' '}
        <code>TOKENS-REFERENCE-TYPOGRAPHY.md</code>.
      </>
    ),
    conteudo: <Tipografia />,
  },
  {
    id: 'espacamento',
    resumo: 'A escala de espaços, de base 4px.',
    titulo: 'Espaçamento',
    subtitulo: (
      <>
        Escala de base 4px. O <code>--pl-shell-gap</code> é a única medida fora dela: separa as folhas do{' '}
        <code>AppShell</code>. Regra em <code>TOKENS.md</code> §5.
      </>
    ),
    conteudo: <Espacamento />,
  },
  {
    id: 'raios-e-sombras',
    resumo: 'Os raios de borda e as três elevações.',
    titulo: 'Raios e sombras',
    subtitulo: (
      <>
        O raio médio é a base do sistema. As três elevações sobem de sutil a modal. Regra em <code>TOKENS.md</code> §7.
      </>
    ),
    conteudo: <RaiosESombras />,
  },
  {
    id: 'movimento-e-leiaute',
    resumo: 'Durações, curva, pontos de quebra e largura máxima.',
    titulo: 'Movimento e leiaute',
    subtitulo: (
      <>
        Durações e curva das transições, os pontos de quebra e a largura máxima do conteúdo. Regras em{' '}
        <code>TOKENS.md</code> §8 e §9.
      </>
    ),
    conteudo: (
      <TabelaDeTokens
        coluna="Valor"
        label="Movimento e leiaute"
        tokens={tokensDe(/^--pl-(speed-\d|ease|bp-\w+|container)$/)}
      />
    ),
  },
  {
    id: 'camadas',
    resumo: 'A ordem das camadas fixas, em z-index.',
    titulo: 'Camadas',
    subtitulo: (
      <>
        A ordem das camadas fixas é token: um produto com escala própria redefine estes valores no <code>:root</code>{' '}
        para encaixar a biblioteca. Os painéis posicionados pelo React Aria não dependem dele. Regra em{' '}
        <code>TOKENS.md</code> §7.
      </>
    ),
    conteudo: <TabelaDeTokens coluna="z-index" label="Camadas fixas da biblioteca" tokens={camadas} />,
  },
  {
    id: 'estrategia-de-css',
    resumo: 'As camadas de CSS e as folhas do pacote.',
    titulo: 'Estratégia de CSS',
    subtitulo: (
      <>
        Cada camada tem uma responsabilidade e só enxerga as de cima, e o pacote entrega a folha inteira ou uma por
        componente. A decisão está em <code>ARCHITECTURE.md</code> §4.
      </>
    ),
    conteudo: <EstrategiaDeCss />,
  },
];

const ROTULOS_DOS_COMPONENTES: Record<string, string> = { Icon: 'Ícones' };

/** Tudo o que o menu e o índice listam em Fundamentos: as seções desta página e os componentes de fundamento. */
export const PAGINAS_DE_FUNDAMENTOS = [
  ...SECOES.map((secao) => ({ href: `#/fundamentos/${secao.id}`, nome: secao.titulo, resumo: secao.resumo })),
  ...fundamentos.componentes.map((componente) => ({
    href: `#/${componente.nome.toLowerCase()}`,
    nome: ROTULOS_DOS_COMPONENTES[componente.nome] ?? componente.nome,
    resumo: componente.papel,
  })),
];

export function Fundamentos({ secao: idDaSecao }: { secao: string }) {
  const secao = SECOES.find((candidata) => candidata.id === idDaSecao);

  if (secao) {
    return (
      <article className="page-content">
        <Cabecalho
          resumo={secao.resumo}
          titulo={secao.titulo}
          trilha={[{ href: '#/fundamentos', label: 'Fundamentos' }, { label: secao.titulo }]}
        />
        {secao.conteudo}
        <section className="section">
          <p className="section-sub">{secao.subtitulo}</p>
        </section>
      </article>
    );
  }

  return (
    <article className="page-content overview">
      <Cabecalho
        resumo="A base do sistema visual, desenhada a partir dos tokens do pacote."
        titulo="Fundamentos"
        trilha={[{ label: 'Fundamentos' }]}
      />
      <Card>
        <Card.Body flush>
          <LinkList aria-label="Fundamentos" layout="grid">
            {PAGINAS_DE_FUNDAMENTOS.map((pagina) => (
              <LinkList.Item description={pagina.resumo} href={pagina.href} key={pagina.href} title={pagina.nome} />
            ))}
          </LinkList>
        </Card.Body>
      </Card>
      <section className="section">
        <p className="section-sub">
          Os nomes e os valores são lidos de <code>src/tokens</code> e de <code>src/styles/tokens.css</code>. O conteúdo
          normativo continua em <code>TOKENS.md</code> e nos dois documentos de referência; estas páginas os ilustram e
          apontam para eles.
        </p>
      </section>
    </article>
  );
}
