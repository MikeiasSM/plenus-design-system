import { afterEach, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DatePickerRange, defaultDateRangeShortcuts, type DatePickerRangeProps } from '.';

function montar(props: Partial<DatePickerRangeProps> = {}) {
  render(<DatePickerRange label="Período" {...props} />);
  const gatilho = screen.getByRole('combobox', { name: 'Período' });
  gatilho.focus();
  return gatilho;
}

const dia = (nome: string) => screen.getByRole('button', { name: nome });

describe('DatePickerRange', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 15, 12) });
  });

  afterEach(() => vi.useRealTimers());

  it('mostra o texto de apoio e abre o painel pelo gatilho', () => {
    const gatilho = montar();

    expect(gatilho).toHaveTextContent('Selecione o período');
    expect(gatilho).toHaveAttribute('aria-haspopup', 'dialog');

    fireEvent.click(gatilho);

    expect(gatilho).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: 'Período de Período' })).toBeInTheDocument();
  });

  it('aponta o painel aberto por aria-controls', async () => {
    const user = userEvent.setup();
    const gatilho = montar();

    expect(gatilho).not.toHaveAttribute('aria-controls');

    await user.keyboard('{Enter}');

    expect(gatilho).toHaveAttribute('aria-controls', screen.getByRole('dialog').id);
  });

  it('escolhe o início e o fim, e só aplica ao confirmar', () => {
    const onValueChange = vi.fn();
    const gatilho = montar({ onValueChange });
    fireEvent.click(gatilho);

    fireEvent.click(dia('9 de março de 2026'));
    fireEvent.click(dia('13 de março de 2026'));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(dia('11 de março de 2026')).toHaveClass(/rangeDay/);

    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onValueChange).toHaveBeenCalledWith({ start: '2026-03-09', end: '2026-03-13' });
    expect(gatilho).toHaveTextContent('09/03/2026 – 13/03/2026');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('inverte as pontas quando o segundo dia vem antes do primeiro', () => {
    const onValueChange = vi.fn();
    fireEvent.click(montar({ onValueChange }));

    fireEvent.click(dia('13 de março de 2026'));
    fireEvent.click(dia('9 de março de 2026'));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onValueChange).toHaveBeenCalledWith({ start: '2026-03-09', end: '2026-03-13' });
  });

  it('não aplica com só o início escolhido', () => {
    fireEvent.click(montar());

    fireEvent.click(dia('9 de março de 2026'));

    expect(screen.getByRole('button', { name: 'Aplicar' })).toBeDisabled();
  });

  it('cancelar e Escape descartam o rascunho', () => {
    const onValueChange = vi.fn();
    const gatilho = montar({ onValueChange });

    fireEvent.click(gatilho);
    fireEvent.click(dia('9 de março de 2026'));
    fireEvent.click(dia('13 de março de 2026'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    fireEvent.click(gatilho);
    fireEvent.click(dia('9 de março de 2026'));
    fireEvent.click(dia('13 de março de 2026'));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(gatilho).toHaveTextContent('Selecione o período');
  });

  it('limpar e aplicar esvaziam o valor', () => {
    const onValueChange = vi.fn();
    const gatilho = montar({ defaultValue: { start: '2026-03-09', end: '2026-03-13' }, onValueChange });
    fireEvent.click(gatilho);

    fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(gatilho).toHaveTextContent('Selecione o período');
  });

  it('controlado, só muda quando o produto atualiza o valor', () => {
    const gatilho = montar({ value: { start: '2026-03-01', end: '2026-03-02' } });
    fireEvent.click(gatilho);
    fireEvent.click(dia('9 de março de 2026'));
    fireEvent.click(dia('13 de março de 2026'));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(gatilho).toHaveTextContent('01/03/2026 – 02/03/2026');
  });

  describe('atalhos', () => {
    it('sem a propriedade, não há atalho', () => {
      fireEvent.click(montar());

      expect(screen.queryByRole('button', { name: 'Hoje' })).not.toBeInTheDocument();
    });

    it('os do produto preenchem o rascunho com o dia da escolha e valem ao aplicar', () => {
      const onValueChange = vi.fn();
      fireEvent.click(
        montar({
          onValueChange,
          shortcuts: [{ label: 'Quinzena', range: () => ({ start: '2026-03-01', end: '2026-03-15' }) }],
        }),
      );

      fireEvent.click(screen.getByRole('button', { name: 'Quinzena' }));

      expect(screen.getByRole('button', { name: 'Quinzena' })).toHaveAttribute('aria-pressed', 'true');
      expect(onValueChange).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

      expect(onValueChange).toHaveBeenCalledWith({ start: '2026-03-01', end: '2026-03-15' });
    });

    it.each([
      ['Hoje', '2026-03-15', '2026-03-15'],
      ['Ontem', '2026-03-14', '2026-03-14'],
      ['Últimos 7 dias', '2026-03-09', '2026-03-15'],
      ['Últimos 30 dias', '2026-02-14', '2026-03-15'],
      ['Este mês', '2026-03-01', '2026-03-31'],
      ['Mês passado', '2026-02-01', '2026-02-28'],
    ])('a lista pronta resolve "%s"', (nome, start, end) => {
      const onValueChange = vi.fn();
      fireEvent.click(montar({ onValueChange, shortcuts: defaultDateRangeShortcuts }));

      fireEvent.click(screen.getByRole('button', { name: nome }));
      fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

      expect(onValueChange).toHaveBeenCalledWith({ start, end });
    });

    it('o atalho fora de min e max fica desabilitado', () => {
      fireEvent.click(montar({ max: '2026-03-10', shortcuts: defaultDateRangeShortcuts }));

      expect(screen.getByRole('button', { name: 'Mês passado' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Este mês' })).toBeDisabled();
    });
  });

  it('leva o início e o fim ao formulário', () => {
    render(
      <form data-testid="formulario">
        <DatePickerRange defaultValue={{ start: '2026-03-09', end: '2026-03-13' }} endName="fim" startName="inicio" />
      </form>,
    );

    const dados = new FormData(screen.getByTestId('formulario') as HTMLFormElement);

    expect(dados.get('inicio')).toBe('2026-03-09');
    expect(dados.get('fim')).toBe('2026-03-13');
  });

  describe('atalhos de teclado', () => {
    it('H marca hoje como inicio e fim', () => {
      const onValueChange = vi.fn();
      const gatilho = montar({ onValueChange });

      expect(fireEvent.keyDown(gatilho, { key: 'h' })).toBe(false);

      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-03-15', end: '2026-03-15' });
      expect(gatilho).toHaveTextContent('15/03/2026 – 15/03/2026');
    });

    it('as setas deslocam o intervalo inteiro, um dia ou sete', () => {
      const onValueChange = vi.fn();
      const gatilho = montar({ defaultValue: { start: '2026-03-30', end: '2026-04-02' }, onValueChange });

      fireEvent.keyDown(gatilho, { key: 'ArrowRight' });
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-03-31', end: '2026-04-03' });

      fireEvent.keyDown(gatilho, { key: 'ArrowDown' });
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-04-07', end: '2026-04-10' });

      fireEvent.keyDown(gatilho, { key: 'ArrowLeft' });
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-04-06', end: '2026-04-09' });

      fireEvent.keyDown(gatilho, { key: 'ArrowUp' });
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-03-30', end: '2026-04-02' });
      expect(onValueChange).toHaveBeenCalledTimes(4);
      expect(gatilho).toHaveAttribute('aria-expanded', 'false');
    });

    it('sem intervalo, as setas partem de hoje', () => {
      const onValueChange = vi.fn();
      const gatilho = montar({ onValueChange });

      fireEvent.keyDown(gatilho, { key: 'ArrowRight' });

      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-03-16', end: '2026-03-16' });
    });

    it('a seta que levaria o intervalo para fora dos limites nao faz nada', () => {
      const onValueChange = vi.fn();
      const gatilho = montar({
        defaultValue: { start: '2026-03-10', end: '2026-03-12' },
        max: '2026-03-12',
        min: '2026-03-10',
        onValueChange,
      });

      fireEvent.keyDown(gatilho, { key: 'ArrowRight' });
      fireEvent.keyDown(gatilho, { key: 'ArrowLeft' });
      fireEvent.keyDown(gatilho, { key: 'ArrowDown' });

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('a seta que levaria uma ponta para um dia indisponivel nao faz nada', () => {
      const onValueChange = vi.fn();
      const gatilho = montar({
        defaultValue: { start: '2026-03-10', end: '2026-03-12' },
        isDateUnavailable: (data) => data === '2026-03-13',
        onValueChange,
      });

      fireEvent.keyDown(gatilho, { key: 'ArrowRight' });
      expect(onValueChange).not.toHaveBeenCalled();

      fireEvent.keyDown(gatilho, { key: 'ArrowLeft' });
      expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-03-09', end: '2026-03-11' });
    });

    it('anuncia o intervalo novo quando H ou as setas o deslocam', () => {
      const gatilho = montar({ defaultValue: { start: '2026-03-10', end: '2026-03-16' } });
      const anuncio = screen.getByRole('status');

      expect(anuncio).toHaveTextContent(/^$/);

      fireEvent.keyDown(gatilho, { key: 'ArrowRight' });
      expect(anuncio).toHaveTextContent('11/03/2026 – 17/03/2026');

      fireEvent.keyDown(gatilho, { key: 'h' });
      expect(anuncio).toHaveTextContent('15/03/2026 – 15/03/2026');
    });

    it('Alt+seta para baixo abre o painel, e a seta sozinha nao', () => {
      const gatilho = montar({ defaultValue: { start: '2026-03-10', end: '2026-03-12' } });

      fireEvent.keyDown(gatilho, { key: 'ArrowDown' });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      fireEvent.keyDown(gatilho, { key: 'ArrowDown', altKey: true });
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('com o painel aberto, os atalhos nao agem', () => {
      const onValueChange = vi.fn();
      const gatilho = montar({ onValueChange });

      fireEvent.click(gatilho);
      fireEvent.keyDown(gatilho, { key: 'h' });

      expect(onValueChange).not.toHaveBeenCalled();
    });
  });
});

describe('DatePickerRange com granularidade', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 15, 12) });
  });

  afterEach(() => vi.useRealTimers());

  it('em meses, as duas pontas sao o primeiro dia de cada mes', () => {
    const onValueChange = vi.fn();
    const gatilho = montar({ granularity: 'month', onValueChange });
    fireEvent.click(gatilho);

    expect(screen.getByRole('grid')).toHaveAccessibleName('Meses de 2026');

    fireEvent.click(dia('agosto de 2026'));
    fireEvent.click(dia('fevereiro de 2026'));

    expect(dia('maio de 2026')).toHaveClass(/rangeDay/);
    expect(dia('fevereiro de 2026')).toHaveAttribute('aria-pressed', 'true');
    expect(dia('agosto de 2026')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onValueChange).toHaveBeenCalledWith({ start: '2026-02-01', end: '2026-08-01' });
    expect(gatilho).toHaveTextContent('02/2026 – 08/2026');
  });

  it('em meses, o intervalo atravessa o ano pelas setas do cabecalho', () => {
    const onValueChange = vi.fn();
    fireEvent.click(montar({ granularity: 'month', onValueChange }));

    fireEvent.click(dia('novembro de 2026'));
    fireEvent.click(screen.getByRole('button', { name: 'Próximo ano' }));
    fireEvent.click(dia('fevereiro de 2027'));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onValueChange).toHaveBeenCalledWith({ start: '2026-11-01', end: '2027-02-01' });
  });

  it('em anos, escolhe pelo teclado e mostra os anos no gatilho', () => {
    const onValueChange = vi.fn();
    const gatilho = montar({ granularity: 'year', onValueChange });
    fireEvent.click(gatilho);

    expect(screen.getByRole('grid')).toHaveAccessibleName('Anos de 2020 a 2031');
    expect(dia('2026')).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowLeft' });
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' });
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onValueChange).toHaveBeenCalledWith({ start: '2025-01-01', end: '2028-01-01' });
    expect(gatilho).toHaveTextContent('2025 – 2028');
  });

  it('em meses, as setas do gatilho deslocam um mes ou tres, e H marca o mes atual', () => {
    const onValueChange = vi.fn();
    const gatilho = montar({
      defaultValue: { start: '2026-11-01', end: '2026-12-01' },
      granularity: 'month',
      onValueChange,
    });

    fireEvent.keyDown(gatilho, { key: 'ArrowRight' });
    expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-12-01', end: '2027-01-01' });

    fireEvent.keyDown(gatilho, { key: 'ArrowUp' });
    expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-09-01', end: '2026-10-01' });

    fireEvent.keyDown(gatilho, { key: 'h' });
    expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-03-01', end: '2026-03-01' });
  });

  it('em meses, min e max recusam os meses que nao tocam a faixa', () => {
    fireEvent.click(montar({ granularity: 'month', max: '2026-10-20', min: '2026-03-15' }));

    expect(dia('fevereiro de 2026')).toHaveAttribute('aria-disabled', 'true');
    expect(dia('março de 2026')).not.toHaveAttribute('aria-disabled');
    expect(dia('outubro de 2026')).not.toHaveAttribute('aria-disabled');
    expect(dia('novembro de 2026')).toHaveAttribute('aria-disabled', 'true');
  });
});
