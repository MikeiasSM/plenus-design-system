import { autoDomain, timeTicks } from './timelineTime';

const day = (date: number, hours = 0, month = 9) => new Date(2026, month, date, hours).getTime();

describe('autoDomain', () => {
  it('arredonda as horas do dia para a hora cheia, sem passar de 0h a 24h', () => {
    expect(autoDomain([6 + 50 / 60, 17.2], 'dayHours')).toEqual([6, 18]);
    expect(autoDomain([22, 30], 'dayHours')).toEqual([22, 24]);
    expect(autoDomain([], 'dayHours')).toEqual([0, 24]);
  });

  it('arredonda as datas para o dia, com pelo menos um dia de faixa', () => {
    expect(autoDomain([day(12, 7), day(14, 19)], 'calendar')).toEqual([day(12), day(15)]);
    expect(autoDomain([day(12, 7), day(14)], 'calendar')).toEqual([day(12), day(14)]);
    expect(autoDomain([day(12, 7), day(12, 9)], 'calendar')).toEqual([day(12), day(13)]);
  });

  it('ignora o instante invalido', () => {
    expect(autoDomain([Number.NaN, 8, 12], 'dayHours')).toEqual([8, 12]);
  });
});

describe('timeTicks', () => {
  it('escolhe o passo de horas que deixa espaco entre as marcas', () => {
    expect(timeTicks([0, 24], 'dayHours', 600).map((tick) => tick.label)).toEqual([
      '0h',
      '3h',
      '6h',
      '9h',
      '12h',
      '15h',
      '18h',
      '21h',
      '24h',
    ]);
    expect(timeTicks([0, 24], 'dayHours', 100).map((tick) => tick.label)).toEqual(['0h', '12h', '24h']);
  });

  it('marca cada dia enquanto cabe, com o dia da semana quando sobra espaco', () => {
    expect(timeTicks([day(12), day(15)], 'calendar', 300).map((tick) => tick.label)).toEqual([
      'Seg 12/10',
      'Ter 13/10',
      'Qua 14/10',
      'Qui 15/10',
    ]);
    expect(timeTicks([day(12), day(15)], 'calendar', 150).map((tick) => tick.label)).toEqual([
      '12/10',
      '13/10',
      '14/10',
      '15/10',
    ]);
  });

  it('passa para as segundas-feiras e depois para o primeiro de cada mes', () => {
    expect(timeTicks([day(1), day(31)], 'calendar', 300).map((tick) => tick.label)).toEqual([
      '05/10',
      '12/10',
      '19/10',
      '26/10',
    ]);
    expect(timeTicks([day(1, 0, 0), day(1, 0, 6)], 'calendar', 300).map((tick) => tick.label)).toEqual([
      '01/01',
      '01/02',
      '01/03',
      '01/04',
      '01/05',
      '01/06',
      '01/07',
    ]);
  });
});

describe('timeTicks com o período curto', () => {
  const labels = (start: number, end: number, width: number) =>
    timeTicks([start, end], 'calendar', width).map((tick) => tick.label);
  const at = (date: number, hours: number, minutes = 0) => new Date(2026, 9, date, hours, minutes).getTime();

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('marca horas abaixo de 3 dias, com o dia na virada', () => {
    expect(labels(day(12), day(13), 400)).toEqual(['12/10', '3h', '6h', '9h', '12h', '15h', '18h', '21h', '13/10']);
    expect(labels(day(12, 12), day(13, 12), 100)).toEqual(['12h', '13/10', '12h']);
    expect(labels(day(12), day(13), 2000)[0]).toBe('Seg 12/10');
  });

  it('chega a 30 e 15 minutos na faixa curta', () => {
    expect(labels(at(12, 14), at(12, 16), 200)).toEqual(['14h', '14h30', '15h', '15h30', '16h']);
    expect(labels(at(12, 14), at(12, 15), 200)).toEqual(['14h', '14h15', '14h30', '14h45', '15h']);
    expect(timeTicks([14, 15], 'dayHours', 200, undefined, true).map((tick) => tick.label)).toEqual([
      '14h',
      '14h15',
      '14h30',
      '14h45',
      '15h',
    ]);
  });

  it('em horas do dia sem zoom, mantém as marcas de hora cheia', () => {
    expect(timeTicks([14, 15], 'dayHours', 200).map((tick) => tick.label)).toEqual(['14h', '15h']);
  });

  it('volta as marcas de dia quando nem a de 12 horas cabe', () => {
    expect(labels(day(12), day(14), 100)).toEqual(['12/10', '13/10', '14/10']);
  });

  it('segue o relogio local no dia de mudanca de horario', () => {
    vi.stubEnv('TZ', 'America/New_York');
    const local = (month: number, date: number) => new Date(2026, month, date).getTime();

    expect(labels(local(2, 8), local(2, 9), 960)).toEqual([
      '08/03',
      '1h',
      '3h',
      ...Array.from({ length: 20 }, (_, index) => `${index + 4}h`),
      '09/03',
    ]);
    expect(labels(local(10, 1), local(10, 2), 1000).slice(0, 4)).toEqual(['01/11', '1h', '2h', '3h']);
  });

  it('não repete a marca no dia que começa à 1h', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo');
    const local = (date: number) => new Date(2018, 10, date).getTime();

    expect(labels(local(4), local(5), 1200).slice(0, 3)).toEqual(['04/11', '2h', '3h']);
  });
});
