import { getLocalTimeZone, today } from '@internationalized/date';
import { fireEvent, render, screen } from '@testing-library/react';
import { DatePicker } from './DatePicker';

function montar(props: Partial<React.ComponentProps<typeof DatePicker>> = {}) {
  render(<DatePicker label="Vencimento" {...props} />);
  return screen.getByLabelText('Vencimento');
}

describe('DatePicker', () => {
  it('comeca fechado e anuncia que abre um dialogo', () => {
    montar();

    const gatilho = screen.getByRole('button', { name: 'Abrir calendário' });
    expect(gatilho).toHaveAttribute('aria-haspopup', 'dialog');
    expect(gatilho).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('exibe o valor recebido na convencao brasileira', () => {
    const campo = montar({ value: '2026-03-09' });

    expect(campo).toHaveValue('09/03/2026');
  });

  it('aplica a mascara e reporta a data digitada', () => {
    const mudou = vi.fn();
    const campo = montar({ onValueChange: mudou });

    fireEvent.change(campo, { target: { value: '09032026' } });

    expect(campo).toHaveValue('09/03/2026');
    expect(mudou).toHaveBeenLastCalledWith('2026-03-09');
  });

  it('nao apaga o valor enquanto a data digitada esta incompleta', () => {
    const mudou = vi.fn();
    const campo = montar({ value: '2026-03-09', onValueChange: mudou });

    fireEvent.change(campo, { target: { value: '3102' } });

    expect(campo).toHaveValue('31/02');
    expect(mudou).not.toHaveBeenCalled();
  });

  it('passa a nulo quando o campo e esvaziado por inteiro', () => {
    const mudou = vi.fn();
    const campo = montar({ defaultValue: '2026-03-09', onValueChange: mudou });

    fireEvent.change(campo, { target: { value: '' } });

    expect(mudou).toHaveBeenLastCalledWith(null);
  });

  it('nao grava por digitacao a data fora dos limites e a recusa ao sair', () => {
    const mudou = vi.fn();
    const campo = montar({ max: '2026-03-31', onValueChange: mudou });

    fireEvent.change(campo, { target: { value: '09032026' } });
    expect(mudou).toHaveBeenLastCalledWith('2026-03-09');

    mudou.mockClear();
    fireEvent.change(campo, { target: { value: '09092030' } });
    expect(mudou).not.toHaveBeenCalled();

    fireEvent.blur(campo);
    expect(campo).toHaveValue('09/09/2030');
    expect(screen.getByRole('alert')).toHaveTextContent('Data fora do intervalo permitido.');
    expect(mudou).not.toHaveBeenCalled();
  });

  it('abre o calendario pela seta para baixo e escolhe um dia', () => {
    const mudou = vi.fn();
    const campo = montar({ value: '2026-03-09', onValueChange: mudou });

    fireEvent.keyDown(campo, { key: 'ArrowDown' });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '12 de março de 2026' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(mudou).toHaveBeenLastCalledWith('2026-03-12');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('navega entre os meses pelo cabecalho', () => {
    montar({ value: '2026-03-09' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));
    expect(screen.getByRole('grid')).toHaveAccessibleName(/março de 2026/i);

    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByRole('grid')).toHaveAccessibleName(/abril de 2026/i);
  });

  it('desabilita os dias fora da faixa permitida', () => {
    montar({ value: '2026-03-09', min: '2026-03-05' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    expect(screen.getByRole('button', { name: '4 de março de 2026' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: '5 de março de 2026' })).not.toHaveAttribute('aria-disabled');
  });

  it('marca o dia escolhido e fecha com Escape devolvendo o foco', () => {
    montar({ value: '2026-03-09' });

    const gatilho = screen.getByRole('button', { name: 'Abrir calendário' });
    fireEvent.click(gatilho);

    expect(screen.getByRole('button', { name: '9 de março de 2026' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(gatilho).toHaveFocus();
  });

  it('anda pelo teclado dentro da grade e confirma com Enter', () => {
    const mudou = vi.fn();
    montar({ value: '2026-03-09', onValueChange: mudou });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    const grade = screen.getByRole('grid');
    fireEvent.keyDown(grade, { key: 'ArrowRight' });
    fireEvent.keyDown(grade, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(mudou).toHaveBeenLastCalledWith('2026-03-10');
  });

  it('nao aplica nada antes de confirmar', () => {
    const mudou = vi.fn();
    montar({ value: '2026-03-09', onValueChange: mudou });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));
    fireEvent.click(screen.getByRole('button', { name: '12 de março de 2026' }));

    expect(mudou).not.toHaveBeenCalled();
  });

  it('descarta a escolha ao cancelar', () => {
    const mudou = vi.fn();
    montar({ value: '2026-03-09', onValueChange: mudou });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));
    fireEvent.click(screen.getByRole('button', { name: '12 de março de 2026' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(mudou).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Vencimento')).toHaveValue('09/03/2026');
  });

  it('leva o calendario para hoje sem aplicar', () => {
    const mudou = vi.fn();
    const hoje = today(getLocalTimeZone());
    montar({ value: '2026-03-09', onValueChange: mudou });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
    expect(mudou).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(mudou).toHaveBeenLastCalledWith(hoje.toString());
  });

  describe('abertura controlável', () => {
    const gatilho = () => screen.getByRole('button', { name: 'Abrir calendário' });

    it('abre de início com defaultOpen', () => {
      render(<DatePicker label="Vencimento" defaultOpen />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(gatilho()).toHaveAttribute('aria-expanded', 'true');
    });

    it('avisa a abertura e o fechamento em cada via, sem controle', () => {
      const onOpenChange = vi.fn();
      render(<DatePicker label="Vencimento" onOpenChange={onOpenChange} />);
      const campo = screen.getByLabelText('Vencimento');

      fireEvent.click(gatilho());
      fireEvent.click(gatilho());
      fireEvent.keyDown(campo, { key: 'ArrowDown' });
      fireEvent.keyDown(campo, { key: 'Escape' });
      fireEvent.click(gatilho());
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      fireEvent.click(gatilho());
      fireEvent.pointerDown(document.body);
      fireEvent.mouseDown(document.body);
      fireEvent.pointerUp(document.body);
      fireEvent.mouseUp(document.body);
      fireEvent.click(gatilho());
      fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

      expect(onOpenChange.mock.calls).toEqual([
        [true],
        [false],
        [true],
        [false],
        [true],
        [false],
        [true],
        [false],
        [true],
        [false],
      ]);
    });

    it('abre e fecha por open e devolve o foco ao botão', () => {
      const { rerender } = render(<DatePicker label="Vencimento" open={false} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      rerender(<DatePicker label="Vencimento" open />);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      rerender(<DatePicker label="Vencimento" open={false} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(gatilho()).toHaveFocus();
    });

    it('controlado, só muda quando o produto atualiza open', () => {
      const onOpenChange = vi.fn();
      const { rerender } = render(<DatePicker label="Vencimento" onOpenChange={onOpenChange} open={false} />);

      fireEvent.click(gatilho());
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      rerender(<DatePicker label="Vencimento" onOpenChange={onOpenChange} open />);
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  describe('atalhos e completar', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 12, 14, 37));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('aceita so numeros e a barra, que fecha o grupo', () => {
      const campo = montar();

      expect(fireEvent.keyDown(campo, { key: 'a' })).toBe(false);
      expect(fireEvent.keyDown(campo, { key: ':' })).toBe(false);
      expect(fireEvent.keyDown(campo, { key: '5' })).toBe(true);
      expect(fireEvent.keyDown(campo, { key: '/' })).toBe(false);
      expect(fireEvent.keyDown(campo, { key: 'Tab' })).toBe(true);
      expect(fireEvent.keyDown(campo, { key: 'a', ctrlKey: true })).toBe(true);

      fireEvent.change(campo, { target: { value: '1a2-' } });
      expect(campo).toHaveValue('12');

      fireEvent.change(campo, { target: { value: '1/2' } });
      expect(campo).toHaveValue('1/2');
    });

    it('a barra digitada fecha o dia com o zero a esquerda', () => {
      const campo = montar();

      for (const tecla of ['1', '/', '1', '2']) {
        if (fireEvent.keyDown(campo, { key: tecla })) {
          fireEvent.change(campo, { target: { value: (campo as HTMLInputElement).value + tecla } });
        }
      }

      expect(campo).toHaveValue('01/12');
      fireEvent.blur(campo);
      expect(campo).toHaveValue('01/12/2026');
    });

    it('somente leitura, os atalhos nao mudam o valor', () => {
      const mudou = vi.fn();
      const campo = montar({ defaultValue: '2026-03-09', onValueChange: mudou, readOnly: true });

      fireEvent.keyDown(campo, { key: 'h' });
      fireEvent.keyDown(campo, { key: '+' });
      fireEvent.keyDown(campo, { key: '-' });

      expect(campo).toHaveValue('09/03/2026');
      expect(mudou).not.toHaveBeenCalled();
    });

    it('anuncia a data nova so quando um atalho a troca', () => {
      const campo = montar({ defaultValue: '2026-11-21' });
      const anuncio = screen.getByRole('status');

      expect(anuncio).toHaveTextContent(/^$/);

      fireEvent.keyDown(campo, { key: '+' });
      expect(anuncio).toHaveTextContent('22 de novembro de 2026');

      fireEvent.change(campo, { target: { value: '1' } });
      expect(anuncio).toHaveTextContent(/^$/);

      fireEvent.keyDown(campo, { key: 'h' });
      expect(anuncio).toHaveTextContent('12 de novembro de 2026');

      fireEvent.blur(campo);
      fireEvent.keyDown(campo, { key: '-' });
      expect(anuncio).toHaveTextContent('11 de novembro de 2026');
    });

    it('H da a data de hoje, sem escrever a letra, e substitui o que houver', () => {
      const mudou = vi.fn();
      const campo = montar({ defaultValue: '2026-03-09', onValueChange: mudou });

      expect(fireEvent.keyDown(campo, { key: 'h' })).toBe(false);
      expect(mudou).toHaveBeenLastCalledWith('2026-11-12');

      fireEvent.change(campo, { target: { value: '15' } });
      fireEvent.keyDown(campo, { key: 'H' });
      expect(campo).toHaveValue('12/11/2026');
    });

    it('+ e - mudam um dia, tambem os do teclado numerico', () => {
      const mudou = vi.fn();
      const campo = montar({ defaultValue: '2026-03-31', onValueChange: mudou });

      expect(fireEvent.keyDown(campo, { key: '+', code: 'NumpadAdd' })).toBe(false);
      expect(mudou).toHaveBeenLastCalledWith('2026-04-01');

      fireEvent.keyDown(campo, { key: '-', code: 'NumpadSubtract' });
      fireEvent.keyDown(campo, { key: '-' });
      expect(mudou).toHaveBeenLastCalledWith('2026-03-30');
      expect(campo).toHaveValue('30/03/2026');
    });

    it('com o campo vazio, + e - partem de hoje', () => {
      const campo = montar();

      fireEvent.keyDown(campo, { key: '+' });
      expect(campo).toHaveValue('13/11/2026');
    });

    it('com texto invalido, + parte do ultimo valor valido', () => {
      const campo = montar({ defaultValue: '2026-03-09' });

      fireEvent.change(campo, { target: { value: '31/02' } });
      fireEvent.keyDown(campo, { key: '+' });

      expect(campo).toHaveValue('10/03/2026');
    });

    it('+ nao leva a data para fora dos limites', () => {
      const mudou = vi.fn();
      const campo = montar({ defaultValue: '2026-03-31', max: '2026-03-31', onValueChange: mudou });

      fireEvent.keyDown(campo, { key: '+' });

      expect(mudou).not.toHaveBeenCalled();
      expect(campo).toHaveValue('31/03/2026');
    });

    it.each([
      ['1', '01/11/2026'],
      ['15', '15/11/2026'],
      ['215', '21/05/2026'],
      ['112', '11/02/2026'],
      ['2105', '21/05/2026'],
      ['260326', '26/03/2026'],
      ['260350', '26/03/2050'],
      ['21052026', '21/05/2026'],
    ])('ao sair, completa %s em %s', (digitado, esperado) => {
      const mudou = vi.fn();
      const campo = montar({ onValueChange: mudou });

      fireEvent.change(campo, { target: { value: digitado } });
      expect(mudou).not.toHaveBeenCalledWith(null);
      fireEvent.blur(campo);

      expect(campo).toHaveValue(esperado);
      expect(mudou).toHaveBeenLastCalledWith(esperado.split('/').reverse().join('-'));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('Enter completa o que foi digitado', () => {
      const campo = montar();

      fireEvent.change(campo, { target: { value: '15' } });
      fireEvent.keyDown(campo, { key: 'Enter' });

      expect(campo).toHaveValue('15/11/2026');
    });

    it.each(['12345', '1234567', '32', '3102', '0000'])('ao sair, %s e invalido', (digitado) => {
      const mudou = vi.fn();
      const aviso = vi.fn();
      const campo = montar({ defaultValue: '2026-03-09', onInvalidText: aviso, onValueChange: mudou });

      fireEvent.change(campo, { target: { value: digitado } });
      const texto = (campo as HTMLInputElement).value;
      fireEvent.blur(campo);

      expect(screen.getByRole('alert')).toHaveTextContent('Data inválida.');
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(campo).toHaveValue(texto);
      expect(mudou).not.toHaveBeenCalled();
      expect(aviso).toHaveBeenCalledTimes(1);
      expect(aviso).toHaveBeenCalledWith(texto, 'invalid');
    });

    it('avisa o mesmo texto invalido uma vez so, mesmo com Enter e depois a saida', () => {
      const aviso = vi.fn();
      const campo = montar({ onInvalidText: aviso });

      fireEvent.change(campo, { target: { value: '32' } });
      fireEvent.keyDown(campo, { key: 'Enter' });
      fireEvent.blur(campo);
      expect(aviso).toHaveBeenCalledTimes(1);

      fireEvent.change(campo, { target: { value: '3' } });
      fireEvent.change(campo, { target: { value: '32' } });
      fireEvent.blur(campo);
      expect(aviso).toHaveBeenCalledTimes(2);
    });

    it('avisa como fora do intervalo a data alem dos limites e o dia indisponivel', () => {
      const aviso = vi.fn();
      const campo = montar({
        isDateUnavailable: (data) => data === '2026-03-10',
        max: '2026-03-31',
        onInvalidText: aviso,
      });

      fireEvent.change(campo, { target: { value: '01042026' } });
      fireEvent.blur(campo);
      expect(aviso).toHaveBeenLastCalledWith('01/04/2026', 'outOfRange');

      fireEvent.change(campo, { target: { value: '10032026' } });
      fireEvent.blur(campo);
      expect(aviso).toHaveBeenLastCalledWith('10/03/2026', 'outOfRange');
    });

    it('repassa ao campo o onInvalid nativo', () => {
      const nativo = vi.fn();
      const campo = montar({ onInvalid: nativo });

      fireEvent.invalid(campo);

      expect(nativo).toHaveBeenCalledTimes(1);
    });

    it('o erro do produto prevalece sobre a mensagem do campo', () => {
      const campo = montar({ error: 'Obrigatório' });

      fireEvent.change(campo, { target: { value: '32' } });
      fireEvent.blur(campo);

      expect(screen.getByRole('alert')).toHaveTextContent('Obrigatório');
    });

    it('o erro vazio do produto nao esconde a mensagem do campo', () => {
      const campo = montar({ error: '' });

      fireEvent.change(campo, { target: { value: '32' } });
      fireEvent.blur(campo);

      expect(screen.getByRole('alert')).toHaveTextContent('Data inválida.');
      expect(campo).toHaveAttribute('aria-invalid', 'true');
    });

    it('a mensagem some quando o valor fica valido', () => {
      const campo = montar();

      fireEvent.change(campo, { target: { value: '32' } });
      fireEvent.blur(campo);
      expect(screen.getByRole('alert')).toBeInTheDocument();

      fireEvent.change(campo, { target: { value: '15112026' } });
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(campo).not.toHaveAttribute('aria-invalid');
    });
  });
});

describe('DatePicker com granularidade', () => {
  it('em meses, mostra mm/aaaa e guarda o primeiro dia do mes', () => {
    const mudou = vi.fn();
    const campo = montar({ granularity: 'month', onValueChange: mudou });

    expect(campo).toHaveAttribute('placeholder', 'mm/aaaa');

    fireEvent.change(campo, { target: { value: '062026' } });

    expect(campo).toHaveValue('06/2026');
    expect(mudou).toHaveBeenLastCalledWith('2026-06-01');
  });

  it('outro dia do mes recebido vale como o primeiro', () => {
    const campo = montar({ granularity: 'month', name: 'competencia', value: '2026-06-15' });

    expect(campo).toHaveValue('06/2026');
    expect(document.querySelector('input[name="competencia"]')).toHaveValue('2026-06-01');
  });

  it('em meses, escolhe na grade de doze por clique', () => {
    const mudou = vi.fn();
    montar({ granularity: 'month', onValueChange: mudou, value: '2026-06-01' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    const grade = screen.getByRole('grid', { name: 'Meses de 2026' });
    expect(grade.querySelectorAll('button')).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'junho de 2026' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'setembro de 2026' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(mudou).toHaveBeenLastCalledWith('2026-09-01');
  });

  it('as setas do cabecalho trocam o ano', () => {
    montar({ granularity: 'month', value: '2026-06-01' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));
    fireEvent.click(screen.getByRole('button', { name: 'Próximo ano' }));
    expect(screen.getByRole('grid')).toHaveAccessibleName('Meses de 2027');

    fireEvent.click(screen.getByRole('button', { name: 'Ano anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ano anterior' }));
    expect(screen.getByRole('grid')).toHaveAccessibleName('Meses de 2025');
  });

  it('no teclado, anda um ou tres, vai ao fim da linha e vira o ano na borda', () => {
    const mudou = vi.fn();
    montar({ granularity: 'month', onValueChange: mudou, value: '2026-11-01' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    expect(screen.getByRole('button', { name: 'novembro de 2026' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'End' });
    expect(screen.getByRole('button', { name: 'dezembro de 2026' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' });
    expect(screen.getByRole('grid')).toHaveAccessibleName('Meses de 2027');
    expect(screen.getByRole('button', { name: 'março de 2027' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Home' });
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowLeft' });
    expect(screen.getByRole('button', { name: 'dezembro de 2026' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowUp' });
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(mudou).toHaveBeenLastCalledWith('2026-09-01');
  });

  it('marca o mes atual e o leva ao rascunho por Este mês', () => {
    const atual = today(getLocalTimeZone());
    const nome = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(
      atual.toDate(getLocalTimeZone()),
    );
    const mudou = vi.fn();
    montar({ granularity: 'month', onValueChange: mudou, value: atual.subtract({ years: 3 }).toString() });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));
    fireEvent.click(screen.getByRole('button', { name: 'Este mês' }));

    expect(screen.getByRole('button', { name: nome })).toHaveAttribute('aria-current', 'date');
    expect(screen.getByRole('button', { name: nome })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(mudou).toHaveBeenLastCalledWith(atual.set({ day: 1 }).toString());
  });

  it('min e max limitam os meses: o mes de min continua disponivel', () => {
    const mudou = vi.fn();
    const campo = montar({
      granularity: 'month',
      max: '2026-09-10',
      min: '2026-03-15',
      onValueChange: mudou,
      value: '2026-06-01',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    expect(screen.getByRole('button', { name: 'fevereiro de 2026' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'março de 2026' })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('button', { name: 'setembro de 2026' })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('button', { name: 'outubro de 2026' })).toHaveAttribute('aria-disabled', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'outubro de 2026' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(mudou).toHaveBeenLastCalledWith('2026-06-01');

    fireEvent.change(campo, { target: { value: '102026' } });
    fireEvent.blur(campo);
    expect(screen.getByRole('alert')).toHaveTextContent('Data fora do intervalo permitido.');
  });

  it('em meses, + e - andam um mes e Enter completa o ano', () => {
    const mudou = vi.fn();
    const campo = montar({ granularity: 'month', onValueChange: mudou, value: '2026-12-01' });

    fireEvent.keyDown(campo, { key: '+' });
    expect(mudou).toHaveBeenLastCalledWith('2027-01-01');

    fireEvent.change(campo, { target: { value: '3' } });
    fireEvent.keyDown(campo, { key: 'Enter' });
    expect(mudou).toHaveBeenLastCalledWith(today(getLocalTimeZone()).set({ month: 3, day: 1 }).toString());
  });

  it('em anos, mostra aaaa e guarda o 1o de janeiro', () => {
    const mudou = vi.fn();
    const campo = montar({ granularity: 'year', onValueChange: mudou });

    expect(campo).toHaveAttribute('placeholder', 'aaaa');

    fireEvent.change(campo, { target: { value: '20269' } });

    expect(campo).toHaveValue('2026');
    expect(mudou).toHaveBeenLastCalledWith('2026-01-01');
  });

  it('em anos, a grade mostra doze por pagina e as setas trocam a pagina', () => {
    const mudou = vi.fn();
    montar({ granularity: 'year', onValueChange: mudou, value: '2026-01-01' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    expect(screen.getByRole('grid')).toHaveAccessibleName('Anos de 2020 a 2031');
    expect(screen.getByRole('button', { name: '2026' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Próximos anos' }));
    expect(screen.getByRole('grid')).toHaveAccessibleName('Anos de 2032 a 2043');

    fireEvent.click(screen.getByRole('button', { name: '2035' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(mudou).toHaveBeenLastCalledWith('2035-01-01');
  });

  it('em anos, o teclado que passa da borda vira a pagina', () => {
    const mudou = vi.fn();
    montar({ granularity: 'year', onValueChange: mudou, value: '2029-01-01' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' });
    expect(screen.getByRole('grid')).toHaveAccessibleName('Anos de 2032 a 2043');
    expect(screen.getByRole('button', { name: '2032' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowLeft' });
    expect(screen.getByRole('grid')).toHaveAccessibleName('Anos de 2020 a 2031');
    expect(screen.getByRole('button', { name: '2031' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('grid'), { key: ' ' });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(mudou).toHaveBeenLastCalledWith('2031-01-01');
  });

  it('em anos, min e max limitam os anos', () => {
    montar({ granularity: 'year', max: '2027-06-30', min: '2024-03-01', value: '2026-01-01' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    expect(screen.getByRole('button', { name: '2023' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: '2024' })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('button', { name: '2027' })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('button', { name: '2028' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('o dia recusado pelo predicado se anuncia como indisponivel', () => {
    montar({ isDateUnavailable: (data) => data === '2026-03-10', min: '2026-03-05', value: '2026-03-09' });

    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendário' }));

    expect(screen.getByRole('button', { name: '10 de março de 2026, indisponível' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: '4 de março de 2026' })).toHaveAttribute('aria-disabled', 'true');
  });
});
