import type { ChartTimelineReading } from './ChartTimeline';
import { readingsToSegments, thresholdNames, thresholdSeries } from './timelineReadings';

const THRESHOLDS = [
  { intent: 'positive' as const, label: 'Normal', to: 60 },
  { intent: 'warning' as const, label: 'Atenção', to: 80 },
  { color: 'var(--pl-color-danger)', label: 'Crítico' },
];
const format = (value: number) => `${value} ms`;
const names = ['N', 'A', 'C'];

const read = (values: readonly (number | null)[], row = 'a'): ChartTimelineReading[] =>
  values.map((value, index) => ({ row, time: 8 + index, value }));

const convert = (readings: ChartTimelineReading[], merge = true, thresholds = THRESHOLDS) =>
  readingsToSegments(readings, 20, thresholds, { format, merge, names, scale: 'dayHours' });

describe('thresholdNames', () => {
  it('escreve o intervalo de cada faixa', () => {
    expect(thresholdNames(THRESHOLDS, { format, ranges: true })).toEqual([
      'Normal · abaixo de 60 ms',
      'Atenção · 60 ms até antes de 80 ms',
      'Crítico · 80 ms ou mais',
    ]);
  });

  it('sem o intervalo fica só o nome, salvo nome repetido', () => {
    expect(thresholdNames(THRESHOLDS, { format, ranges: false })).toEqual(['Normal', 'Atenção', 'Crítico']);
    expect(
      thresholdNames(
        [
          { label: 'Crítico', to: 10 },
          { label: 'Crítico', to: 20 },
        ],
        { format, ranges: false },
      ),
    ).toEqual(['Crítico · abaixo de 10 ms', 'Crítico · 10 ms até 20 ms']);
  });

  it('faixa sem nome leva só o intervalo, em pt-BR por padrão', () => {
    expect(thresholdNames([{ to: 1.5 }, {}])).toEqual(['abaixo de 1,5', '1,5 ou mais']);
  });

  it('gera as séries com cor e intenção, sem a faixa que não avança', () => {
    expect(thresholdSeries(THRESHOLDS, { format, ranges: false })).toEqual([
      { intent: 'positive', label: 'Normal' },
      { intent: 'warning', label: 'Atenção' },
      { color: 'var(--pl-color-danger)', label: 'Crítico' },
    ]);
    expect(thresholdSeries([{ to: 10 }, { to: 5 }], { format })).toHaveLength(1);
  });
});

describe('readingsToSegments', () => {
  it('põe o valor igual ao limite na faixa de cima', () => {
    expect(convert(read([59, 60, 79, 80]), false).map((segment) => segment.series)).toEqual(['N', 'A', 'A', 'C']);
  });

  it('trata como lacuna o valor nulo, o não finito e o que passa do último limite', () => {
    const segments = convert(read([10, null, Number.NaN, 101, 100]), true, [{ label: 'Normal', to: 100 } as never]);

    expect(segments.map(({ end, start }) => [start, end])).toEqual([
      [8, 9],
      [12, 20],
    ]);
  });

  it('une as seguidas da mesma faixa só com merge', () => {
    expect(convert(read([61, 78, 30]))).toEqual([
      { end: 10, label: 'leituras de 61 ms a 78 ms', row: 'a', series: 'A', start: 8 },
      { end: 20, label: 'leitura 30 ms', row: 'a', series: 'N', start: 10 },
    ]);
    expect(convert(read([61, 78, 30]), false)).toHaveLength(3);
  });

  it('ordena, fica com a última do mesmo instante e ignora o instante inválido', () => {
    const segments = convert([
      { row: 'a', time: 10, value: 90 },
      { row: 'a', time: 8, value: 10 },
      { row: 'a', time: 8, value: 70 },
      { row: 'a', time: Number.NaN, value: 10 },
      { row: 'b', time: 9, value: 10 },
    ]);

    expect(segments.map(({ end, row, series, start }) => [row, series, start, end])).toEqual([
      ['a', 'A', 8, 10],
      ['a', 'C', 10, 20],
      ['b', 'N', 9, 20],
    ]);
  });
});
