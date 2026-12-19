import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  ButtonIcon,
  Drawer,
  IconChevronDown,
  IconChevronRight,
  IconSearch,
  InputText,
  Menu,
  SegmentedControl,
  SkipLink,
  ToastRegion,
  useColorScheme,
  type ColorScheme,
} from '@plenustech/design-system';
import { IconCircleHalf, IconList } from '@plenustech/design-system/icons';
import { version } from '../../../package.json';
import { familias, idDaFamilia, todasAsFamilias } from './catalogo';
import { Composicoes } from './composicoes/Composicoes';
import { CAMINHO_DAS_COMPOSICOES, ROTA_DAS_COMPOSICOES } from './composicoes/menu';
import { telas } from './composicoes/telas';
import { CHAVE_DO_TEMA } from './estrutura/janela';
import { PaginaDoComponente } from './estrutura/PaginaDoComponente';
import { VisaoGeral } from './estrutura/VisaoGeral';
import { Fundamentos, PAGINAS_DE_FUNDAMENTOS } from './fundamentos/Fundamentos';
import { CAMINHO_DA_VISAO_GERAL, Inicio } from './inicio/Inicio';
import { CAMINHO_DOS_PATTERNS, ROTA_DOS_PATTERNS, patterns } from './patterns/catalogo';
import { Patterns } from './patterns/Patterns';

const NOME_DO_SITE = 'Plenus Design System';
const MARGEM_DO_ITEM = 16;
const CONSULTA_DO_CELULAR = '(max-width: 899.98px)';

/** Ignora caixa e acento, para "formularios" achar "Formulários". */
function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** `#/button/playground`: o componente e, opcionalmente, a secao da pagina. `#/patterns/assistente/exemplo` leva ainda a parte do pattern. */
function lerRota() {
  const [componente = '', secao = '', parte = ''] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { componente, parte, secao };
}

function useRota() {
  const [rota, setRota] = useState(lerRota);

  useEffect(() => {
    const atualizar = () => setRota(lerRota());
    window.addEventListener('hashchange', atualizar);
    return () => window.removeEventListener('hashchange', atualizar);
  }, []);

  return rota;
}

function useCelular() {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = window.matchMedia(CONSULTA_DO_CELULAR);
      consulta.addEventListener('change', avisar);
      return () => consulta.removeEventListener('change', avisar);
    },
    () => window.matchMedia(CONSULTA_DO_CELULAR).matches,
    () => false,
  );
}

/** Rola só o contêiner do menu, sem arrastar a página junto, até o item atual aparecer. */
function trazerParaAVista(item: Element) {
  const limite = item.closest('.sidebar, [role="dialog"]');
  for (let pai = item.parentElement; pai; pai = pai.parentElement) {
    const rola = ['auto', 'scroll'].includes(getComputedStyle(pai).overflowY) && pai.scrollHeight > pai.clientHeight;
    if (rola) {
      const folga = item.getBoundingClientRect();
      const caixa = pai.getBoundingClientRect();
      if (folga.top < caixa.top) {
        pai.scrollTop -= caixa.top - folga.top + MARGEM_DO_ITEM;
      } else if (folga.bottom > caixa.bottom) {
        pai.scrollTop += folga.bottom - caixa.bottom + MARGEM_DO_ITEM;
      }
      return;
    }
    if (pai === limite) {
      return;
    }
  }
}

interface ItemProps {
  atual: boolean;
  children: ReactNode;
  href: string;
}

function Item({ atual, children, href }: ItemProps) {
  return (
    <a aria-current={atual ? 'page' : undefined} className="menu-item" href={href}>
      {children}
    </a>
  );
}

interface SecaoProps {
  atual?: boolean;
  children: ReactNode;
  href: string;
  nome: string;
}

/** O título da seção sempre leva ao índice dela. */
function Secao({ atual, children, href, nome }: SecaoProps) {
  return (
    <section aria-label={nome} className="menu-secao">
      <h2 className="menu-secao-titulo">
        <a aria-current={atual ? 'page' : undefined} href={href}>
          {nome}
        </a>
      </h2>
      {children}
    </section>
  );
}

