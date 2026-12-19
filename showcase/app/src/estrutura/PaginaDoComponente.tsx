import type { ReactNode } from 'react';
import { Badge, Card, CodeBlock, EmptyState, Table, VisuallyHidden } from '@plenustech/design-system';
import { fundamentos, idDaFamilia, type ComponenteDoCatalogo } from '../catalogo';
import { CAMINHO_DA_VISAO_GERAL } from '../inicio/Inicio';
import { Cabecalho } from './Cabecalho';
import { Demonstracao } from './Demonstracao';
import { IndiceLateral, IndiceRecolhido } from './NestaPagina';
import { Playground } from './Playground';
import type { Exemplo, FacaOuEvite, Garantia, LinhaDaApi, Pagina, Tecla } from './tipos';

interface Secao {
  conteudo: ReactNode;
  id: string;
  /** O título fica só para o leitor de tela: a seção abre direto na demonstração. */
  oculto?: boolean;
  subtitulo: string;
  titulo: string;
}

function CartaoDeExemplo({ exemplo }: { exemplo: Exemplo }) {
  const { Previa } = exemplo;

  return (
    <div className={exemplo.largo ? 'example example-wide' : 'example'}>
      <Demonstracao codigo={exemplo.codigo} descricao={exemplo.descricao} semRecuo titulo={exemplo.titulo}>
        <div className="example-preview">
          <Previa />
        </div>
      </Demonstracao>
    </div>
  );
}

function Quadro({ item, tipo }: { item: FacaOuEvite; tipo: 'faca' | 'evite' }) {
  const { Previa } = item;

  return (
    <Demonstracao
      codigo={item.codigo}
      descricao={item.texto}
      semRecuo
      titulo={tipo === 'faca' ? 'Faça' : 'Evite'}
      tom={tipo}
    >
      <div className="example-preview">
        <Previa />
      </div>
    </Demonstracao>
  );
}

