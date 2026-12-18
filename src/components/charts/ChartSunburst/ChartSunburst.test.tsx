import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChartSunburst, type ChartSunburstNode } from './ChartSunburst';

const despesas: ChartSunburstNode[] = [
  {
    label: 'Operacionais',
    children: [
      { label: 'Pessoal', value: 500 },
      { label: 'Aluguel', value: 300 },
    ],
  },
  {
    label: 'Administrativas',
    children: [{ label: 'Sistemas', value: 200 }],
  },
];

function fixarTamanho(largura = 420, altura = 360) {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: largura });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: altura });
}

function arcos() {
  return [...document.querySelectorAll('path')];
}

describe('ChartSunburst', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  it('nomeia o grafico pelo titulo, para quem usa leitor de tela', () => {
    render(<ChartSunburst nodes={despesas} title="Estrutura de despesas" />);

    expect(screen.getByRole('img', { name: 'Estrutura de despesas' })).toBeInTheDocument();
  });

  it('desenha um arco por no, em aneis concentricos', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);

    expect(arcos()).toHaveLength(5);
  });

  it('reparte o angulo do pai entre os filhos', () => {
    render(<ChartSunburst nodes={[despesas[0]]} title="Despesas" />);
    const titulos = arcos().map((no) => no.getAttribute('aria-label'));

    expect(titulos[0]).toContain('Operacionais: 800 (100%)');
    expect(titulos.some((texto) => texto?.includes('Pessoal: 500'))).toBe(true);
  });

  it('o filho nasce da cor do pai, clareando a cada anel', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);
    const cores = arcos().map((no) => no.getAttribute('fill'));

    expect(cores[0]).toBe('var(--pl-chart-series-1)');
    expect(cores.filter((cor) => cor?.startsWith('color-mix')).length).toBeGreaterThan(0);
  });

  it('lista apenas o nivel zero na legenda', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);

    expect(screen.getByRole('button', { name: /Operacionais/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pessoal/ })).not.toBeInTheDocument();
  });

  it('desliga o ramo pela legenda', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);

    fireEvent.click(screen.getByRole('button', { name: /Administrativas/ }));

    expect(arcos()).toHaveLength(3);
  });

  it('acende o arco sob o ponteiro e os que o originaram, apagando o resto', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);
    const apagado = (no: Element) => no.getAttribute('class')?.includes('arcDim') ?? false;
    const de = (rotulo: string) => arcos().find((no) => no.getAttribute('aria-label')?.startsWith(`${rotulo}:`))!;

    expect(arcos().some(apagado)).toBe(false);

    fireEvent.mouseEnter(de('Pessoal'));

    // A folha sob o ponteiro e o grupo que a originou ficam cheios.
    expect(apagado(de('Pessoal'))).toBe(false);
    expect(apagado(de('Operacionais'))).toBe(false);

    // O irmao dela e o outro ramo apagam.
    expect(apagado(de('Aluguel'))).toBe(true);
    expect(apagado(de('Administrativas'))).toBe(true);
  });

  it('o arco sob o ponteiro acende na legenda o grupo de onde ele vem', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);
    const de = (rotulo: string) => arcos().find((no) => no.getAttribute('aria-label')?.startsWith(`${rotulo}:`))!;
    const entrada = (nome: string) => screen.getByRole('button', { name: nome }).closest('li');

    fireEvent.mouseEnter(de('Pessoal'));

    expect(entrada('Operacionais')).toHaveAttribute('data-active');
    expect(entrada('Administrativas')).not.toHaveAttribute('data-active');
  });

  it('acende so ate o nivel do arco focado, sem incluir os filhos dele', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);
    const apagado = (no: Element) => no.getAttribute('class')?.includes('arcDim') ?? false;
    const de = (rotulo: string) => arcos().find((no) => no.getAttribute('aria-label')?.startsWith(`${rotulo}:`))!;

    fireEvent.mouseEnter(de('Operacionais'));

    expect(apagado(de('Operacionais'))).toBe(false);
    expect(apagado(de('Pessoal'))).toBe(true);
  });

  it('arredonda as pontas de todos os aneis', () => {
    const curvas = () => arcos().map((no) => (no.getAttribute('d') ?? '').match(/A/g)?.length ?? 0);

    const { rerender } = render(<ChartSunburst nodes={despesas} sliceRadius={0} title="Despesas" />);
    const semRaio = curvas();

    rerender(<ChartSunburst nodes={despesas} sliceRadius={4} title="Despesas" />);

    expect(curvas().every((com, indice) => com > semRaio[indice])).toBe(true);
  });

  it('projeta o rotulo do anel externo com um conector de dois segmentos', () => {
    render(<ChartSunburst nodes={despesas} title="Despesas" />);
    const conector = document.querySelector('polyline');

    expect(conector).toBeInTheDocument();
    expect(conector?.getAttribute('points')?.split(' ')).toHaveLength(3);
  });

  it('reserva a banda dos rotulos antes do anel, em vez de desenhar no que sobrar', () => {
    const raioExterno = () => {
      const numeros = (arcos()[0].getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      return Math.max(...numeros.map(Math.abs));
    };

    const { rerender } = render(<ChartSunburst nodes={despesas} showLabels={false} title="Despesas" />);
    const semRotulo = raioExterno();

    rerender(<ChartSunburst nodes={despesas} title="Despesas" />);

    expect(raioExterno()).toBeLessThan(semRotulo);
  });

  it('nao corta o rotulo ate ele desaparecer, porque a banda foi reservada para ele', () => {
    render(
      <ChartSunburst
        nodes={[
          {
            label: 'Operacionais',
            children: [
              { label: 'Contabilidade', value: 500 },
              { label: 'Energia', value: 300 },
            ],
          },
        ]}
        title="Despesas"
      />,
    );

    const rotulos = [...document.querySelectorAll('text')].map((no) => no.textContent ?? '');

    expect(rotulos).toHaveLength(2);
    expect(rotulos.every((texto) => texto.replace('…', '').length > 3)).toBe(true);
  });

  it('dispensa os rotulos quando pedido', () => {
    render(<ChartSunburst nodes={despesas} showLabels={false} title="Despesas" />);

    expect(document.querySelector('polyline')).not.toBeInTheDocument();
  });

  it('anuncia a ausencia de dados em vez de desenhar aneis vazios', () => {
    render(<ChartSunburst nodes={[]} title="Despesas" />);

    expect(screen.getByText('Sem dados no período')).toBeInTheDocument();
  });

  it('com a costura, avisa o caminho ate o arco sob o ponteiro e tira o <title>', () => {
    const onHover = vi.fn();
    render(<ChartSunburst nodes={despesas} onHover={onHover} title="Despesas" />);

    const aluguel = arcos().find((arco) => arco.getAttribute('aria-label')?.startsWith('Aluguel'))!;
    fireEvent.mouseEnter(aluguel);

    expect(onHover).toHaveBeenCalledWith([
      { label: 'Operacionais', value: 800 },
      { label: 'Aluguel', value: 300 },
    ]);
    expect(document.querySelector('path title')).toBeNull();
  });

  it('com clique no arco, os arcos sao botoes e o clique entrega o caminho ate o no', () => {
    const aoClicar = vi.fn();
    render(<ChartSunburst nodes={despesas} onMarkClick={aoClicar} title="Despesas" />);
    const operacionais = screen.getByRole('button', { name: /^Operacionais:/ });

    expect(screen.getByRole('group', { name: 'Despesas' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Aluguel:/ }));
    expect(aoClicar).toHaveBeenCalledWith([
      { label: 'Operacionais', value: 800 },
      { label: 'Aluguel', value: 300 },
    ]);

    act(() => operacionais.focus());
    fireEvent.keyDown(operacionais, { key: 'Enter' });
    expect(aoClicar).toHaveBeenLastCalledWith([{ label: 'Operacionais', value: 800 }]);
  });
});

