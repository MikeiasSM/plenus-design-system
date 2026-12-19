import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Button,
  ButtonIcon,
  CodeBlock,
  IconDesktop,
  IconMobile,
  IconTablet,
  SegmentedControl,
  VisuallyHidden,
} from '@plenustech/design-system';
import {
  mensagemConfiavel,
  ROTA_DA_PREVIA_DA_COMPOSICAO,
  useTemaDoDocumento,
  type MensagemDaPrevia,
  type MensagemParaAPreviaDaComposicao,
} from './janela';

const LARGURAS = [
  { chave: 'desktop', Icone: IconDesktop, maxima: '100%', rotulo: 'Desktop' },
  { chave: 'tablet', Icone: IconTablet, maxima: '768px', rotulo: 'Tablet, 768 pixels' },
  { chave: 'celular', Icone: IconMobile, maxima: '390px', rotulo: 'Celular, 390 pixels' },
] as const;

const ALTURA_INICIAL = 240;
const FEEDBACK_DA_COPIA_MS = 2000;

/** A previa numa janela propria, na rota de previa das composicoes: o `matchMedia` e as consultas de midia valem a largura do iframe. */
function JanelaDaPrevia({
  alturaDaPagina,
  largura,
  rota,
  titulo,
}: {
  alturaDaPagina?: boolean;
  largura: string;
  rota: string;
  titulo: string;
}) {
  const quadro = useRef<HTMLIFrameElement>(null);
  const pronta = useRef(false);
  const tema = useTemaDoDocumento();
  const [alturaMedida, setAlturaMedida] = useState(ALTURA_INICIAL);
  const mensagem = useRef<MensagemParaAPreviaDaComposicao>({ tema, tipo: 'tema' });

  mensagem.current = { tema, tipo: 'tema' };

  function enviar() {
    if (pronta.current) {
      quadro.current?.contentWindow?.postMessage(mensagem.current, window.location.origin);
    }
  }

  useEffect(() => {
    function receber(evento: MessageEvent<MensagemDaPrevia>) {
      if (!mensagemConfiavel(evento, quadro.current?.contentWindow ?? null)) {
        return;
      }

      if (evento.data?.tipo === 'pronto') {
        pronta.current = true;
        enviar();
      } else if (evento.data?.tipo === 'altura') {
        setAlturaMedida(evento.data.altura);
      }
    }

    window.addEventListener('message', receber);
    return () => window.removeEventListener('message', receber);
  }, []);

  useEffect(enviar, [tema]);

  return (
    <iframe
      className={alturaDaPagina ? 'demo-janela demo-janela-fixa' : 'demo-janela'}
      ref={quadro}
      src={`${window.location.pathname}${window.location.search}#/${ROTA_DA_PREVIA_DA_COMPOSICAO}/${rota}`}
      style={{ height: alturaDaPagina ? undefined : alturaMedida, maxWidth: largura }}
      title={titulo}
    />
  );
}

function useCopiar(codigo: string) {
  const [estado, setEstado] = useState<{ contagem: number; situacao: 'copiado' | 'falhou' | 'parado' }>({
    contagem: 0,
    situacao: 'parado',
  });

  useEffect(() => {
    if (estado.situacao !== 'copiado') {
      return undefined;
    }

    const espera = setTimeout(() => setEstado((atual) => ({ ...atual, situacao: 'parado' })), FEEDBACK_DA_COPIA_MS);
    return () => clearTimeout(espera);
  }, [estado]);

  async function copiar() {
    let copiou = false;

    try {
      await navigator.clipboard.writeText(codigo);
      copiou = true;
    } catch {
      copiou = false;
    }

    setEstado((atual) => ({ contagem: atual.contagem + 1, situacao: copiou ? 'copiado' : 'falhou' }));
  }

  return { ...estado, copiar };
}

interface Largura {
  maxima: string;
  rotulo: string;
}