function TabelaDoTeclado({ teclas }: { teclas: readonly Tecla[] }) {
  const linhas = teclas.map((tecla, indice) => ({ ...tecla, id: String(indice) }));

  return (
    <Card>
      <Card.Body flush>
        <Table label="Teclado">
          <Table.Header>
            <Table.Column id="tecla" width="200px">
              Tecla
            </Table.Column>
            <Table.Column id="acao">Ação</Table.Column>
          </Table.Header>
          <Table.Body items={linhas}>
            {(linha) => (
              <Table.Row id={linha.id}>
                <Table.Cell>
                  {linha.teclas.map((tecla) => (
                    <kbd className="key" key={tecla}>
                      {tecla}
                    </kbd>
                  ))}
                </Table.Cell>
                <Table.Cell>{linha.acao}</Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </Card.Body>
    </Card>
  );
}

function TabelaDeGarantias({ garantias }: { garantias: readonly Garantia[] }) {
  const linhas = garantias.map((garantia, indice) => ({ ...garantia, id: String(indice) }));

  return (
    <Card>
      <Card.Body flush>
        <Table label="Garantias de acessibilidade">
          <Table.Header>
            <Table.Column id="garantia" width="200px">
              Garantia
            </Table.Column>
            <Table.Column id="como">Como</Table.Column>
            <Table.Column id="teste" width="200px">
              Teste
            </Table.Column>
          </Table.Header>
          <Table.Body items={linhas}>
            {(linha) => (
              <Table.Row id={linha.id}>
                <Table.Cell>{linha.garantia}</Table.Cell>
                <Table.Cell>{linha.como}</Table.Cell>
                <Table.Cell>
                  <code>{linha.teste}</code>
                </Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </Card.Body>
    </Card>
  );
}

function TabelaDaApi({ linhas }: { linhas: readonly LinhaDaApi[] }) {
  const itens = linhas.map((linha) => ({ ...linha, id: linha.nome }));

  return (
    <Card>
      <Card.Body flush>
        <Table label="Propriedades">
          <Table.Header>
            <Table.Column id="nome" width="150px">
              Propriedade
            </Table.Column>
            <Table.Column id="tipo" width="200px">
              Tipo
            </Table.Column>
            <Table.Column id="padrao" width="110px">
              Padrão
            </Table.Column>
            <Table.Column id="descricao">Descrição</Table.Column>
          </Table.Header>
          <Table.Body items={itens}>
            {(linha) => (
              <Table.Row id={linha.id}>
                <Table.Cell>
                  <code>{linha.nome}</code>
                </Table.Cell>
                <Table.Cell>
                  <code className="api-type">{linha.tipo}</code>
                </Table.Cell>
                <Table.Cell>{linha.padrao ? <code className="api-padrao">{linha.padrao}</code> : '—'}</Table.Cell>
                <Table.Cell>
                  <span className="api-descricao">{linha.descricao}</span>
                </Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </Card.Body>
    </Card>
  );
}

function secoesDa(pagina: Pagina, componente: ComponenteDoCatalogo): Secao[] {
  const secoes: Secao[] = [];
  const { Modos, Variantes } = pagina;
  const [primeiro, ...demais] = pagina.exemplos ?? [];
  const exemplos = pagina.playground ? (pagina.exemplos ?? []) : demais;

  if (pagina.playground || primeiro) {
    secoes.push({
      conteudo: pagina.playground ? (
        <Playground componente={componente.nome} definicao={pagina.playground} />
      ) : (
        <CartaoDeExemplo exemplo={primeiro} />
      ),
      id: 'previa',
      oculto: true,
      subtitulo: '',
      titulo: 'Prévia',
    });
  }

  if (!componente.previsto) {
    secoes.push({
      conteudo: (
        <CodeBlock
          code={`import { ${componente.importa ?? componente.nome} } from '@plenustech/design-system';`}
          language="Importação"
          syntax="typescript"
        />
      ),
      id: 'importacao',
      subtitulo: '',
      titulo: 'Importação',
    });
  }

  if (exemplos.length || pagina.faca) {
    secoes.push({
      conteudo: (
        <>
          {exemplos.length ? (
            <div className="examples">
              {exemplos.map((exemplo) => (
                <CartaoDeExemplo exemplo={exemplo} key={exemplo.titulo} />
              ))}
            </div>
          ) : null}
          {pagina.faca && pagina.evite && (
            <div className="dodonts">
              <Quadro item={pagina.faca} tipo="faca" />
              <Quadro item={pagina.evite} tipo="evite" />
            </div>
          )}
        </>
      ),
      id: 'uso',
      subtitulo: 'Situações reais, cada uma com o código pronto para copiar.',
      titulo: 'Exemplos de uso',
    });
  }

  if (Variantes) {
    secoes.push({
      conteudo: <Variantes />,
      id: 'variantes',
      subtitulo: 'As combinações lado a lado, no componente real.',
      titulo: 'Variantes',
    });
  }

  if (Modos) {
    secoes.push({
      conteudo: <Modos />,
      id: 'modos',
      subtitulo: 'Estados, modos de uso e composições.',
      titulo: 'Modos e estados',
    });
  }

  if (pagina.teclado?.length || pagina.garantias?.length) {
    secoes.push({
      conteudo: (
        <div className="stack">
          {pagina.teclado?.length ? <TabelaDoTeclado teclas={pagina.teclado} /> : null}
          {pagina.garantias?.length ? <TabelaDeGarantias garantias={pagina.garantias} /> : null}
        </div>
      ),
      id: 'acessibilidade',
      subtitulo: 'O que o componente garante sozinho, e o teste que cobre cada garantia.',
      titulo: 'Acessibilidade',
    });
  }

  if (pagina.api?.length) {
    secoes.push({
      conteudo: <TabelaDaApi linhas={pagina.api} />,
      id: 'api',
      subtitulo: '',
      titulo: 'API',
    });
  }

  return secoes;
}

export function PaginaDoComponente({ componente, familia }: { componente: ComponenteDoCatalogo; familia: string }) {
  const secoes = componente.pagina ? secoesDa(componente.pagina, componente) : [];
  const caminho = `#/${componente.nome.toLowerCase()}`;
  const itens = secoes.map((secao) => ({ href: `${caminho}/${secao.id}`, rotulo: secao.titulo }));
  const trilha =
    familia === fundamentos.nome
      ? [{ href: '#/fundamentos', label: 'Fundamentos' }, { label: componente.nome }]
      : [
          { href: CAMINHO_DA_VISAO_GERAL, label: 'Componentes' },
          { href: `${CAMINHO_DA_VISAO_GERAL}/familia-${idDaFamilia(familia)}`, label: familia },
          { label: componente.nome },
        ];

  return (
    <div className="page">
      {secoes.length > 1 && <IndiceLateral itens={itens} />}
      <article className="page-content">
        <Cabecalho resumo={componente.papel} titulo={componente.nome} trilha={trilha} />
        {componente.previsto && <Badge>Previsto</Badge>}
        {secoes.length > 1 && <IndiceRecolhido itens={itens} />}

        {secoes.length === 0 && (
          <EmptyState
            description={
              componente.previsto
                ? 'Previsto no catálogo, ainda não implementado.'
                : 'Esta página ainda não foi escrita.'
            }
            size="sm"
            title="Sem demonstração"
          />
        )}

        {secoes.map((secao) => (
          <section
            aria-labelledby={`secao-${secao.id}`}
            className={secao.oculto ? 'section section-previa' : 'section'}
            id={secao.id}
            key={secao.id}
          >
            {secao.oculto ? (
              <VisuallyHidden>
                <h2 id={`secao-${secao.id}`}>{secao.titulo}</h2>
              </VisuallyHidden>
            ) : (
              <h2 id={`secao-${secao.id}`}>{secao.titulo}</h2>
            )}
            {secao.subtitulo && <p className="section-sub">{secao.subtitulo}</p>}
            {secao.id === 'api' && componente.pagina?.notaDaApi && (
              <p className="section-sub">{componente.pagina.notaDaApi}</p>
            )}
            {secao.conteudo}
          </section>
        ))}
      </article>
    </div>
  );
}
