import type { ComponentProps, ReactNode } from 'react';
import {
  Badge,
  Button,
  ButtonIcon,
  IconFilter,
  IconChartBar,
  IconClose,
  IconMinusCircle,
  IconPlusCircle,
  IconSearch,
  InputText,
  type ButtonVariant,
  type TooltipPlacement,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';

const VARIANTES = ['primary', 'secondary', 'soft', 'ghost', 'danger', 'dangerGhost'] as const;
type ButtonIconSize = NonNullable<ComponentProps<typeof ButtonIcon>['size']>;

const TAMANHOS = ['xs', 'sm', 'md', 'lg'] as const;
const POSICOES = ['top', 'bottom', 'left', 'right'] as const;
const ALTURAS: Record<ButtonIconSize, number> = { xs: 24, sm: 32, md: 36, lg: 40 };
const ICONES: Record<string, ReactNode> = {
  IconSearch: <IconSearch />,
  IconClose: <IconClose />,
  IconPlusCircle: <IconPlusCircle />,
  IconMinusCircle: <IconMinusCircle />,
  IconChartBar: <IconChartBar />,
};

const playground = definirPlayground({
  inicial: {
    icon: 'IconSearch',
    label: 'Buscar',
    variant: 'secondary',
    size: 'md',
    tooltipPlacement: 'top',
    disabled: false,
    disabledReason: '',
    count: '0',
  },
  controles: [
    { tipo: 'opcoes', nome: 'icon', opcoes: Object.keys(ICONES) },
    { tipo: 'texto', nome: 'label' },
    { tipo: 'opcoes', nome: 'variant', opcoes: VARIANTES },
    { tipo: 'opcoes', nome: 'size', opcoes: TAMANHOS },
    { tipo: 'opcoes', nome: 'tooltipPlacement', opcoes: POSICOES },
    { tipo: 'booleano', nome: 'disabled' },
    { tipo: 'texto', nome: 'disabledReason' },
    { tipo: 'texto', nome: 'count' },
  ],
  renderizar: (valores, registrar) => (
    <ButtonIcon
      count={Number(valores.count) || undefined}
      disabled={valores.disabled}
      disabledReason={valores.disabledReason || undefined}
      icon={ICONES[valores.icon]}
      label={valores.label}
      onBlur={() => registrar('onBlur')}
      onClick={() => registrar('onClick')}
      onFocus={() => registrar('onFocus')}
      size={valores.size as ButtonIconSize}
      tooltipPlacement={valores.tooltipPlacement as TooltipPlacement}
      variant={valores.variant as ButtonVariant}
    />
  ),
  codigo: (valores) =>
    gerarJsx('ButtonIcon', [
      ['icon', expr(`<${valores.icon} />`)],
      ['label', valores.label],
      ['variant', valores.variant, 'secondary'],
      ['size', valores.size, 'md'],
      ['tooltipPlacement', valores.tooltipPlacement, 'top'],
      ['disabled', valores.disabled, false],
      ['disabledReason', valores.disabledReason, ''],
      ['count', Number(valores.count) ? expr(String(Number(valores.count))) : undefined],
      ['onClick', expr('buscar')],
    ]),
  verificar: (valores) => {
    const nome = valores.label.trim();
    const verificacoes: Verificacao[] = [
      nome
        ? { nivel: 'ok', titulo: 'Nome acessível', detalhe: `"${nome}", dito ao leitor de tela e mostrado como dica.` }
        : {
            nivel: 'falha',
            titulo: 'Sem nome acessível',
            detalhe: 'label é obrigatório: só o ícone não diz o que o botão faz.',
          },
      {
        nivel: 'ok',
        titulo: 'Alvo de toque',
        detalhe: `Quadrado de ${ALTURAS[valores.size as ButtonIconSize]}px, no mínimo dos 24px da WCAG 2.5.8.`,
      },
    ];

    if (valores.variant === 'primary') {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Quadrado na cor principal',
        detalhe: 'Chama mais atenção do que uma ação de ícone pede; por isso o padrão é secondary.',
      });
    }

    if (valores.disabled && valores.disabledReason.trim()) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Desabilitado com motivo',
        detalhe: 'Continua focável; a dica mostra o label e o motivo, e só o motivo descreve o botão.',
      });
    } else if (valores.disabled) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Desabilitado',
        detalhe: 'Sai da tabulação e não dispara eventos. Diga por que a ação não está disponível, com disabledReason.',
      });
    }

    if (Number(valores.count) > 0) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Contagem no nome',
        detalhe: `"${nome}, ${Number(valores.count)}": o selo fica fora da leitura e o nome diz a contagem.`,
      });
    }

    return verificacoes;
  },
});