describe('ChartSunburst: legenda e costura', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  const entrada = (rotulo: RegExp, pressed = true) =>
    screen.getByRole('button', { name: rotulo, pressed }).closest('li')!;

  it('a entrada da legenda avisa o caminho ate o grupo, com o detalhe, e apaga o resto', () => {
    const aoPassar = vi.fn();
    render(<ChartSunburst nodes={despesas} onHover={aoPassar} palette={{ base: '#00A3A3' }} title="Despesas" />);

    fireEvent.focus(entrada(/Administrativas/));

    const grupo = arcos().find((arco) => arco.getAttribute('aria-label')?.startsWith('Administrativas'))!;
    expect(aoPassar).toHaveBeenLastCalledWith([{ label: 'Administrativas', value: 200 }], {
      anchor: { height: 0, width: 0, x: 0, y: 0 },
      color: grupo.getAttribute('fill'),
    });
    expect(grupo.getAttribute('class')).not.toMatch(/arcDim/);
    expect(
      arcos()
        .find((arco) => arco.getAttribute('aria-label')?.startsWith('Pessoal'))!
        .getAttribute('class'),
    ).toMatch(/arcDim/);
    expect(document.querySelector('[class*="tooltip"]')).toHaveTextContent('Administrativas');

    fireEvent.blur(entrada(/Administrativas/));
    expect(aoPassar).toHaveBeenLastCalledWith(null);
    expect(document.querySelector('[class*="tooltip"]')).toBeNull();
  });

  it('grupo desligado nao e realcado pela legenda', () => {
    const aoPassar = vi.fn();
    render(<ChartSunburst defaultHidden={['Administrativas']} nodes={despesas} onHover={aoPassar} title="Despesas" />);

    fireEvent.pointerEnter(entrada(/Administrativas/, false));

    expect(aoPassar).not.toHaveBeenCalled();
    expect(document.querySelector('[class*="tooltip"]')).toBeNull();
  });

  it('no teclado o aviso segue com o caminho e um argumento so', () => {
    const aoPassar = vi.fn();
    render(<ChartSunburst nodes={despesas} onHover={aoPassar} onMarkClick={() => undefined} title="Despesas" />);

    act(() => screen.getByRole('button', { name: /^Aluguel:/ }).focus());

    expect(aoPassar.mock.calls).toEqual([
      [
        [
          { label: 'Operacionais', value: 800 },
          { label: 'Aluguel', value: 300 },
        ],
      ],
    ]);
  });
});

