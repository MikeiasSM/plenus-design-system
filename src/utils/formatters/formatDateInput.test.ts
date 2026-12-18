import {
  closeDateInput,
  closeMonthInput,
  closeYearInput,
  formatDateInput,
  formatMonthInput,
  formatYearInput,
  parseDateInput,
  parseMonthInput,
  parseYearInput,
} from './formatDateInput';
import {
  closeDateTimeInput,
  closeTimeInput,
  formatDateTimeInput,
  formatTimeInput,
  parseDateTimeInput,
  parseTimeInput,
} from './formatTimeInput';

describe('formatDateInput', () => {
  it('aplica a mascara conforme a digitacao avanca', () => {
    expect(formatDateInput('0')).toBe('0');
    expect(formatDateInput('09')).toBe('09');
    expect(formatDateInput('0903')).toBe('09/03');
    expect(formatDateInput('09032026')).toBe('09/03/2026');
  });

  it('descarta o que passa do ano e o que nao e digito', () => {
    expect(formatDateInput('09/03/2026999')).toBe('09/03/2026');
    expect(formatDateInput('09-03-2026')).toBe('09/03/2026');
  });
});

describe('parseDateInput', () => {
  it('aceita barra, traco, ponto e espaco', () => {
    expect(parseDateInput('09/03/2026')?.toString()).toBe('2026-03-09');
    expect(parseDateInput('09-03-2026')?.toString()).toBe('2026-03-09');
    expect(parseDateInput('09.03.2026')?.toString()).toBe('2026-03-09');
    expect(parseDateInput('09 03 2026')?.toString()).toBe('2026-03-09');
  });

  it('recusa data inexistente', () => {
    expect(parseDateInput('31/02/2026')).toBeUndefined();
    expect(parseDateInput('32/01/2026')).toBeUndefined();
    expect(parseDateInput('09/13/2026')).toBeUndefined();
  });

  it('recusa entrada incompleta', () => {
    expect(parseDateInput('09/03')).toBeUndefined();
    expect(parseDateInput('')).toBeUndefined();
    expect(parseDateInput('nao e data')).toBeUndefined();
  });

  it('fecha a parte no separador digitado, sem empurrar digito para a vizinha', () => {
    expect(formatDateInput('1/')).toBe('1/');
    expect(formatDateInput('1/3/2026')).toBe('1/3/2026');
    expect(parseDateInput('1/3/2026')?.toString()).toBe('2026-03-01');
    expect(formatDateInput('9/12/2026')).toBe('9/12/2026');
  });

  it('deixa o dia ser reescrito no meio da data', () => {
    expect(formatDateInput('1/03/2026')).toBe('1/03/2026');
    expect(formatDateInput('15/03/2026')).toBe('15/03/2026');
    expect(formatDateInput('095/03/2026')).toBe('09/03/2026');
  });

  it('reordena a data colada em ISO', () => {
    expect(formatDateInput('2026-03-09')).toBe('09/03/2026');
    expect(formatDateInput('2026-3-9')).toBe('09/03/2026');
  });

  it('nao confunde a digitacao comum com data colada', () => {
    expect(formatDateInput('09032026')).toBe('09/03/2026');
    expect(formatDateInput('090')).toBe('09/0');
  });
});

describe('formatTimeInput e formatDateTimeInput', () => {
  it('fecha a hora no dois-pontos digitado', () => {
    expect(formatTimeInput('9:')).toBe('9:');
    expect(formatTimeInput('9:30')).toBe('9:30');
    expect(parseTimeInput('9:30')?.toString()).toBe('09:30:00');
    expect(formatTimeInput('0930')).toBe('09:30');
  });

  it('entende data e hora coladas sem zero a esquerda', () => {
    expect(formatDateTimeInput('1/3/2026 18:40')).toBe('1/3/2026 18:40');
    expect(parseDateTimeInput('1/3/2026 18:40')?.toString()).toBe('2026-03-01T18:40:00');
    expect(formatDateTimeInput('090320261840')).toBe('09/03/2026 18:40');
  });
});

describe('separador digitado', () => {
  it('fecha o grupo em andamento com o zero a esquerda', () => {
    expect(closeDateInput('1', '/')).toBe('01/');
    expect(closeDateInput('21', '/')).toBe('21/');
    expect(closeDateInput('01/3', '/')).toBe('01/03/');
    expect(closeTimeInput('8', ':')).toBe('08:');
    expect(closeDateTimeInput('01/03/2026 8', ':')).toBe('01/03/2026 08:');
  });

  it('o espaco fecha a data so com o ano de 2 ou 4 digitos', () => {
    expect(closeDateTimeInput('01/03/2026', ' ')).toBe('01/03/2026 ');
    expect(closeDateTimeInput('01/03/26', ' ')).toBe('01/03/26 ');
    expect(closeDateTimeInput('01/03/2', ' ')).toBeUndefined();
    expect(closeDateTimeInput('01/03/202', ' ')).toBeUndefined();
    expect(closeDateTimeInput('01/03', ' ')).toBeUndefined();
  });

  it('ignora o separador no comeco, repetido, fora do lugar ou depois do ultimo grupo', () => {
    expect(closeDateInput('', '/')).toBeUndefined();
    expect(closeDateInput('01/', '/')).toBeUndefined();
    expect(closeDateInput('1', ':')).toBeUndefined();
    expect(closeDateInput('01/03/2026', '/')).toBeUndefined();
    expect(closeTimeInput('08:30', ':')).toBeUndefined();
    expect(closeDateTimeInput('01', ' ')).toBeUndefined();
  });
});

describe('mascara de mes e de ano', () => {
  it('aplica mm/aaaa e reordena o mes em ISO', () => {
    expect(formatMonthInput('06')).toBe('06');
    expect(formatMonthInput('062026')).toBe('06/2026');
    expect(formatMonthInput('06/20269')).toBe('06/2026');
    expect(formatMonthInput('2026-06')).toBe('06/2026');
    expect(formatMonthInput('2026-06-01')).toBe('06/2026');
  });

  it('aplica aaaa e tira o ano da data em ISO', () => {
    expect(formatYearInput('20269')).toBe('2026');
    expect(formatYearInput('2026-06-01')).toBe('2026');
  });

  it('a barra fecha o mes com o zero a esquerda, e o ano nao tem separador', () => {
    expect(closeMonthInput('6', '/')).toBe('06/');
    expect(closeYearInput('20', '/')).toBeUndefined();
  });

  it('le o mes e o ano inteiros como o primeiro dia do periodo', () => {
    expect(parseMonthInput('06/2026')?.toString()).toBe('2026-06-01');
    expect(parseMonthInput('13/2026')).toBeUndefined();
    expect(parseMonthInput('06/26')).toBeUndefined();
    expect(parseYearInput('2026')?.toString()).toBe('2026-01-01');
    expect(parseYearInput('26')).toBeUndefined();
  });
});
