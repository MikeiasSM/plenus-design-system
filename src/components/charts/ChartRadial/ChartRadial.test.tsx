import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChartRadial, type ChartRadialTrack } from './ChartRadial';
import { comPointerEvent } from '../../../test/pointerEvent';

comPointerEvent();

const metas: ChartRadialTrack[] = [
  { label: 'Vendas', max: 100, value: 72 },
  { label: 'Serviços', max: 100, value: 45 },
];

function fixarTamanho(largura = 320, altura = 280) {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: largura });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: altura });
}

function pistas() {
  return [...document.querySelectorAll('path')].filter((no) => no.getAttribute('class')?.includes('track'));
}

function arcos() {
  return [...document.querySelectorAll('path')].filter((no) => no.getAttribute('class')?.includes('fill'));
}

describe('ChartRadial', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  it('nomeia o grafico pelo titulo, para quem usa leitor de tela', () => {
    render(<ChartRadial title="Metas do trimestre" tracks={metas} />);

    expect(screen.getByRole('img', { name: 'Metas do trimestre' })).toBeInTheDocument();
  });

  it('desenha uma pista de fundo e um arco de preenchimento por anel', () => {
    render(<ChartRadial title="Metas" tracks={metas} />);

    expect(pistas()).toHaveLength(2);
    expect(arcos()).toHaveLength(2);
  });

  it('mede o arco contra a meta do anel, e nao contra o maior valor', () => {
    const { rerender } = render(<ChartRadial title="Metas" tracks={[{ label: 'Vendas', max: 100, value: 50 }]} />);
    const metade = arcos()[0].getAttribute('d');

    rerender(<ChartRadial title="Metas" tracks={[{ label: 'Vendas', max: 200, value: 50 }]} />);

    expect(arcos()[0].getAttribute('d')).not.toBe(metade);
  });

  it('exibe o valor do primeiro anel no centro, com o rotulo abaixo', () => {
    render(<ChartRadial formatValue={(valor) => `${valor}%`} title="Metas" tracks={metas} />);
    const centro = [...document.querySelectorAll('text')].map((no) => no.textContent);

    expect(centro).toEqual(['72%', 'Vendas']);
  });

  it('mostra a legenda a partir de dois aneis', () => {
    const { rerender } = render(<ChartRadial title="Metas" tracks={metas} />);
    expect(screen.getByRole('button', { name: /Serviços/ })).toBeInTheDocument();

    rerender(<ChartRadial title="Metas" tracks={[metas[0]]} />);
    expect(screen.queryByRole('button', { name: /Vendas/ })).not.toBeInTheDocument();
  });

  it('desliga o anel pela legenda, esvaziando o arco e mantendo a pista', () => {
    render(<ChartRadial title="Metas" tracks={metas} />);

    fireEvent.click(screen.getByRole('button', { name: /Serviços/ }));

    expect(pistas()).toHaveLength(2);
    expect(arcos()).toHaveLength(1);
  });

  it('anuncia a ausencia de dados em vez de desenhar aneis vazios', () => {
    render(<ChartRadial title="Metas" tracks={[]} />);

    expect(screen.getByText('Sem dados no período')).toBeInTheDocument();
  });

  it('reserva o centro para o valor inteiro, mesmo com muitos aneis', () => {
    const oito = Array.from({ length: 8 }, (_, indice) => ({ label: 'Anel ' + indice, max: 100, value: 50 }));

    render(<ChartRadial formatValue={(valor) => `${valor}%`} title="Metas" tracks={oito} />);

    expect([...document.querySelectorAll('text')].map((no) => no.textContent)).toContain('50%');
  });

  it('cabe com muitos aneis, cedendo espessura e folga juntas', () => {
    const muitos = Array.from({ length: 20 }, (_, indice) => ({ label: 'Anel ' + indice, max: 100, value: 50 }));

    render(<ChartRadial title="Metas" tracks={muitos} />);

    // O anel que passa do centro vira um ponto, `M0,0Z`: so a espessura cedia, e os ultimos sumiam.
    const degenerados = pistas().filter((pista) => /^M0,0Z?$/.test(pista.getAttribute('d') ?? ''));

    expect(pistas()).toHaveLength(20);
    expect(degenerados).toHaveLength(0);
  });

  it('mostra no balao o valor, a meta e quanto dela foi atingido', () => {
    render(<ChartRadial title="Metas" tracks={metas} />);
    const anel = pistas()[0].parentElement!;

    fireEvent.pointerMove(anel, { clientX: 10, clientY: 10 });
    fireEvent.mouseEnter(anel);

    const balao = document.querySelector('[class*="tooltip"]')!;
    expect(balao).toHaveTextContent('Vendas');
    expect(balao).toHaveTextContent('Meta');
    expect(balao).toHaveTextContent('72%');
  });

  it('com clique no anel, os aneis sao botoes e o clique no arco preenchido conta como do anel', () => {
    const aoClicar = vi.fn();
    render(<ChartRadial onMarkClick={aoClicar} title="Metas" tracks={metas} />);
    const vendas = screen.getByRole('button', { name: 'Vendas: 72' });

    expect(screen.getByRole('group', { name: 'Metas' })).toBeInTheDocument();

    fireEvent.click(arcos()[0]);
    expect(aoClicar).toHaveBeenCalledWith(metas[0]);

    act(() => vendas.focus());
    fireEvent.keyDown(vendas, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(aoClicar).toHaveBeenLastCalledWith(metas[1]);
  });
});