const PESSOAS = ['Ana Ribeiro', 'Bruno Costa', 'Carla Mendes'];

const CODIGO_DAS_VARIANTES = `<ButtonIcon icon={<IconSearch />} label="Buscar, primary" variant="primary" />
<ButtonIcon icon={<IconSearch />} label="Buscar, secondary" variant="secondary" />
<ButtonIcon icon={<IconSearch />} label="Buscar, soft" variant="soft" />
<ButtonIcon icon={<IconSearch />} label="Buscar, ghost" variant="ghost" />
<ButtonIcon icon={<IconSearch />} label="Buscar, danger" variant="danger" />
<ButtonIcon icon={<IconSearch />} label="Buscar, dangerGhost" variant="dangerGhost" />`;

const CODIGO_DOS_TAMANHOS = `<ButtonIcon icon={<IconSearch />} label="Buscar, xs" size="xs" />

<ButtonIcon icon={<IconSearch />} label="Buscar, sm" size="sm" />
<Button size="sm" variant="secondary">sm · 32px</Button>

<ButtonIcon icon={<IconSearch />} label="Buscar, md" size="md" />
<Button size="md" variant="secondary">md · 36px</Button>

<ButtonIcon icon={<IconSearch />} label="Buscar, lg" size="lg" />
<Button size="lg" variant="secondary">lg · 40px</Button>`;

const CODIGO_DESABILITADO = '<ButtonIcon disabled icon={<IconSearch />} label="Buscar" />';

function Variantes() {
  return (
    <div className="stack">
      <div className="subsection">
        <h3>Variantes</h3>
        <Demonstracao codigo={CODIGO_DAS_VARIANTES}>
          <div className="demo-row">
            {VARIANTES.map((variante) => (
              <ButtonIcon icon={<IconSearch />} key={variante} label={`Buscar, ${variante}`} variant={variante} />
            ))}
          </div>
        </Demonstracao>
      </div>
      <div className="subsection">
        <h3>Tamanhos, na altura do Button</h3>
        <Demonstracao codigo={CODIGO_DOS_TAMANHOS}>
          <div className="demo-row">
            {TAMANHOS.map((tamanho) => (
              <span className="demo-row" key={tamanho}>
                <ButtonIcon icon={<IconSearch />} label={`Buscar, ${tamanho}`} size={tamanho} />
                {tamanho === 'xs' ? (
                  <code>xs · 24px</code>
                ) : (
                  <Button size={tamanho} variant="secondary">
                    {tamanho} · {ALTURAS[tamanho]}px
                  </Button>
                )}
              </span>
            ))}
          </div>
        </Demonstracao>
        <p className="note">
          Quadrado na altura do Button de cada tamanho, para alinhar com ele e com o InputText numa barra. O xs, de
          24px, não tem par no Button: é a ação numa linha densa ou dentro de um campo.
        </p>
      </div>
      <div className="subsection">
        <h3>Desabilitado</h3>
        <Demonstracao codigo={CODIGO_DESABILITADO}>
          <div className="demo-row">
            {VARIANTES.map((variante) => (
              <ButtonIcon
                disabled
                icon={<IconSearch />}
                key={variante}
                label={`Buscar, ${variante}`}
                variant={variante}
              />
            ))}
          </div>
        </Demonstracao>
      </div>
    </div>
  );
}

