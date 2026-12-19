import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, LinkList } from '@plenustech/design-system';
import { Demonstracao } from '../estrutura/Demonstracao';
import { CAMINHO_DOS_PATTERNS } from '../patterns/catalogo';
import { paginaDoComponente } from '../patterns/Patterns';
import { CAMINHO_DAS_COMPOSICOES } from './menu';
import { Moldura } from './Moldura';
import { telas, type Fragmento } from './telas';
import './composicoes.css';

const ALTURA_DO_PALCO = 'clamp(560px, calc(100vh - 290px), 980px)';

function DemonstracaoDoFragmento({ fragmento, tela }: { fragmento: Fragmento; tela: string }) {
  const { Previa } = fragmento;

  return (
    <section aria-labelledby={`titulo-fragment-${fragmento.id}`} className="fragmento" id={`fragment-${fragmento.id}`}>
      <h3 id={`titulo-fragment-${fragmento.id}`}>{fragmento.nome}</h3>
      <p className="fragmento-descricao">{fragmento.descricao}</p>
      <p className="fragmento-componentes">Usa {fragmento.componentes.join(', ')}.</p>
      <Demonstracao
        codigo={fragmento.codigo}
        janela={fragmento.largura ? { rota: `${tela}/${fragmento.id}` } : undefined}
        ligacao={
          fragmento.pattern
            ? { href: `${CAMINHO_DOS_PATTERNS}/${fragmento.pattern}`, rotulo: 'Ver o pattern' }
            : undefined
        }
        nome={fragmento.nome}
      >
        <Previa />
      </Demonstracao>
    </section>
  );
}

function IndiceDasComposicoes() {
  return (
    <article className="page-content overview">
      <p className="crumb">Composições</p>
      <div className="page-title">
        <h1>Composições de tela</h1>
      </div>
      <p className="page-lead">
        Telas completas montadas só com os componentes da biblioteca, dentro de um <code>AppShell</code>. Os dados são
        de exemplo e ficam no Showcase. Cada tela traz a regra de composição, os componentes que usa e a estrutura.
      </p>
      <Card>
        <Card.Body flush>
          <LinkList aria-label="Composições de tela" layout="grid">
            {telas.map((tela) => (
              <LinkList.Item
                description={tela.resumo}
                href={`${CAMINHO_DAS_COMPOSICOES}/${tela.id}`}
                key={tela.id}
                title={tela.nome}
              />
            ))}
          </LinkList>
        </Card.Body>
      </Card>
    </article>
  );
}