describe('ChartSunburst: valor do no intermediario', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  function valoresDoCaminho(valorDoPai: number | undefined) {
    const onHover = vi.fn();
    const nodes: ChartSunburstNode[] = [
      {
        label: 'Pai',
        value: valorDoPai,
        children: [
          { label: 'A', value: 30 },
          { label: 'B', value: 30 },
        ],
      },
      { label: 'Outro', value: 60 },
    ];
    render(<ChartSunburst nodes={nodes} onHover={onHover} title="Teste" />);
    const filho = arcos().find((arco) => arco.getAttribute('aria-label')?.startsWith('A:'))!;

    fireEvent.mouseEnter(filho);

    return { path: onHover.mock.calls[0][0], rotulos: arcos().map((arco) => arco.getAttribute('aria-label')) };
  }

  it('sem valor proprio, o pai vale a soma dos filhos', () => {
    const { path, rotulos } = valoresDoCaminho(undefined);

    expect(path[0]).toEqual({ label: 'Pai', value: 60 });
    expect(rotulos.some((texto) => texto?.startsWith('Pai: 60 (50%)'))).toBe(true);
  });

  it('com valor igual a soma, nada muda', () => {
    expect(valoresDoCaminho(60).path[0].value).toBe(60);
  });

  it('com valor maior que a soma, vale o proprio valor e os filhos deixam a parte nao detalhada', () => {
    const { path, rotulos } = valoresDoCaminho(120);

    expect(path[0]).toEqual({ label: 'Pai', value: 120 });
    expect(path[1]).toEqual({ label: 'A', value: 30 });
    expect(rotulos.some((texto) => texto?.startsWith('Pai: 120 (67%)'))).toBe(true);
    expect(rotulos.some((texto) => texto?.startsWith('A: 30 (17%)'))).toBe(true);
  });

  it('com valor menor que a soma, vale a soma', () => {
    expect(valoresDoCaminho(20).path[0].value).toBe(60);
  });
});