function Modos() {
  return (
    <dl className="modes">
      <dt>
        <code>label</code>
      </dt>
      <dd>
        Obrigatório. Vai ao <code>aria-label</code> e à dica do Tooltip, que aparece no foco e, com o ponteiro, depois
        de meio segundo. Escape fecha a dica.
      </dd>
      <dt>
        <code>variant</code>
      </dt>
      <dd>
        <code>secondary</code> por padrão, e não <code>primary</code> como o Button: um quadrado na cor principal chama
        mais atenção do que uma ação de ícone pede.
      </dd>
      <dt>
        <code>tooltipPlacement</code>
      </dt>
      <dd>
        Lado da dica, <code>top</code> por padrão. Numa coluna de ações de tabela, <code>left</code> ou{' '}
        <code>right</code> não cobre a linha de cima nem o cabeçalho.
      </dd>
      <dt>
        Sem <code>loading</code>
      </dt>
      <dd>No quadrado, o indicador disputaria o lugar do ícone. Nasce quando houver consumidor pedindo.</dd>
      <dt>
        <code>disabled</code>
      </dt>
      <dd>Desabilita o botão nativo: sai da ordem de tabulação e não dispara eventos.</dd>
      <dt>
        <code>disabledReason</code>
      </dt>
      <dd>
        Com <code>disabled</code>, o botão segue focável com <code>aria-disabled</code>; a dica mostra o label e o
        motivo, e só o motivo o descreve.
      </dd>
      <dt>
        <code>count</code> e <code>countLabel</code>
      </dt>
      <dd>
        Selo de contagem no canto, fora da leitura; o nome vira <code>countLabel(count)</code>, por padrão{' '}
        <code>label, n</code>. Acima de 99, o selo mostra 99+.
      </dd>
      <dt>Dica e descrição</dt>
      <dd>A dica repete o label e por isso não descreve o botão: o leitor de tela ouve o nome uma vez.</dd>
    </dl>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Fechar um painel',
      descricao: 'O contexto já diz o que o X faz; o label diz ao leitor de tela.',
      Previa: () => (
        <div className="demo-box demo-row" style={{ width: '100%', justifyContent: 'space-between' }}>
          <strong>Filtros</strong>
          <ButtonIcon icon={<IconClose />} label="Fechar filtros" size="sm" variant="ghost" />
        </div>
      ),
      codigo:
        '<ButtonIcon\n  icon={<IconClose />}\n  label="Fechar filtros"\n  size="sm"\n  variant="ghost"\n  onClick={fechar}\n/>',
    },
    {
      titulo: 'Ação de uma linha',
      descricao: 'Cada botão nomeia o registro: "Remover Ana Ribeiro", e não só "Remover".',
      Previa: () => (
        <div className="stack" style={{ width: '100%' }}>
          {PESSOAS.map((pessoa) => (
            <div className="demo-row" key={pessoa} style={{ justifyContent: 'space-between' }}>
              <span>{pessoa}</span>
              <ButtonIcon icon={<IconMinusCircle />} label={`Remover ${pessoa}`} size="sm" variant="ghost" />
            </div>
          ))}
        </div>
      ),
      codigo:
        '{pessoas.map((pessoa) => (\n  <ButtonIcon\n    key={pessoa.id}\n    icon={<IconMinusCircle />}\n    label={`Remover ${pessoa.nome}`}\n    size="sm"\n    variant="ghost"\n    onClick={() => remover(pessoa)}\n  />\n))}',
    },
    {
      titulo: 'Como link',
      descricao: 'Com href, o ButtonIcon é um <a>: o label segue como nome do link e como dica.',
      Previa: () => (
        <>
          <ButtonIcon href="#/buttonicon" icon={<IconChartBar />} label="Abrir relatórios" />
          <ButtonIcon href="#/buttonicon" icon={<IconSearch />} label="Abrir busca" variant="ghost" />
        </>
      ),
      codigo:
        '<ButtonIcon href="/relatorios" icon={<IconChartBar />} label="Abrir relatórios" />\n<ButtonIcon\n  as={Link}\n  linkProps={{ to: \'/busca\' }}\n  icon={<IconSearch />}\n  label="Abrir busca"\n  variant="ghost"\n/>',
    },
    {
      titulo: 'Contagem',
      descricao: 'O selo mostra a contagem; o leitor de tela ouve "Filtros, 3". Acima de 99, 99+.',
      Previa: () => (
        <>
          <ButtonIcon count={3} icon={<IconFilter />} label="Filtros" variant="ghost" />
          <ButtonIcon count={128} countLabel={(n) => `${n} filtros ativos`} icon={<IconFilter />} label="Filtros" />
          <span className="demo-row">
            Pendentes <Badge variant="count">{12}</Badge>
          </span>
        </>
      ),
      codigo:
        '<ButtonIcon count={3} icon={<IconFilter />} label="Filtros" variant="ghost" />\n<ButtonIcon\n  count={128}\n  countLabel={(n) => `${n} filtros ativos`}\n  icon={<IconFilter />}\n  label="Filtros"\n/>\n\n<Badge variant="count">{12}</Badge>',
    },
    {
      titulo: 'Desabilitado com motivo',
      descricao: 'Chegue pelo Tab: o botão recebe o foco e a dica diz por que a ação não vale agora.',
      Previa: () => (
        <ButtonIcon disabled disabledReason="Só o autor pode excluir" icon={<IconMinusCircle />} label="Excluir" />
      ),
      codigo:
        '<ButtonIcon\n  disabled\n  disabledReason="Só o autor pode excluir"\n  icon={<IconMinusCircle />}\n  label="Excluir"\n/>',
    },
    {
      titulo: 'Dentro de um campo',
      descricao: 'O xs, de 24px, cabe numa linha densa.',
      Previa: () => (
        <div className="stack" style={{ width: '100%' }}>
          {PESSOAS.map((pessoa) => (
            <div className="demo-row" key={pessoa} style={{ justifyContent: 'space-between' }}>
              <span>{pessoa}</span>
              <ButtonIcon icon={<IconClose />} label={`Remover ${pessoa}`} size="xs" variant="ghost" />
            </div>
          ))}
        </div>
      ),
      codigo: '<ButtonIcon icon={<IconClose />} label={`Remover ${pessoa.nome}`} size="xs" variant="ghost" />',
    },
    {
      titulo: 'Ao lado da busca',
      descricao: 'Na altura do InputText médio, o botão fecha a barra sem texto repetido.',
      Previa: () => (
        <div className="demo-row" style={{ width: '100%', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <InputText icon={<IconSearch />} label="Buscar pedidos" placeholder="Número ou cliente" type="search" />
          </div>
          <ButtonIcon icon={<IconChartBar />} label="Ver como gráfico" />
        </div>
      ),
      codigo:
        '<InputText\n  icon={<IconSearch />}\n  label="Buscar pedidos"\n  placeholder="Número ou cliente"\n  type="search"\n/>\n<ButtonIcon icon={<IconChartBar />} label="Ver como gráfico" />',
    },
  ],
  faca: {
    Previa: () => (
      <>
        <ButtonIcon icon={<IconClose />} label="Fechar" variant="ghost" />
        <Button>
          <IconPlusCircle />
          Novo registro
        </Button>
      </>
    ),
    texto:
      'Ícone sozinho quando o texto não cabe ou repetiria o contexto, como o fechar. Havendo espaço, Button com texto.',
    codigo: `<ButtonIcon icon={<IconClose />} label="Fechar" variant="ghost" />
<Button>
  <IconPlusCircle />
  Novo registro
</Button>`,
  },
  evite: {
    Previa: () => <ButtonIcon icon={<IconPlusCircle />} label="Novo registro" variant="primary" />,
    texto: 'A ação principal só em ícone, com espaço de sobra: a pessoa precisa adivinhar o que ele faz.',
    codigo: '<ButtonIcon icon={<IconPlusCircle />} label="Novo registro" variant="primary" />',
  },
  Variantes,
  Modos,
  teclado: [
    { teclas: ['Tab'], acao: 'Leva o foco ao botão e mostra o label como dica.' },
    { teclas: ['Enter', 'Espaço'], acao: 'Aciona a operação.' },
    { teclas: ['Escape'], acao: 'Fecha a dica, com o foco no botão.' },
  ],
  garantias: [
    {
      garantia: 'Nome acessível',
      como: (
        <>
          O <code>label</code> vai ao <code>aria-label</code>; o ícone fica fora da leitura.
        </>
      ),
      teste: 'ButtonIcon.test.tsx',
    },
    {
      garantia: 'Dica no teclado',
      como: 'O label aparece como dica também a quem chega pelo foco.',
      teste: 'ButtonIcon.test.tsx',
    },
    { garantia: 'Dica dispensável', como: 'Escape e a saída do foco fecham a dica.', teste: 'Tooltip.test.tsx' },
    {
      garantia: 'Semântica nativa',
      como: (
        <>
          Elemento <code>&lt;button&gt;</code>, composto do Button; com <code>href</code>, <code>as</code> ou{' '}
          <code>linkProps</code>, <code>&lt;a href&gt;</code>, com o <code>label</code> como nome.
        </>
      ),
      teste: 'ButtonIcon.test.tsx',
    },
  ],
  notaDaApi:
    'Além destas, as propriedades nativas de <button>, exceto aria-label e children, e o ref (do <a>, quando é link).',
  api: [
    { nome: 'icon', tipo: 'ReactNode', descricao: 'O ícone. Obrigatório; fica fora da leitura.' },
    { nome: 'label', tipo: 'string', descricao: 'Nome do botão, obrigatório: vai ao leitor de tela e à dica.' },
    {
      nome: 'variant',
      tipo: "'primary' | 'secondary' | 'soft' | 'ghost' | 'neutral' | 'danger' | 'dangerGhost'",
      padrao: "'secondary'",
      descricao: 'Peso visual, como no Button.',
    },
    {
      nome: 'size',
      tipo: "'xs' | 'sm' | 'md' | 'lg'",
      padrao: "'md'",
      descricao: 'Quadrado de 24, 32, 36 ou 40px; do sm ao lg, a altura do Button.',
    },
    {
      nome: 'count',
      tipo: 'number',
      descricao: 'Selo de contagem no canto, fora da leitura. Zero ou ausente, sem selo.',
    },
    {
      nome: 'countLabel',
      tipo: '(count: number) => string',
      padrao: '`${label}, ${n}`',
      descricao: 'Nome do botão com a contagem.',
    },
    {
      nome: 'disabledReason',
      tipo: 'string',
      descricao: 'Com disabled, o botão segue focável; a dica mostra o label e o motivo, que o descreve.',
    },
    {
      nome: 'tooltipPlacement',
      tipo: "'top' | 'bottom' | 'left' | 'right'",
      padrao: "'top'",
      descricao: 'Lado do botão em que a dica aparece.',
    },
    { nome: 'disabled', tipo: 'boolean', padrao: 'false', descricao: 'Desabilita o botão nativo.' },
    {
      nome: 'type',
      tipo: "'button' | 'submit' | 'reset'",
      padrao: "'button'",
      descricao: 'Herdado do Button: envio só quando pedido. Não vale para link.',
    },
    { nome: 'href', tipo: 'string', descricao: 'Herdado do Button: vira um <a href>, com o label como nome.' },
    {
      nome: 'as',
      tipo: 'ElementType',
      padrao: "'a'",
      descricao: 'Herdado do Button: componente de link da aplicação.',
    },
    {
      nome: 'linkProps',
      tipo: 'Record<string, unknown>',
      descricao: 'Herdado do Button: propriedades entregues ao componente de link.',
    },
  ],
};
