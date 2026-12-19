import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  IconChevronRight,
  IconSearch,
  InputText,
  SegmentedControl,
  SkipLink,
  ToastRegion,
  useColorScheme,
  type ColorScheme,
} from '@plenustech/design-system';
import { version } from '../../../package.json';
import { familias } from './catalogo';
import { Composicoes } from './composicoes/Composicoes';
import { CAMINHO_DAS_COMPOSICOES, ROTA_DAS_COMPOSICOES } from './composicoes/menu';
import { telas } from './composicoes/telas';
import { CHAVE_DO_TEMA } from './estrutura/janela';
import { PaginaDoComponente } from './estrutura/PaginaDoComponente';
import { VisaoGeral } from './estrutura/VisaoGeral';
import { Fundamentos } from './fundamentos/Fundamentos';
import { CAMINHO_DA_VISAO_GERAL, Inicio } from './inicio/Inicio';
import { CAMINHO_DOS_PATTERNS, ROTA_DOS_PATTERNS, patterns } from './patterns/catalogo';
import { Patterns } from './patterns/Patterns';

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

const GRUPO_DOS_PATTERNS = 'Patterns';
const GRUPO_DAS_COMPOSICOES = 'Composições';

interface GrupoRecolhivelProps {
  aberto: boolean;
  aoAlternar: () => void;
  children: ReactNode;
  contagem: number;
  nome: string;
}

/** Um modulo do menu que recolhe; os itens ficam recuados sob ele, com a linha-guia do nivel. */
function GrupoRecolhivel({ aberto, aoAlternar, children, contagem, nome }: GrupoRecolhivelProps) {
  const listaId = `grupo-${normalizar(nome).replace(/\W+/g, '-')}`;

  return (
    <div className="sidebar-group">
      {/* pl-verificar-ignorar html-cru navegação do próprio showcase, estilizada por showcase.css */}
      <button
        aria-controls={listaId}
        aria-expanded={aberto}
        className="sidebar-title"
        onClick={aoAlternar}
        type="button"
      >
        <IconChevronRight aria-hidden="true" className="sidebar-chevron" size={12} />
        <span>{nome}</span>
        <span className="sidebar-count">{contagem}</span>
      </button>
      <div className="sidebar-items" hidden={!aberto} id={listaId}>
        {children}
      </div>
    </div>
  );
}