interface GrupoProps {
  aberto: boolean;
  aoAlternar: () => void;
  atual: boolean;
  children: ReactNode;
  contagem: number;
  nome: string;
}

/** Uma família: o título leva à família na Introdução, e o botão recolhe os itens, recuados sob a linha-guia. */
function Grupo({ aberto, aoAlternar, atual, children, contagem, nome }: GrupoProps) {
  const listaId = `grupo-${idDaFamilia(nome)}`;

  return (
    <div className="menu-grupo">
      <div className="menu-linha">
        <a
          aria-current={atual ? 'page' : undefined}
          className="menu-item"
          href={`${CAMINHO_DA_VISAO_GERAL}/familia-${idDaFamilia(nome)}`}
        >
          {nome}
          <span className="menu-contagem">{contagem}</span>
        </a>
        <ButtonIcon
          aria-controls={listaId}
          aria-expanded={aberto}
          icon={aberto ? <IconChevronDown /> : <IconChevronRight />}
          label={`${aberto ? 'Recolher' : 'Expandir'} ${nome}`}
          onClick={aoAlternar}
          size="xs"
          variant="ghost"
        />
      </div>
      <div className="menu-itens" hidden={!aberto} id={listaId}>
        {children}
      </div>
    </div>
  );
}

const TEMAS = [
  { label: 'Sistema', value: 'system' },
  { label: 'Claro', value: 'light' },
  { label: 'Escuro', value: 'dark' },
] as const;

