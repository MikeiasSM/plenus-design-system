import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, LinkList, VisuallyHidden } from '@plenustech/design-system';
import { Cabecalho } from '../estrutura/Cabecalho';
import { Demonstracao } from '../estrutura/Demonstracao';
import { IndiceLateral, IndiceRecolhido } from '../estrutura/NestaPagina';
import { CAMINHO_DOS_PATTERNS } from '../patterns/catalogo';
import { paginaDoComponente } from '../patterns/Patterns';
import { CAMINHO_DAS_COMPOSICOES } from './menu';
import { Moldura } from './Moldura';
import { telas, type Fragmento } from './telas';
import './composicoes.css';

function DemonstracaoDoFragmento({ fragmento, tela }: { fragmento: Fragmento; tela: string }) {
  const { Previa } = fragmento;

  return (
    <section aria-label={fragmento.nome} className="fragmento" id={`fragment-${fragmento.id}`}>
      <Demonstracao
        codigo={fragmento.codigo}
        descricao={
          <>
            {fragmento.descricao} <span className="fragmento-componentes">Usa {fragmento.componentes.join(', ')}.</span>
          </>
        }
        janela={fragmento.largura ? { rota: `${tela}/${fragmento.id}` } : undefined}
        ligacao={
          fragmento.pattern
            ? { href: `${CAMINHO_DOS_PATTERNS}/${fragmento.pattern}`, rotulo: 'Ver o pattern' }
            : undefined
        }
        nome={fragmento.nome}
        titulo={fragmento.nome}
      >
        <Previa />
      </Demonstracao>
    </section>
  );
}

function IndiceDasComposicoes() {
  return (
    <article className="page-content overview">
      <Cabecalho
        resumo="Telas completas montadas só com os componentes da biblioteca."
        titulo="Composições de tela"
        trilha={[{ label: 'Composições' }]}
      />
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
      <p className="note">
        Cada tela roda dentro de um <code>AppShell</code>, com dados de exemplo que ficam no Showcase, e traz a regra de
        composição, os componentes que usa e a estrutura.
      </p>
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
  const itens = [
    { href: `${caminho}/exemplo-completo`, rotulo: 'Exemplo completo' },
    ...(fragments.length > 0
      ? [
          { href: `${caminho}/fragments`, rotulo: 'Fragments' },
          ...fragments.map((fragmento) => ({
            href: `${caminho}/fragment-${fragmento.id}`,
            recuado: true,
            rotulo: fragmento.nome,
          })),
        ]
      : []),
    { href: `${caminho}/regra-de-composicao`, rotulo: 'Regra de composição' },
  ];

  return (
    <div className="page">
      <IndiceLateral itens={itens} />
      <article className="page-content composicao">
        <Cabecalho
          resumo={tela.resumo}
          titulo={tela.nome}
          trilha={[{ href: CAMINHO_DAS_COMPOSICOES, label: 'Composições' }, { label: tela.nome }]}
        />
        <IndiceRecolhido itens={itens} />

        <section aria-labelledby="titulo-exemplo-completo" className="section section-previa" id="exemplo-completo">
          <VisuallyHidden>
            <h2 id="titulo-exemplo-completo">Exemplo completo</h2>
          </VisuallyHidden>
          <Demonstracao
            acao={
              <Button onClick={() => setJanelaInteira(true)} ref={botaoDeOcupar} size="sm" variant="ghost">
                Ocupar a janela
              </Button>
            }
            codigo={tela.codigo}
            direta={janelaInteira}
            janela={{ alturaDaPagina: true, rota: tela.id }}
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
    </div>
  );
}
