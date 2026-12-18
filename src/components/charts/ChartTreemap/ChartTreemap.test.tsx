import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChartTreemap, type ChartTreemapNode } from './ChartTreemap';

const produtos: ChartTreemapNode[] = [
  {
    label: 'Margem alta',
    intent: 'positive',
    children: [
      { label: 'Serviço A', value: 400 },
      { label: 'Serviço B', value: 260 },
    ],
  },
  {
    label: 'Margem baixa',
    intent: 'negative',
    children: [{ label: 'Produto C', value: 180 }],
  },
];

function fixarTamanho(largura = 480, altura = 280) {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: largura });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: altura });
}

function retangulos() {
  return [...document.querySelectorAll('rect')];
}

describe('ChartTreemap', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  it('nomeia o grafico pelo titulo, para quem usa leitor de tela', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos por margem" />);

    expect(screen.getByRole('img', { name: 'Produtos por margem' })).toBeInTheDocument();
  });

  it('desenha um retangulo por folha, nao por grupo', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos" />);

    expect(retangulos()).toHaveLength(3);
  });

  it('dimensiona a area pelo valor da folha', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos" />);
    const area = (no: Element) => Number(no.getAttribute('width')) * Number(no.getAttribute('height'));

    const [maior, meio, menor] = retangulos();

    expect(area(maior)).toBeGreaterThan(area(meio));
    expect(area(meio)).toBeGreaterThan(area(menor));
  });

  it('a folha herda a cor do grupo, que aqui e a intencao', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos" />);
    const cores = retangulos().map((no) => no.getAttribute('fill'));

    expect(cores.filter((cor) => cor === 'var(--pl-chart-positive)')).toHaveLength(2);
    expect(cores.filter((cor) => cor === 'var(--pl-chart-negative)')).toHaveLength(1);
  });

  it('escreve o rotulo na cor de texto propria do retangulo', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos" />);
    const cores = new Set([...document.querySelectorAll('text')].map((no) => no.getAttribute('fill')));

    expect(cores).toEqual(new Set(['var(--pl-chart-on-positive)', 'var(--pl-chart-on-negative)']));
  });

  it('nomeia as cores na legenda quando o mapa e colorido por status', () => {
    render(
      <ChartTreemap
        intentLabels={{ positive: 'Margem alta', negative: 'Margem baixa' }}
        nodes={produtos}
        title="Produtos"
      />,
    );

    expect(screen.getByText('Margem alta')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Margem/ })).not.toBeInTheDocument();
  });

  it('lista os grupos na legenda quando as cores nao carregam status', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos" />);

    expect(screen.getByRole('button', { name: /Margem baixa/ })).toBeInTheDocument();
  });

  it('desliga o grupo pela legenda e redistribui a area', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos" />);

    fireEvent.click(screen.getByRole('button', { name: /Margem baixa/ }));

    expect(retangulos()).toHaveLength(2);
  });

  it('descreve cada folha pelo valor, no formato do consumidor', () => {
    render(<ChartTreemap formatValue={(valor) => `R$ ${valor}`} nodes={produtos} title="Produtos" />);

    expect(retangulos()[0].getAttribute('aria-label')).toBe('Serviço A: R$ 400');
  });

  it('anuncia a ausencia de dados em vez de desenhar um mapa vazio', () => {
    render(<ChartTreemap nodes={[]} title="Produtos" />);

    expect(screen.getByText('Sem dados no período')).toBeInTheDocument();
  });

  it('anuncia vazio quando nenhum valor e positivo', () => {
    render(<ChartTreemap nodes={[{ label: 'A', children: [{ label: 'a', value: 0 }] }]} title="Produtos" />);

    expect(screen.getByText('Sem dados no período')).toBeInTheDocument();
  });

  it('nao desenha bloco algum com todos os grupos desligados, e mantem a legenda para a volta', () => {
    render(<ChartTreemap nodes={produtos} title="Produtos" />);

    fireEvent.click(screen.getByRole('button', { name: /Margem alta/ }));
    fireEvent.click(screen.getByRole('button', { name: /Margem baixa/ }));

    expect(retangulos()).toHaveLength(0);
    expect(screen.getByRole('button', { name: /Margem alta/ })).toBeInTheDocument();
  });

  it('com a costura, avisa o caminho ate o retangulo sob o ponteiro e tira o <title>', () => {
    const onHover = vi.fn();
    render(<ChartTreemap nodes={produtos} onHover={onHover} title="Produtos" />);

    const servicoB = retangulos().find((rect) => rect.getAttribute('aria-label')?.startsWith('Serviço B'))!;
    fireEvent.mouseEnter(servicoB);
    fireEvent.mouseLeave(servicoB);

    expect(onHover.mock.calls).toEqual([
      [
        [
          { label: 'Margem alta', value: 660 },
          { label: 'Serviço B', value: 260 },
        ],
      ],
      [null],
    ]);
    expect(document.querySelector('rect title')).toBeNull();
  });

  it('com clique no no, os retangulos sao botoes e o clique entrega o caminho ate o no', () => {
    const aoClicar = vi.fn();
    render(<ChartTreemap nodes={produtos} onMarkClick={aoClicar} title="Produtos" />);
    const servicoA = screen.getByRole('button', { name: /^Serviço A:/ });

    expect(screen.getByRole('group', { name: 'Produtos' })).toBeInTheDocument();

    act(() => servicoA.focus());
    fireEvent.keyDown(servicoA, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: ' ' });

    expect(aoClicar).toHaveBeenCalledWith([
      { label: 'Margem alta', value: 660 },
      { label: 'Serviço B', value: 260 },
    ]);
  });
});

describe('ChartTreemap: valor do no intermediario', () => {
  beforeEach(() => fixarTamanho());
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  function medir(valorDoPai: number | undefined) {
    const onHover = vi.fn();
    const nodes: ChartTreemapNode[] = [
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
    render(<ChartTreemap gap={0} nodes={nodes} onHover={onHover} title="Teste" />);
    const area = (rotulo: string) => {
      const rect = retangulos().find((no) => no.getAttribute('aria-label')?.startsWith(rotulo))!;

      return Number(rect.getAttribute('width')) * Number(rect.getAttribute('height'));
    };

    fireEvent.mouseEnter(retangulos().find((no) => no.getAttribute('aria-label')?.startsWith('A:'))!);

    return { area, valorDoPai: onHover.mock.calls[0][0][0].value as number };
  }

  it('sem valor proprio, o pai vale a soma dos filhos', () => {
    const { area, valorDoPai } = medir(undefined);

    expect(valorDoPai).toBe(60);
    expect(area('Outro')).toBeCloseTo(area('A:') + area('B:'), -2);
  });

  it('com valor igual a soma, nada muda', () => {
    const { area, valorDoPai } = medir(60);

    expect(valorDoPai).toBe(60);
    expect(area('Outro')).toBeCloseTo(area('A:') + area('B:'), -2);
  });

  it('com valor maior que a soma, a parte nao detalhada fica vazia dentro do grupo', () => {
    const { area, valorDoPai } = medir(120);

    expect(valorDoPai).toBe(120);
    expect(area('Outro')).toBeCloseTo(area('A:') + area('B:'), -2);
    expect(area('A:')).toBeCloseTo((480 * 280 * 30) / 180, -3);
  });

  it('com valor menor que a soma, vale a soma', () => {
    const { area, valorDoPai } = medir(20);

    expect(valorDoPai).toBe(60);
    expect(area('Outro')).toBeCloseTo(area('A:') + area('B:'), -2);
  });
});
