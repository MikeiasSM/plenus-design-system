import { CalendarDate } from '@internationalized/date';
import {
  completeDateInput,
  completeDateTimeInput,
  completeMonthInput,
  completeTimeInput,
  completeYearInput,
  keepDateChars,
  keepInputChars,
  keepMonthChars,
  keepYearChars,
} from './completeInput';

const hoje = new CalendarDate(2026, 11, 12);
const data = (texto: string) => completeDateInput(texto, hoje)?.toString();
const hora = (texto: string, fechada = false) => {
  const lida = completeTimeInput(texto, fechada);
  return lida && lida.hour + ':' + lida.minute;
};

describe('completeDateInput', () => {
  it.each([
    ['1', '2026-11-01'],
    ['15', '2026-11-15'],
    ['215', '2026-05-21'],
    ['112', '2026-02-11'],
    ['2105', '2026-05-21'],
    ['260326', '2026-03-26'],
    ['260350', '2050-03-26'],
    ['21052026', '2026-05-21'],
    ['21/05/2026', '2026-05-21'],
    ['1/1/2026', '2026-01-01'],
    ['21/5', '2026-05-21'],
  ])('completa %s em %s', (digitado, esperado) => {
    expect(data(digitado)).toBe(esperado);
  });

  it.each(['', '12345', '1234567', '32', '3102', '0000', '0', '00', '13/13', '01/03/2', '01/03/202'])(
    'recusa %s',
    (digitado) => {
      expect(data(digitado)).toBeUndefined();
    },
  );

  it('le os grupos fechados pelo separador', () => {
    expect(data('01/3')).toBe('2026-03-01');
    expect(data('01/12')).toBe('2026-12-01');
    expect(data('01/03/26')).toBe('2026-03-01');
    expect(data('1/03/2026')).toBe('2026-03-01');
    expect(data('1/3')).toBe('2026-03-01');
  });
});

describe('completeTimeInput', () => {
  it.each([
    ['8', '8:0'],
    ['14', '14:0'],
    ['830', '8:30'],
    ['83:0', '8:30'],
    ['12:3', '1:23'],
    ['1430', '14:30'],
    ['14:30', '14:30'],
    ['8:30', '8:30'],
    ['8:3', '8:30'],
  ])('completa %s em %s', (digitado, esperado) => {
    expect(hora(digitado)).toBe(esperado);
  });

  it.each([
    ['08:', '8:0'],
    ['08:3', '8:30'],
    ['12:3', '12:30'],
    ['08:30', '8:30'],
  ])('com os dois pontos digitados, completa %s em %s', (digitado, esperado) => {
    expect(hora(digitado, true)).toBe(esperado);
  });

  it.each(['', '25', '1275', '12345', '99'])('recusa %s', (digitado) => {
    expect(hora(digitado)).toBeUndefined();
  });
});

describe('completeDateTimeInput', () => {
  const lido = (texto: string, fechada = false) => {
    const r = completeDateTimeInput(texto, hoje, fechada);
    return r.value?.toString() ?? r.invalid;
  };

  it('completa data e hora separadas pelo espaco', () => {
    expect(lido('21/05/2026 8')).toBe('2026-05-21T08:00:00');
    expect(lido('21/05/2026 1430')).toBe('2026-05-21T14:30:00');
    expect(lido('21/05/2026 14:30')).toBe('2026-05-21T14:30:00');
    expect(lido('01/03/26 08:30')).toBe('2026-03-01T08:30:00');
  });

  it('com os dois pontos digitados, o digito unico e a dezena do minuto', () => {
    expect(lido('01/03/2026 08:3', true)).toBe('2026-03-01T08:30:00');
    expect(lido('01/03/2026 83:0')).toBe('2026-03-01T08:30:00');
  });

  it('completa a data sem hora em meia-noite', () => {
    expect(lido('215')).toBe('2026-05-21T00:00:00');
    expect(lido('21/05/2026 ')).toBe('2026-05-21T00:00:00');
  });

  it('aponta a parte invalida', () => {
    expect(lido('32/05/2026 08:00')).toBe('date');
    expect(lido('21/05/2026 25')).toBe('time');
  });
});

describe('keepInputChars', () => {
  it('guarda so digitos e o separador', () => {
    expect(keepInputChars('1a2-3/4 5', '/')).toBe('123/45');
    expect(keepInputChars('1:2x', ':')).toBe('1:2');
    expect(keepInputChars('21/05/2026 1a4:30', '/ :')).toBe('21/05/2026 14:30');
  });
});

describe('keepDateChars', () => {
  it('poe a data colada em ISO na ordem do campo', () => {
    expect(keepDateChars('2026-03-09')).toBe('09/03/2026');
    expect(keepDateChars('09-03-2026')).toBe('09032026');
    expect(keepDateChars('1/12')).toBe('1/12');
  });
});

describe('completeMonthInput e completeYearInput', () => {
  it('completa o mes sem ano com o ano atual, e o ano de 2 digitos com 20xx', () => {
    expect(completeMonthInput('6', hoje)?.toString()).toBe('2026-06-01');
    expect(completeMonthInput('06/27', hoje)?.toString()).toBe('2027-06-01');
    expect(completeMonthInput('062025', hoje)?.toString()).toBe('2025-06-01');
  });

  it('recusa o mes inexistente e o ano de tamanho errado', () => {
    expect(completeMonthInput('13', hoje)).toBeUndefined();
    expect(completeMonthInput('00/2026', hoje)).toBeUndefined();
    expect(completeMonthInput('06/202', hoje)).toBeUndefined();
    expect(completeMonthInput('', hoje)).toBeUndefined();
  });

  it('completa o ano de 2 ou 4 digitos', () => {
    expect(completeYearInput('27', hoje)?.toString()).toBe('2027-01-01');
    expect(completeYearInput('2031', hoje)?.toString()).toBe('2031-01-01');
    expect(completeYearInput('203', hoje)).toBeUndefined();
    expect(completeYearInput('', hoje)).toBeUndefined();
  });

  it('guarda so digitos, a barra do mes e o periodo colado em ISO', () => {
    expect(keepMonthChars('06a/2026')).toBe('06/2026');
    expect(keepMonthChars('2026-06-01')).toBe('06/2026');
    expect(keepYearChars('20/26')).toBe('2026');
    expect(keepYearChars('2026-06-01')).toBe('2026');
  });
});