export function App() {
  const { colorScheme: tema, setColorScheme: setTema } = useColorScheme({ storageKey: CHAVE_DO_TEMA });
  const [busca, setBusca] = useState('');
  const campoDeBusca = useRef<HTMLInputElement>(null);
  const rota = useRota();
  const termo = normalizar(busca.trim());

  const atual = familias
    .flatMap((familia) => familia.componentes.map((componente) => ({ componente, familia: familia.nome })))
    .find(({ componente }) => componente.nome.toLowerCase() === rota.componente);

  const noComposicoes = rota.componente === ROTA_DAS_COMPOSICOES;
  const noFundamentos = rota.componente === 'fundamentos';
  const noPatterns = rota.componente === ROTA_DOS_PATTERNS;
  const noInicio = rota.componente === '';
  const grupoAtual =
    atual?.familia ?? (noPatterns ? GRUPO_DOS_PATTERNS : noComposicoes ? GRUPO_DAS_COMPOSICOES : undefined);

  // O grupo da pagina aberta comeca expandido; os outros, como a pessoa os deixou.
  const [abertas, setAbertas] = useState<ReadonlySet<string>>(() => new Set(grupoAtual ? [grupoAtual] : []));
  const [grupoDaRota, setGrupoDaRota] = useState(grupoAtual);

  if (grupoAtual !== grupoDaRota) {
    setGrupoDaRota(grupoAtual);
    if (grupoAtual && !abertas.has(grupoAtual)) {
      setAbertas(new Set([...abertas, grupoAtual]));
    }
  }

  function alternar(nome: string) {
    const proximas = new Set(abertas);
    if (!proximas.delete(nome)) {
      proximas.add(nome);
    }
    setAbertas(proximas);
  }

  // A moldura demonstrada traz o proprio `main`, no `AppShell.Page`: o conteudo do Showcase nao pode ser outro em volta.
  const demonstraMoldura =
    (noComposicoes && telas.some((tela) => tela.id === rota.secao)) || atual?.componente.nome === 'AppShell';
  const Conteudo = demonstraMoldura ? 'div' : 'main';
  const telasFiltradas = telas.filter(
    (tela) => !termo || [tela.nome, tela.resumo, 'composições'].some((texto) => normalizar(texto).includes(termo)),
  );

  const patternsFiltrados = patterns.filter(
    (pattern) =>
      !termo || [pattern.nome, pattern.resumo, 'patterns'].some((texto) => normalizar(texto).includes(termo)),
  );

  const filtradas = familias
    .map((familia) => ({
      ...familia,
      componentes: familia.componentes.filter(
        (componente) =>
          !termo ||
          [componente.nome, componente.papel, familia.nome].some((texto) => normalizar(texto).includes(termo)),
      ),
    }))
    .filter((familia) => familia.componentes.length > 0);

  useEffect(() => {
    const idDoAlvo = noPatterns || noComposicoes ? rota.parte : rota.secao;
    const alvo = idDoAlvo ? document.getElementById(idDoAlvo) : null;

    if (alvo) {
      alvo.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [noComposicoes, noPatterns, rota.componente, rota.parte, rota.secao]);

  useEffect(() => {
    function atalho(evento: KeyboardEvent) {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault();
        campoDeBusca.current?.focus();
      }
    }

    window.addEventListener('keydown', atalho);
    return () => window.removeEventListener('keydown', atalho);
  }, []);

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
        <a className="brand" href="#/">
          <span aria-hidden="true" className="brand-mark">
            P
          </span>
          PlenusDS
        </a>
        <div className="topbar-search">
          <InputText
            aria-keyshortcuts="Control+K"
            aria-label="Buscar componente"
            icon={<IconSearch />}
            onChange={(evento) => {
              setBusca(evento.currentTarget.value);
              // A pagina de entrada nao tem menu: quem busca vai para onde o resultado aparece.
              if (noInicio && evento.currentTarget.value.trim()) {
                window.location.hash = CAMINHO_DA_VISAO_GERAL;
              }
            }}
            placeholder="Buscar componente ou família  (Ctrl K)"
            ref={campoDeBusca}
            type="search"
            value={busca}
          />
        </div>
        <div className="topbar-end">
          <span className="version">v{version}</span>
          <SegmentedControl
            items={[
              { label: 'Sistema', value: 'system' },
              { label: 'Claro', value: 'light' },
              { label: 'Escuro', value: 'dark' },
            ]}
            label="Tema"
            onValueChange={(valor) => setTema(valor as ColorScheme)}
            size="sm"
            value={tema}
          />
        </div>
      </header>

      {noInicio ? (
        <Inicio />
      ) : (
        <div className="body">
          <nav aria-label="Componentes" className="sidebar">
            <a
              aria-current={atual || noComposicoes || noFundamentos || noPatterns ? undefined : 'page'}
              className="sidebar-home"
              href={CAMINHO_DA_VISAO_GERAL}
            >
              Visão geral
            </a>
            <a aria-current={noFundamentos ? 'page' : undefined} className="sidebar-home" href="#/fundamentos">
              Fundamentos
            </a>
            {patternsFiltrados.length > 0 && (
              <GrupoRecolhivel
                aberto={Boolean(termo) || abertas.has(GRUPO_DOS_PATTERNS)}
                aoAlternar={() => alternar(GRUPO_DOS_PATTERNS)}
                contagem={patternsFiltrados.length}
                nome={GRUPO_DOS_PATTERNS}
              >
                <a
                  aria-current={noPatterns && !rota.secao ? 'page' : undefined}
                  className="sidebar-item"
                  href={CAMINHO_DOS_PATTERNS}
                >
                  Todos os patterns
                </a>
                {patternsFiltrados.map((pattern) => (
                  <a
                    aria-current={noPatterns && rota.secao === pattern.id ? 'page' : undefined}
                    className="sidebar-item"
                    href={`${CAMINHO_DOS_PATTERNS}/${pattern.id}`}
                    key={pattern.id}
                  >
                    {pattern.nome}
                  </a>
                ))}
              </GrupoRecolhivel>
            )}
            {filtradas.map((familia) => (
              // Na busca, todas abertas: o resultado nao pode ficar escondido num modulo recolhido.
              <GrupoRecolhivel
                aberto={Boolean(termo) || abertas.has(familia.nome)}
                aoAlternar={() => alternar(familia.nome)}
                contagem={familia.componentes.length}
                key={familia.nome}
                nome={familia.nome}
              >
                {familia.componentes.map((componente) => (
                  <a
                    aria-current={componente === atual?.componente ? 'page' : undefined}
                    className="sidebar-item"
                    href={`#/${componente.nome.toLowerCase()}`}
                    key={componente.nome}
                  >
                    {componente.nome}
                    {componente.previsto && <span className="sidebar-planned">previsto</span>}
                  </a>
                ))}
              </GrupoRecolhivel>
            ))}
            {telasFiltradas.length > 0 && (
              <GrupoRecolhivel
                aberto={Boolean(termo) || abertas.has(GRUPO_DAS_COMPOSICOES)}
                aoAlternar={() => alternar(GRUPO_DAS_COMPOSICOES)}
                contagem={telasFiltradas.length}
                nome={GRUPO_DAS_COMPOSICOES}
              >
                <a
                  aria-current={noComposicoes && !rota.secao ? 'page' : undefined}
                  className="sidebar-item"
                  href={CAMINHO_DAS_COMPOSICOES}
                >
                  Todas as composições
                </a>
                {telasFiltradas.map((tela) => (
                  <a
                    aria-current={noComposicoes && rota.secao === tela.id ? 'page' : undefined}
                    className="sidebar-item"
                    href={`${CAMINHO_DAS_COMPOSICOES}/${tela.id}`}
                    key={tela.id}
                  >
                    {tela.nome}
                  </a>
                ))}
              </GrupoRecolhivel>
            )}
            {filtradas.length === 0 && telasFiltradas.length === 0 && patternsFiltrados.length === 0 && (
              <p className="sidebar-empty">Nenhum componente com esse nome.</p>
            )}
          </nav>

          <Conteudo className={noComposicoes ? 'main main-composicao' : 'main'} id="conteudo" tabIndex={-1}>
            {noComposicoes ? (
              <Composicoes tela={rota.secao} />
            ) : noPatterns ? (
              <Patterns pattern={rota.secao} />
            ) : noFundamentos ? (
              <Fundamentos />
            ) : atual ? (
              <PaginaDoComponente componente={atual.componente} familia={atual.familia} key={atual.componente.nome} />
            ) : (
              <VisaoGeral familias={familias} />
            )}
          </Conteudo>
        </div>
      )}
    </div>
  );
}
