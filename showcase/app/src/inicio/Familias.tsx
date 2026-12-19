import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  ButtonIcon,
  Card,
  ChartBar,
  Checkbox,
  IconCalendar,
  IconFilter,
  IconLightning,
  IconLink,
  IconPencil,
  IconPlus,
  IconSearch,
  IconStar,
  IconTrash,
  InputText,
  Kbd,
  Pagination,
  Progress,
  SegmentedControl,
  Sparkline,
  Switch,
  Tag,
  Text,
  VisuallyHidden,
} from '@plenustech/design-system';
import { familias, idDaFamilia } from '../catalogo';
import { telas } from '../composicoes/telas';
import { patterns } from '../patterns/catalogo';

const DURACAO_DA_CONTAGEM = 1000;
const ACENTO = 'var(--pl-color-primary)';
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Verdadeiro, para sempre, a partir da primeira vez que o elemento aparece na tela. */
function useAoEntrar<T extends Element>() {
  const ref = useRef<T>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const elemento = ref.current;
    if (!elemento) {
      return;
    }
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisivel(true);
          observador.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return [ref, visivel] as const;
}

/** Conta de 0 a `total` uma vez, quando `ativo`; sem movimento, mostra o total desde o início. */
function useContagem(total: number, ativo: boolean) {
  const [valor, setValor] = useState(() => (semMovimento() ? total : 0));

  useEffect(() => {
    if (!ativo || semMovimento()) {
      return;
    }
    let quadro = 0;
    let inicio: number | undefined;
    const passo = (agora: number) => {
      inicio ??= agora;
      const andamento = Math.min((agora - inicio) / DURACAO_DA_CONTAGEM, 1);
      setValor(Math.round(total * (1 - (1 - andamento) ** 3)));
      if (andamento < 1) {
        quadro = requestAnimationFrame(passo);
      }
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [ativo, total]);

  return valor;
}

const MESES = ['J', 'A', 'S', 'O', 'N', 'D'];
const TENDENCIA = [3, 5, 4, 7, 6, 9, 8, 11];
const AMOSTRAS = [10, 30, 40, 50, 80];
const ICONES = [IconSearch, IconStar, IconCalendar, IconFilter, IconPencil, IconTrash, IconLink, IconLightning];

function Barras({ quantidade }: { quantidade: number }) {
  return (
    <>
      {Array.from({ length: quantidade }, (_, indice) => (
        <i key={indice} />
      ))}
    </>
  );
}

const MINIATURAS: Record<string, () => ReactNode> = {
  Ações: () => (
    <>
      <div className="inicio-mini-linha">
        <Button size="sm">Salvar</Button>
        <ButtonIcon icon={<IconPlus />} label="Adicionar" size="sm" />
      </div>
      <Button size="sm" variant="secondary">
        Cancelar
      </Button>
    </>
  ),
  Formulários: () => (
    <>
      <InputText aria-label="Nome" placeholder="Nome" size="sm" />
      <div className="inicio-mini-linha">
        <Checkbox aria-label="Aceito" checked onCheckedChange={() => undefined} />
        <Switch aria-label="Ativo" checked onCheckedChange={() => undefined} />
      </div>
    </>
  ),
  'Listagem e escolha': () => (
    <SegmentedControl
      items={[
        { label: 'Dia', value: 'dia' },
        { label: 'Mês', value: 'mes' },
        { label: 'Ano', value: 'ano' },
      ]}
      label="Período"
      onValueChange={() => undefined}
      value="mes"
    />
  ),
  Dados: () => (
    <>
      <div className="inicio-mini-linha inicio-mini-entre">
        <Text variant="caption">#1042</Text>
        <Badge tone="success">Pago</Badge>
      </div>
      <div className="inicio-mini-linha inicio-mini-entre">
        <Text variant="caption">#1043</Text>
        <Badge tone="warning">Aberto</Badge>
      </div>
      <Tag>Cliente</Tag>
    </>
  ),
  Gráficos: () => (
    <div className="inicio-mini-graficos">
      <Sparkline data={TENDENCIA} label="Tendência" width="100%" />
      <ChartBar
        accent={ACENTO}
        categories={MESES}
        height={64}
        hideTitle
        legend="none"
        series={[{ label: 'Vendas', values: [4, 6, 5, 8, 7, 10] }]}
        showTableToggle={false}
        title="Vendas"
      />
    </div>
  ),
  Feedback: () => (
    <>
      <Alert title="Salvo" tone="success">
        Tudo certo.
      </Alert>
      <Progress label="Envio" size="sm" value={65} />
    </>
  ),
  Navegação: () => (
    <>
      <Breadcrumb items={[{ label: 'Pedidos' }, { label: '1042' }]} label="Trilha" />
      <Pagination compact onPageChange={() => undefined} page={2} pageCount={8} />
    </>
  ),
  Sobreposições: () => (
    <div className="inicio-mini-dialogo">
      <span className="inicio-mini-fundo" />
      <Card>
        <Card.Body>
          <div className="inicio-mini-coluna">
            <Text variant="label">Excluir item?</Text>
            <Button size="sm">Excluir</Button>
          </div>
        </Card.Body>
      </Card>
    </div>
  ),
  Fundamentos: () => (
    <div className="inicio-mini-amostras">
      {AMOSTRAS.map((passo) => (
        <i key={passo} style={{ background: `var(--pl-palette-${passo})` }} />
      ))}
    </div>
  ),
  Ícones: () => (
    <div className="inicio-mini-icones">
      {ICONES.map((Icone, indice) => (
        <Icone key={indice} />
      ))}
    </div>
  ),
  Tipografia: () => (
    <div className="inicio-mini-tipos">
      <span>Aa</span>
      <div className="inicio-mini-coluna">
        <Text variant="label">Título</Text>
        <Text tone="secondary" variant="caption">
          Texto de apoio
        </Text>
      </div>
    </div>
  ),
  Acessibilidade: () => (
    <>
      <div className="inicio-mini-linha">
        <Kbd keys={['Tab']} />
        <Kbd keys={['Enter']} />
      </div>
      <span className="inicio-mini-foco">
        <Button size="sm" variant="secondary">
          Foco
        </Button>
      </span>
    </>
  ),
  Leiaute: () => (
    <div className="inicio-mini-blocos">
      <i style={{ gridColumn: 'span 4' }} />
      <i style={{ gridRow: 'span 2' }} />
      <i style={{ gridColumn: 'span 3' }} />
      <i />
      <i />
      <i />
    </div>
  ),
  Predefinições: () => (
    <div className="inicio-mini-colunas">
      <div className="inicio-mini-coluna">
        <Barras quantidade={3} />
      </div>
      <b />
    </div>
  ),
  Patterns: () => (
    <div className="inicio-mini-montado">
      <div className="inicio-mini-topo">
        <i />
        <Tag>Filtro</Tag>
      </div>
      <div className="inicio-mini-tabela">
        <Barras quantidade={3} />
      </div>
      <div className="inicio-mini-rodape">
        <i />
        <i />
      </div>
    </div>
  ),
  Composições: () => (
    <div className="inicio-mini-tela">
      <div className="inicio-mini-trilho">
        <Barras quantidade={4} />
      </div>
      <div className="inicio-mini-painel">
        <b />
        <div>
          <Barras quantidade={3} />
        </div>
      </div>
    </div>
  ),
};

interface Bloco {
  contagem: number;
  destino: string;
  largo?: boolean;
  nome: string;
}

const blocosDasFamilias: Bloco[] = familias
  .map((familia) => ({
    contagem: familia.componentes.filter((componente) => !componente.previsto).length,
    destino: `#/visao-geral/familia-${idDaFamilia(familia.nome)}`,
    largo: familia.nome === 'Formulários' || familia.nome === 'Dados',
    nome: familia.nome,
  }))
  .filter((bloco) => bloco.contagem > 0);

const BLOCOS: Bloco[] = [
  ...blocosDasFamilias,
  { contagem: patterns.length, destino: '#/patterns', largo: true, nome: 'Patterns' },
  { contagem: telas.length, destino: '#/composicoes', largo: true, nome: 'Composições' },
];

const totalDeFamilias = blocosDasFamilias.length;

/** O índice das famílias do catálogo, com o total de componentes contado ao entrar na tela. */
export function Familias({ total }: { total: number }) {
  const [ref, visivel] = useAoEntrar<HTMLElement>();
  const contagem = useContagem(total, visivel);

  return (
    <section
      aria-labelledby="inicio-familias-titulo"
      className="inicio-familias"
      data-visivel={visivel || undefined}
      ref={ref}
    >
      <h2 id="inicio-familias-titulo">
        <span aria-hidden="true" className="inicio-numero">
          {contagem}
        </span>
        <VisuallyHidden>{total}</VisuallyHidden> componentes em um pacote
      </h2>
      <p>{totalDeFamilias} famílias. Escolha por onde começar.</p>
      <ul className="inicio-familias-grade">
        {BLOCOS.map((bloco, indice) => (
          <li
            data-largo={bloco.largo || undefined}
            key={bloco.nome}
            style={{ '--inicio-ordem': indice } as CSSProperties}
          >
            <a className="inicio-familia" href={bloco.destino}>
              <span aria-hidden="true" className="inicio-miniatura" inert>
                {MINIATURAS[bloco.nome]()}
              </span>
              <span className="inicio-familia-rodape">
                <span className="inicio-familia-nome">{bloco.nome}</span>
                <span aria-hidden="true" className="inicio-seta">
                  →
                </span>
                <span className="inicio-familia-contagem">{bloco.contagem}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