export function App() {
  const { colorScheme: tema, setColorScheme: setTema } = useColorScheme({ storageKey: CHAVE_DO_TEMA });
  const [busca, setBusca] = useState('');
  const [gaveta, setGaveta] = useState(false);
  const campoDeBusca = useRef<HTMLInputElement>(null);
  const focarNaBusca = useRef(false);
  const rolagem = useRef<HTMLDivElement>(null);
  const posicoes = useRef(new Map<string, number>());
  const destinoDoLink = useRef<string | null>(null);
  const hashRenderizado = useRef('');
  const rota = useRota();
  const celular = useCelular();
  const celularRef = useRef(celular);
  celularRef.current = celular;
  const termo = normalizar(busca.trim());

  const atual = todasAsFamilias
    .flatMap((familia) => familia.componentes.map((componente) => ({ componente, familia: familia.nome })))
    .find(({ componente }) => componente.nome.toLowerCase() === rota.componente);

  const noComposicoes = rota.componente === ROTA_DAS_COMPOSICOES;
  const noFundamentos = rota.componente === 'fundamentos';
  const noPatterns = rota.componente === ROTA_DOS_PATTERNS;
  const noInicio = rota.componente === '';
  const indiceDaFamilia = familias.find(
    (familia) => rota.componente === 'visao-geral' && rota.secao === `familia-${idDaFamilia(familia.nome)}`,
  )?.nome;
  const familiaAtual =
    familias.find((familia) => familia.componentes.some((componente) => componente === atual?.componente))?.nome ??
    indiceDaFamilia;
  const noIntroducao = !atual && !noFundamentos && !noComposicoes && !noPatterns && !noInicio && !familiaAtual;
  const caminhoAtual = noFundamentos ? `#/fundamentos${rota.secao ? `/${rota.secao}` : ''}` : `#/${rota.componente}`;

  // Só o grupo da página aberta abre sozinho; o resto fica como a pessoa o deixou.
  const [escolhas, setEscolhas] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [familiaDaRota, setFamiliaDaRota] = useState(familiaAtual);

  if (familiaAtual !== familiaDaRota) {
    setFamiliaDaRota(familiaAtual);
    if (familiaAtual && escolhas.has(familiaAtual)) {
      const proximas = new Map(escolhas);
      proximas.delete(familiaAtual);
      setEscolhas(proximas);
    }
  }

  // Na busca, todas abertas: o resultado nao pode ficar escondido num grupo recolhido.
  const estaAberto = (nome: string) => Boolean(termo) || (escolhas.get(nome) ?? nome === familiaAtual);

  function alternar(nome: string) {
    setEscolhas(new Map(escolhas).set(nome, !estaAberto(nome)));
  }

  // A moldura demonstrada traz o proprio `main`, no `AppShell.Page`: o conteudo do Showcase nao pode ser outro em volta.
  const demonstraMoldura =
    (noComposicoes && telas.some((tela) => tela.id === rota.secao)) || atual?.componente.nome === 'AppShell';
  const Conteudo = demonstraMoldura ? 'div' : 'main';

  const combina = (...textos: string[]) => !termo || textos.some((texto) => normalizar(texto).includes(termo));
  const telasFiltradas = telas.filter((tela) => combina(tela.nome, tela.resumo, 'composições'));
  const patternsFiltrados = patterns.filter((pattern) => combina(pattern.nome, pattern.resumo, 'patterns'));
  const fundamentosFiltrados = PAGINAS_DE_FUNDAMENTOS.filter((pagina) =>
    combina(pagina.nome, pagina.resumo, 'fundamentos'),
  );
  const introducaoVisivel = combina('Introdução', 'começar');
  const filtradas = familias
    .map((familia) => ({
      ...familia,
      componentes: familia.componentes.filter((componente) => combina(componente.nome, componente.papel, familia.nome)),
    }))
    .filter((familia) => familia.componentes.length > 0);

  const tituloDaPagina = (() => {
    if (noInicio) {
      return undefined;
    }
    const paginaDeFundamentos = PAGINAS_DE_FUNDAMENTOS.find((pagina) => pagina.href === caminhoAtual);
    if (paginaDeFundamentos) {
      return paginaDeFundamentos.nome;
    }
    if (noComposicoes) {
      return telas.find((tela) => tela.id === rota.secao)?.nome ?? 'Composições de tela';
    }
    if (noPatterns) {
      return patterns.find((pattern) => pattern.id === rota.secao)?.nome ?? 'Patterns';
    }
    if (noFundamentos) {
      return 'Fundamentos';
    }
    return atual?.componente.nome ?? 'Introdução';
  })();

  useEffect(() => {
    document.title = tituloDaPagina ? `${tituloDaPagina} · ${NOME_DO_SITE}` : NOME_DO_SITE;
  }, [tituloDaPagina]);

  useEffect(() => {
    // O navegador não restaura a rolagem de um contêiner interno: quem guarda a posição de cada rota é a casca.
    history.scrollRestoration = 'manual';
  }, []);

  useLayoutEffect(() => {
    const lerTopo = () => (celularRef.current ? window.scrollY : (rolagem.current?.scrollTop ?? 0));
    const salvar = () => posicoes.current.set(hashRenderizado.current, lerTopo());
    const aoClicar = (evento: MouseEvent) => {
      const ancora = evento.target instanceof Element ? evento.target.closest('a[href^="#"]') : null;
      const outraAba = evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey;
      if (ancora && !outraAba) {
        salvar();
        destinoDoLink.current = ancora.getAttribute('href');
      }
    };
    const alvo: Window | HTMLElement | null = celular ? window : rolagem.current;

    document.addEventListener('click', aoClicar, true);
    alvo?.addEventListener('scroll', salvar, { passive: true });
    return () => {
      document.removeEventListener('click', aoClicar, true);
      alvo?.removeEventListener('scroll', salvar);
    };
  }, [celular]);

  useLayoutEffect(() => {
    const hash = window.location.hash;
    const idDoAlvo = noPatterns || noComposicoes ? rota.parte : rota.secao;
    const alvo = idDoAlvo ? document.getElementById(idDoAlvo) : null;
    const guardada = posicoes.current.get(hash);
    const porHistorico = destinoDoLink.current !== hash;
    const irPara = (topo: number) =>
      celularRef.current ? window.scrollTo(0, topo) : rolagem.current?.scrollTo(0, topo);

    hashRenderizado.current = hash;
    destinoDoLink.current = null;

    if (porHistorico && guardada !== undefined) {
      irPara(guardada);
    } else if (alvo) {
      alvo.scrollIntoView();
    } else {
      irPara(0);
    }
  }, [noComposicoes, noPatterns, rota.componente, rota.parte, rota.secao]);

  useEffect(() => {
    setGaveta(false);
  }, [rota.componente, rota.parte, rota.secao]);

  useEffect(() => {
    const itemAtual = document.querySelector(
      '.sidebar [aria-current="page"], [role="dialog"] .menu [aria-current="page"]',
    );
    if (itemAtual) {
      trazerParaAVista(itemAtual);
    }
  }, [gaveta, rota.componente, rota.secao]);

  useEffect(() => {
    if (gaveta && focarNaBusca.current) {
      campoDeBusca.current?.focus();
    }
  }, [gaveta]);

  useEffect(() => {
    function atalho(evento: KeyboardEvent) {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault();
        if (celularRef.current) {
          abrirBusca();
        } else {
          campoDeBusca.current?.focus();
        }
      }
    }

    window.addEventListener('keydown', atalho);
    return () => window.removeEventListener('keydown', atalho);
  }, []);

  function abrirBusca() {
    focarNaBusca.current = true;
    setGaveta(true);
  }

  const campo = (
    <InputText
      aria-keyshortcuts="Control+K"
      aria-label="Buscar componente"
      icon={<IconSearch />}
      onChange={(evento) => {
        setBusca(evento.currentTarget.value);
        // A pagina de entrada nao tem menu: quem busca vai para onde o resultado aparece.
        if (!celular && noInicio && evento.currentTarget.value.trim()) {
          window.location.hash = CAMINHO_DA_VISAO_GERAL;
        }
      }}
      placeholder={celular ? 'Buscar componente ou família' : 'Buscar componente ou família  (Ctrl K)'}
      ref={campoDeBusca}
      type="search"
      value={busca}
    />
  );

  const menu = (
    <nav aria-label="Documentação" className="menu">
      {introducaoVisivel && (
        <Secao href={CAMINHO_DA_VISAO_GERAL} nome="Começar">
          <Item atual={noIntroducao} href={CAMINHO_DA_VISAO_GERAL}>
            Introdução
          </Item>
        </Secao>
      )}
      {fundamentosFiltrados.length > 0 && (
        <Secao atual={noFundamentos && !rota.secao} href="#/fundamentos" nome="Fundamentos">
          {fundamentosFiltrados.map((pagina) => (
            <Item atual={pagina.href === caminhoAtual} href={pagina.href} key={pagina.href}>
              {pagina.nome}
            </Item>
          ))}
        </Secao>
      )}
      {filtradas.length > 0 && (
        <Secao href={CAMINHO_DA_VISAO_GERAL} nome="Componentes">
          {filtradas.map((familia) => (
            <Grupo
              aberto={estaAberto(familia.nome)}
              aoAlternar={() => alternar(familia.nome)}
              atual={familia.nome === indiceDaFamilia}
              contagem={familia.componentes.length}
              key={familia.nome}
              nome={familia.nome}
            >
              {familia.componentes.map((componente) => (
                <Item
                  atual={componente === atual?.componente}
                  href={`#/${componente.nome.toLowerCase()}`}
                  key={componente.nome}
                >
                  {componente.nome}
                </Item>
              ))}
            </Grupo>
          ))}
        </Secao>
      )}
      {patternsFiltrados.length > 0 && (
        <Secao atual={noPatterns && !rota.secao} href={CAMINHO_DOS_PATTERNS} nome="Patterns">
          {patternsFiltrados.map((pattern) => (
            <Item
              atual={noPatterns && rota.secao === pattern.id}
              href={`${CAMINHO_DOS_PATTERNS}/${pattern.id}`}
              key={pattern.id}
            >
              {pattern.nome}
            </Item>
          ))}
        </Secao>
      )}
      {telasFiltradas.length > 0 && (
        <Secao atual={noComposicoes && !rota.secao} href={CAMINHO_DAS_COMPOSICOES} nome="Composições">
          {telasFiltradas.map((tela) => (
            <Item
              atual={noComposicoes && rota.secao === tela.id}
              href={`${CAMINHO_DAS_COMPOSICOES}/${tela.id}`}
              key={tela.id}
            >
              {tela.nome}
            </Item>
          ))}
        </Secao>
      )}
      {!introducaoVisivel &&
        fundamentosFiltrados.length === 0 &&
        filtradas.length === 0 &&
        telasFiltradas.length === 0 &&
        patternsFiltrados.length === 0 && <p className="menu-vazio">Nenhum componente com esse nome.</p>}
    </nav>
  );

  const seletorDeTema = celular ? (
    <Menu
      items={TEMAS.map(({ label, value }) => ({
        checked: tema === value,
        key: value,
        label,
        onSelect: () => setTema(value as ColorScheme),
      }))}
      label="Tema"
      placement="bottom end"
    >
      <ButtonIcon icon={<IconCircleHalf />} label="Tema" variant="ghost" />
    </Menu>
  ) : (
    <SegmentedControl
      items={[...TEMAS]}
      label="Tema"
      onValueChange={(valor) => setTema(valor as ColorScheme)}
      size="sm"
      value={tema}
    />
  );

  return (
    <div className="shell">
      {/* O endereco guarda a rota; o atalho leva o foco sem troca-lo. */}
      <SkipLink
        href="#conteudo"
        onClick={(evento) => {
          evento.preventDefault();
          document.getElementById('conteudo')?.focus();
        }}
      />
      {/* Fora do fundo inerte da janela inteira das composicoes: o aviso de uma tela precisa ser ouvido e fechado. */}
      <ToastRegion data-fora-do-modal="" />
      <header className="topbar">
        <div className="topbar-conteudo">
          <a className="brand" href="#/">
            <span aria-hidden="true" className="brand-mark">
              DS
            </span>
            PlenusDS
          </a>
          {celular ? (
            <div className="topbar-end">
              <ButtonIcon icon={<IconSearch />} label="Buscar" onClick={abrirBusca} variant="ghost" />
              {seletorDeTema}
              <ButtonIcon
                aria-haspopup="dialog"
                icon={<IconList />}
                label="Menu"
                onClick={() => {
                  focarNaBusca.current = false;
                  setGaveta(true);
                }}
                variant="ghost"
              />
            </div>
          ) : (
            <>
              <div className="topbar-search">{campo}</div>
              <div className="topbar-end">
                <span className="version">v{version}</span>
                {seletorDeTema}
              </div>
            </>
          )}
        </div>
      </header>

      <div className="rolagem" ref={rolagem}>
        {noInicio ? (
          <Inicio />
        ) : (
          <div className="body">
            {!celular && <aside className="sidebar">{menu}</aside>}

            <Conteudo className={noComposicoes ? 'main main-composicao' : 'main'} id="conteudo" tabIndex={-1}>
              {noComposicoes ? (
                <Composicoes tela={rota.secao} />
              ) : noPatterns ? (
                <Patterns pattern={rota.secao} />
              ) : noFundamentos ? (
                <Fundamentos secao={rota.secao} />
              ) : atual ? (
                <PaginaDoComponente componente={atual.componente} familia={atual.familia} key={atual.componente.nome} />
              ) : (
                <VisaoGeral familias={familias} />
              )}
            </Conteudo>
          </div>
        )}
      </div>

      {celular && (
        <Drawer flush onOpenChange={setGaveta} open={gaveta} side="left" size="sm" title="Menu">
          <div className="menu-gaveta">
            <div className="menu-gaveta-busca">{campo}</div>
            {menu}
          </div>
        </Drawer>
      )}
    </div>
  );
}
