import { Card, EmptyState, IconTile, type IconTileSize, type IconTileTone } from '@plenustech/design-system';
import {
  IconBoxSeam,
  IconCheckCircle,
  IconExclamationOctagon,
  IconExclamationTriangle,
  IconInfoCircle,
} from '@plenustech/design-system/icons';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina } from '../estrutura/tipos';

const TONS = ['primary', 'neutral', 'info', 'success', 'warning', 'danger'] as const;
const TAMANHOS = ['sm', 'md', 'lg'] as const;

const playground = definirPlayground({
  inicial: { tone: 'primary', size: 'md', label: '' },
  controles: [
    { tipo: 'opcoes', nome: 'tone', opcoes: TONS },
    { tipo: 'opcoes', nome: 'size', opcoes: TAMANHOS },
    { tipo: 'texto', nome: 'label' },
  ],
  renderizar: (valores) => (
    <IconTile
      icon={<IconBoxSeam />}
      label={valores.label || undefined}
      size={valores.size as IconTileSize}
      tone={valores.tone as IconTileTone}
    />
  ),
  codigo: (valores) =>
    gerarJsx('IconTile', [
      ['icon', expr('<IconBoxSeam />')],
      ['tone', valores.tone, 'primary'],
      ['size', valores.size, 'md'],
      ['label', valores.label || undefined],
    ]),
});

const AVISOS = [
  ['danger', IconExclamationOctagon, 'Erro', 'Cobrança recusada'],
  ['warning', IconExclamationTriangle, 'Atenção', 'Estoque baixo'],
  ['success', IconCheckCircle, 'Concluído', 'Importação concluída'],
  ['info', IconInfoCircle, 'Informação', 'Manutenção programada'],
] as const;

const linha = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--pl-space-3)' } as const;

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Tons e tamanhos',
      descricao: 'sm 28px, md 32px e lg 48px, nos tons primary, neutral, info, success, warning e danger.',
      largo: true,
      Previa: () => (
        <div style={{ width: '100%', display: 'grid', gap: 'var(--pl-space-3)' }}>
          {TAMANHOS.map((size) => (
            <div key={size} style={linha}>
              {TONS.map((tone) => (
                <IconTile icon={<IconBoxSeam />} key={tone} size={size} tone={tone} />
              ))}
            </div>
          ))}
        </div>
      ),
      codigo: '<IconTile icon={<IconBoxSeam />} size="lg" tone="warning" />',
    },
    {
      titulo: 'Lista de avisos',
      descricao: 'O tom vem com a forma do ícone e um nome: a cor nunca é a única informação.',
      largo: true,
      Previa: () => (
        <div style={{ width: '100%', display: 'grid', gap: 'var(--pl-space-3)' }}>
          {AVISOS.map(([tone, Icone, nome, texto]) => (
            <div key={nome} style={linha}>
              <IconTile icon={<Icone />} label={nome} tone={tone} />
              <span>{texto}</span>
            </div>
          ))}
        </div>
      ),
      codigo: '<IconTile icon={<IconExclamationTriangle />} label="Atenção" tone="warning" />',
    },
    {
      titulo: 'No Card.Header',
      descricao: 'iconTone troca só as cores do ladrilho que o cabeçalho já desenha.',
      Previa: () => (
        <Card style={{ width: '100%' }}>
          <Card.Header icon={<IconExclamationTriangle />} iconTone="warning" title="Entregas de hoje" />
          <Card.Body>Duas com atraso previsto.</Card.Body>
        </Card>
      ),
      codigo: '<Card.Header icon={<IconExclamationTriangle />} iconTone="warning" title="Entregas de hoje" />',
    },
    {
      titulo: 'No EmptyState',
      descricao: 'iconTone troca o ladrilho elevado pelo tonal.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <EmptyState icon={<IconBoxSeam />} iconTone="primary" title="Nenhuma entrega" />
        </div>
      ),
      codigo: '<EmptyState icon={<IconBoxSeam />} iconTone="primary" title="Nenhuma entrega" />',
    },
  ],
  notaDaApi: 'Além destas, as propriedades nativas de <span> e o ref. Não recebe clique nem foco.',
  api: [
    { nome: 'icon', tipo: 'ReactNode', descricao: 'Obrigatório. O ladrilho define a medida dele.' },
    {
      nome: 'tone',
      tipo: "'primary' | 'neutral' | 'info' | 'success' | 'warning' | 'danger'",
      padrao: "'primary'",
      descricao: 'Cores do fundo e do traço.',
    },
    { nome: 'size', tipo: "'sm' | 'md' | 'lg'", padrao: "'md'", descricao: '28, 32 e 48px.' },
    { nome: 'label', tipo: 'string', descricao: 'Vira role="img" com esse nome; sem ele, aria-hidden.' },
  ],
};