interface DemonstracaoProps {
  /** Um controle a mais na barra, só na Prévia, como "Ocupar a janela". */
  acao?: ReactNode;
  /** A previa direta, na pagina. */
  children: ReactNode;
  /** O que o Copiar leva e a aba Codigo mostra. */
  codigo: string;
  /** Uma ou duas frases sobre o exemplo, acima da moldura. */
  descricao?: ReactNode;
  /** Mantem a previa direta mesmo com uma largura escolhida. */
  direta?: boolean;
  /**
   * Liga a troca de largura. `true` estreita a previa na propria pagina; uma funcao devolve a previa pronta para a
   * largura escolhida, como o iframe do playground.
   */
  larguras?: boolean | ((largura: Largura) => ReactNode);
  /**
   * Liga a troca de largura: a rota da previa em janela, como `pedidos/visoes-salvas`. Com `alturaDaPagina`, a altura
   * vem do CSS da pagina (`.demo-janela-fixa`), e nao do conteudo.
   */
  janela?: { alturaDaPagina?: boolean; rota: string };
  ligacao?: { href: string; rotulo: string };
  nome?: string;
  /** Sem o respiro em volta da previa, para a que ja traz o proprio leiaute. */
  semRecuo?: boolean;
  /** O titulo do exemplo, acima da moldura. */
  titulo?: string;
  /** Colore o titulo do que se faz ou se evita. */
  tom?: 'evite' | 'faca';
}

/** A moldura de uma demonstracao: titulo e descricao acima, e a barra com Previa/Codigo, larguras e Copiar sobre o corpo. */
export function Demonstracao({
  acao,
  children,
  codigo,
  descricao,
  direta,
  janela,
  larguras,
  ligacao,
  nome,
  semRecuo,
  titulo,
  tom,
}: DemonstracaoProps) {
  const [modo, setModo] = useState<'codigo' | 'previa'>('previa');
  const [largura, setLargura] = useState<(typeof LARGURAS)[number]['chave']>('desktop');
  const { contagem, copiar, situacao } = useCopiar(codigo);
  const escolhida = LARGURAS.find((item) => item.chave === largura) ?? LARGURAS[0];
  const comLarguras = Boolean(janela) || Boolean(larguras);
  const estreita = comLarguras && largura !== 'desktop' && !direta;
  const copiado = situacao === 'copiado';
  const rotuloDoModo = nome ?? titulo;

  function previa() {
    if (estreita && janela) {
      return (
        <JanelaDaPrevia
          alturaDaPagina={janela.alturaDaPagina}
          largura={escolhida.maxima}
          rota={janela.rota}
          titulo={`Prévia${rotuloDoModo ? ` de ${rotuloDoModo}` : ''}, ${escolhida.rotulo}`}
        />
      );
    }

    if (estreita && typeof larguras === 'function') {
      return larguras(escolhida);
    }

    return larguras === true ? (
      <div className="demo-estreita" style={{ maxWidth: estreita ? escolhida.maxima : undefined }}>
        {children}
      </div>
    ) : (
      children
    );
  }

  return (
    <div className="demo-exemplo">
      {titulo && <h3 className={tom ? `demo-titulo demo-titulo-${tom}` : 'demo-titulo'}>{titulo}</h3>}
      {descricao && <p className="demo-descricao">{descricao}</p>}
      <div className="demo">
        <div className="demo-barra">
          <SegmentedControl
            items={[
              { label: 'Prévia', value: 'previa' },
              { label: 'Código', value: 'codigo' },
            ]}
            label={rotuloDoModo ? `Modo de ${rotuloDoModo}` : 'Modo da demonstração'}
            onValueChange={(valor) => setModo(valor as 'codigo' | 'previa')}
            size="sm"
            value={modo}
          />
          {ligacao && (
            <a className="demo-ligacao" href={ligacao.href}>
              {ligacao.rotulo}
            </a>
          )}
          <div className="demo-controles">
            {comLarguras && modo === 'previa' && !direta && (
              <div aria-label="Largura da prévia" className="demo-larguras" role="group">
                {LARGURAS.map(({ chave, Icone, rotulo }) => (
                  <ButtonIcon
                    aria-pressed={largura === chave}
                    icon={<Icone />}
                    key={chave}
                    label={rotulo}
                    onClick={() => setLargura(chave)}
                    size="sm"
                    variant={largura === chave ? 'secondary' : 'ghost'}
                  />
                ))}
              </div>
            )}
            {modo === 'previa' && acao}
            <Button onClick={() => void copiar()} size="sm" variant="ghost">
              {copiado ? 'Copiado' : 'Copiar'}
            </Button>
            <VisuallyHidden>
              <span role="status">
                {situacao !== 'parado' && (
                  <span key={contagem}>{copiado ? 'Código copiado' : 'Não foi possível copiar o código'}</span>
                )}
              </span>
            </VisuallyHidden>
          </div>
        </div>
        <div className={semRecuo ? 'demo-corpo demo-corpo-solto' : 'demo-corpo'} hidden={modo !== 'previa'}>
          {previa()}
        </div>
        {modo === 'codigo' && <CodeBlock className="demo-codigo" code={codigo} copyable={false} syntax="tsx" />}
      </div>
    </div>
  );
}