describe('ChartRadial: legenda', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  it('a entrada da legenda realca o anel e esmaece os demais, e desfaz ao sair', () => {
    render(<ChartRadial title="Metas" tracks={metas} />);
    const entrada = screen.getByRole('button', { name: /Serviços/ }).closest('li')!;

    fireEvent.pointerEnter(entrada);
    expect(arcos()[0].getAttribute('class')).toMatch(/fillDim/);
    expect(arcos()[1].getAttribute('class')).not.toMatch(/fillDim/);
    expect(document.querySelector('[class*="tooltip"]')).toHaveTextContent('Serviços');

    fireEvent.pointerLeave(entrada);
    expect(arcos()[0].getAttribute('class')).not.toMatch(/fillDim/);
    expect(document.querySelector('[class*="tooltip"]')).toBeNull();
  });

  it('pela legenda avisa o anel com a cor desenhada e a ancora; no teclado, so o anel', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 70,
      height: 20,
      left: 100,
      right: 160,
      top: 50,
      width: 60,
      x: 100,
      y: 50,
      toJSON: () => ({}),
    });
    const aoPassar = vi.fn();
    render(<ChartRadial onHover={aoPassar} onMarkClick={vi.fn()} title="Metas" tracks={metas} />);
    const entrada = document.querySelectorAll('li')[1];

    fireEvent.focus(entrada);
    expect(aoPassar).toHaveBeenLastCalledWith(metas[1], {
      anchor: { height: 20, width: 60, x: 160, y: 60 },
      color: arcos()[1].getAttribute('fill'),
    });

    fireEvent.blur(entrada);
    expect(aoPassar).toHaveBeenLastCalledWith(null);

    act(() => screen.getByRole('button', { name: 'Vendas: 72' }).focus());
    expect(aoPassar).toHaveBeenLastCalledWith(metas[0]);
  });

  it('o salto do anel para a legenda, que entra antes de sair, mantem o realce da legenda', () => {
    const aoPassar = vi.fn();
    render(<ChartRadial onHover={aoPassar} title="Metas" tracks={metas} />);
    const anel = pistas()[0].parentElement!;

    fireEvent.mouseEnter(anel);
    fireEvent.pointerEnter(document.querySelectorAll('li')[1]);
    fireEvent.mouseLeave(anel);

    expect(aoPassar.mock.calls.map(([anelAvisado]) => anelAvisado?.label ?? null)).toEqual(['Vendas', 'Serviços']);
  });

  it('anel desligado nao e realcado pela legenda', () => {
    render(<ChartRadial defaultHidden={['Serviços']} title="Metas" tracks={metas} />);

    fireEvent.pointerEnter(screen.getByRole('button', { name: /Serviços/ }).closest('li')!);

    expect(document.querySelector('[class*="tooltip"]')).toBeNull();
    expect(arcos()[0].getAttribute('class')).not.toMatch(/fillDim/);
  });
});

describe('ChartRadial: centro acompanha o anel em foco', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  function centro() {
    return [...document.querySelectorAll('g[class*="center"] text')].map((no) => no.textContent);
  }

  it('o ponteiro no anel troca o centro pelo valor e rotulo dele, e a saida devolve o primeiro', () => {
    render(<ChartRadial centerLabel="Geral" title="Metas" tracks={metas} />);
    const servicos = pistas()[1].parentElement!;

    expect(centro()).toEqual(['72', 'Geral']);

    fireEvent.mouseEnter(servicos);
    expect(centro()).toEqual(['45', 'Serviços']);

    fireEvent.mouseLeave(servicos);
    expect(centro()).toEqual(['72', 'Geral']);
  });

  it('o foco de teclado troca o centro, e sair do foco o devolve', () => {
    render(<ChartRadial onMarkClick={vi.fn()} title="Metas" tracks={metas} />);
    const vendas = screen.getByRole('button', { name: 'Vendas: 72' });

    act(() => vendas.focus());
    fireEvent.keyDown(vendas, { key: 'ArrowRight' });
    expect(centro()).toEqual(['45', 'Serviços']);

    act(() => (document.activeElement as HTMLElement).blur());
    expect(centro()).toEqual(['72', 'Vendas']);
  });

  it('a entrada da legenda troca o centro, e sair dela o devolve', () => {
    render(<ChartRadial title="Metas" tracks={metas} />);
    const entrada = screen.getByRole('button', { name: /Serviços/ }).closest('li')!;

    fireEvent.pointerEnter(entrada);
    expect(centro()).toEqual(['45', 'Serviços']);

    fireEvent.pointerLeave(entrada);
    expect(centro()).toEqual(['72', 'Vendas']);
  });
});