/** A tela escolhida dentro da moldura. A moldura não troca de uma tela para outra: o submenu e a conta continuam como estavam. */
export function Composicoes({ tela: id }: { tela: string }) {
  const tela = telas.find((candidata) => candidata.id === id);
  const [janelaInteira, setJanelaInteira] = useState(false);
  const palco = useRef<HTMLDivElement>(null);
  const botaoDeOcupar = useRef<HTMLButtonElement>(null);
  const botaoDeSair = useRef<HTMLButtonElement>(null);
  const haTela = Boolean(tela);

  useEffect(() => {
    if (!janelaInteira) {
      return;
    }

    // Sem tela, o palco sai do ar: não há o que ocupar, e o fundo não pode ficar inerte.
    if (!haTela) {
      setJanelaInteira(false);
      return;
    }

    // O palco fica sobre a janela; o resto da página, atrás dele, sai da navegação: o Tab não passa por trás. O canto de
    // avisos fica de fora, porque o aviso de uma tela precisa continuar anunciado e operável.
    const inertes: HTMLElement[] = [];
    for (let no: HTMLElement | null = palco.current; no && no !== document.documentElement; no = no.parentElement) {
      for (const irmao of Array.from(no.parentElement?.children ?? [])) {
        if (irmao !== no && irmao instanceof HTMLElement && !irmao.inert && !irmao.hasAttribute('data-fora-do-modal')) {
          irmao.inert = true;
          inertes.push(irmao);
        }
      }
    }

    botaoDeSair.current?.focus();
    // O Esc que uma camada de cima já tratou, como um menu ou um diálogo, não sai da janela inteira.
    const sair = (evento: KeyboardEvent) =>
      evento.key === 'Escape' && !evento.defaultPrevented && setJanelaInteira(false);
    window.addEventListener('keydown', sair);

    return () => {
      window.removeEventListener('keydown', sair);
      inertes.forEach((elemento) => {
        elemento.inert = false;
      });
      botaoDeOcupar.current?.focus();
    };
  }, [haTela, janelaInteira]);

  if (!tela) {
    return <IndiceDasComposicoes />;
  }

  const { Componente } = tela;
  const caminho = `${CAMINHO_DAS_COMPOSICOES}/${tela.id}`;
  const fragments = tela.fragments ?? [];

  return (
    <div className="page">
      <article className="page-content composicao">
        <p className="crumb">Composições</p>
        <div className="page-title">
          <h1>{tela.nome}</h1>
        </div>
        <p className="page-lead">{tela.resumo}</p>

        {fragments.length > 0 && (
          <section aria-labelledby="titulo-fragments" className="section" id="fragments">
            <h2 id="titulo-fragments">Fragments</h2>
            <p className="section-sub">
              Os trechos da tela que dá para copiar e usar sozinhos, cada um com a prévia funcionando.
            </p>
            <div className="fragmentos">
              {fragments.map((fragmento) => (
                <DemonstracaoDoFragmento fragmento={fragmento} key={fragmento.id} tela={tela.id} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="titulo-exemplo-completo" className="section" id="exemplo-completo">
          <h2 id="titulo-exemplo-completo">Exemplo completo</h2>
          <p className="section-sub">A tela inteira, dentro do AppShell da aplicação de exemplo.</p>
          <Demonstracao
            acao={
              <Button onClick={() => setJanelaInteira(true)} ref={botaoDeOcupar} size="sm" variant="ghost">
                Ocupar a janela
              </Button>
            }
            codigo={tela.codigo}
            direta={janelaInteira}
            janela={{ altura: ALTURA_DO_PALCO, rota: tela.id }}
            nome={tela.nome}
            semRecuo
          >
            <div
              aria-label={janelaInteira ? `${tela.nome}, em janela inteira` : undefined}
              aria-modal={janelaInteira || undefined}
              className={janelaInteira ? 'palco palco-janela' : 'palco'}
              ref={palco}
              role={janelaInteira ? 'dialog' : undefined}
            >
              {janelaInteira && (
                <div className="palco-janela-barra">
                  <Button onClick={() => setJanelaInteira(false)} ref={botaoDeSair} size="sm" variant="secondary">
                    Sair da janela inteira (Esc)
                  </Button>
                </div>
              )}
              <div className="palco-moldura">
                <Moldura item={tela.item} modulo={tela.modulo}>
                  <Componente key={tela.id} />
                </Moldura>
              </div>
            </div>
          </Demonstracao>
        </section>

        <section aria-labelledby="titulo-regra" className="section apoio" id="regra-de-composicao">
          <h2 id="titulo-regra">Regra de composição</h2>
          <p>{tela.nota}</p>
          <h2>Componentes da biblioteca</h2>
          <ul className="apoio-componentes">
            {tela.componentes.map((componente) => {
              const href = paginaDoComponente(componente);

              return (
                <li key={componente}>
                  {href ? (
                    <a className="apoio-ligacao" href={href}>
                      <Badge tone="neutral">{componente}</Badge>
                    </a>
                  ) : (
                    <Badge tone="neutral">{componente}</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </article>

      <nav aria-label="Nesta página" className="toc">
        <p>Nesta página</p>
        {fragments.length > 0 && (
          <>
            <a href={`${caminho}/fragments`}>Fragments</a>
            {fragments.map((fragmento) => (
              <a className="toc-fundo" href={`${caminho}/fragment-${fragmento.id}`} key={fragmento.id}>
                {fragmento.nome}
              </a>
            ))}
          </>
        )}
        <a href={`${caminho}/exemplo-completo`}>Exemplo completo</a>
        <a href={`${caminho}/regra-de-composicao`}>Regra de composição</a>
      </nav>
    </div>
  );
}
