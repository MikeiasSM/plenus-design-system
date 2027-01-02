import { fireEvent, render, screen } from '@testing-library/react';
import { ChartTimeline, type ChartTimelineProps } from './ChartTimeline';

const day = (date: number, hour = 0) => new Date(2026, 2, date, hour);

const journey: ChartTimelineProps = {
  bands: [{ start: 22, end: 24, series: 'Noturno', label: 'Adicional' }],
  domain: [0, 24],
  markers: [
    { row: 'd3', series: 'Batida isolada', time: 21.5, label: 'Batida sem par' },
    { row: 'd2', series: 'Batida isolada', time: 7, shape: 'diamond' },
  ],
  referenceLines: [{ time: 12, label: 'Almoço' }],
  rowBands: [{ row: 'd2', series: 'Horário da jornada', start: 8, end: 12 }],
  rowSummary: () => ({ title: '9h10m', subtitle: '1h10m fora' }),
  rows: [
    { key: 'd2', label: 'Sex 02/10', group: 'g' },
    { key: 'd3', label: 'Sáb 03/10', group: 'g' },
    { key: 'd5', label: 'Seg 05/10', description: 'plantão' },
    { key: 'd6', label: 'Ter 06/10' },
  ],
  groups: [{ key: 'g', label: 'Semana' }],
  segments: [
    { row: 'd2', series: 'Antes da jornada', start: 6 + 50 / 60, end: 8 },
    { row: 'd2', series: 'Dentro da jornada', start: 8, end: 12, progress: 0.5 },
    { row: 'd2', series: 'Dentro da jornada', start: 11, end: 17, label: 'Turno' },
    { row: 'd5', series: 'Dentro da jornada', start: 8, end: 12 },
  ],
  series: [
    { label: 'Horário da jornada', color: 'var(--pl-color-border)' },
    { label: 'Dentro da jornada' },
    { label: 'Antes da jornada', intent: 'warning' },
    { label: 'Batida isolada', intent: 'neutral' },
    { label: 'Noturno' },
  ],
  timeScale: 'dayHours',
  title: 'Jornada de trabalho',
};

const project: ChartTimelineProps = {
  referenceLines: [{ time: day(10), label: 'Hoje' }],
  rows: [
    { key: 'a', label: 'Levantamento' },
    { key: 'b', label: 'Construção' },
    { key: 'c', label: 'Sem tarefa' },
  ],
  segments: [
    { row: 'a', series: 'Etapa', start: day(1, 9), end: day(9, 18), label: 'Ana' },
    { row: 'b', series: 'Etapa', start: day(8, 9), end: day(24, 18), progress: 0.4 },
  ],
  series: [{ label: 'Etapa' }],
  title: 'Cronograma',
};

const states: ChartTimelineProps = {
  axisPosition: 'bottom',
  height: 200,
  rows: [{ key: 'a', label: 'Fila' }],
  states: [
    { row: 'a', state: 'Ativa', time: day(1) },
    { row: 'a', state: 'Parada', time: day(3) },
  ],
  statesEnd: day(6),
  series: [{ label: 'Ativa' }, { label: 'Parada', intent: 'warning' }],
  title: 'Filas',
};

const cases: [string, ChartTimelineProps, boolean][] = [
  ['jornada', journey, false],
  ['jornada-botoes', { ...journey, onMarkClick: () => undefined }, false],
  ['jornada-tabela', journey, true],
  ['cronograma', project, false],
  ['cronograma-tabela', project, true],
  ['estados-com-altura', states, false],
];

function normalized(html: string) {
  return html
    .replace(/_([A-Za-z][A-Za-z0-9]*)_[0-9a-z]{5,}(?:_\d+)?/g, '$1')
    .replace(/(id|aria-labelledby|aria-describedby)="[^"]*"/g, '$1=""')
    .replace(/url\(#[^)]*\)/g, 'url(#)')
    .replace(/></g, '>\n<')
    .concat('\n');
}

describe('ChartTimeline sem as propriedades novas', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 640 });
  });
  afterEach(() => Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth'));

  it.each(cases)('mantém o HTML da versão anterior: %s', async (name, props, table) => {
    const { container } = render(<ChartTimeline {...props} />);

    if (table) {
      fireEvent.click(screen.getByRole('button', { name: 'Ver como tabela' }));
    }

    await expect(normalized(container.innerHTML)).toMatchFileSnapshot(`./__snapshots__/compat-${name}.txt`);
  });
});
