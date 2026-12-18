import { bottomLabelRotation, cartesianLayout, chartHeight, valueLabelsFor } from './cartesianLayout';
import { labelFontOf, widestLabel } from './measureText';
import { CHART_EDGE_GAP, CHART_LABEL_OFFSET, valueLabelRoom } from './spacing';

const fonte = labelFontOf(null);

function layout(parcial: Partial<Parameters<typeof cartesianLayout>[0]> = {}) {
  return cartesianLayout({
    bottomLabels: ['jan', 'fev', 'mar'],
    font: fonte,
    height: 260,
    labelAngle: 0,
    leftLabels: ['0', '50', '100'],
    rightLabels: ['0', '50', '100'],
    topRoom: 0,
    width: 600,
    xAxis: 'visible',
    yAxis: 'visible',
    yAxisRight: 'hidden',
    ...parcial,
  });
}

describe('titulos e reserva dos eixos', () => {
  it('sem titulo nem reserva, o leiaute e o de sempre', () => {
    expect(layout({ axisTitles: {}, rightRoom: 0 })).toEqual(layout());
  });

  it('cada titulo tira do desenho uma linha de texto, do lado do eixo', () => {
    const base = layout({ yAxisRight: 'visible' });
    const comTitulos = layout({ axisTitles: { x: 'Mês', y: 'R$', yRight: '%' }, yAxisRight: 'visible' });
    const linha = fonte.lineHeight + CHART_LABEL_OFFSET;

    expect(comTitulos.margins.bottom - base.margins.bottom).toBeCloseTo(linha);
    expect(comTitulos.margins.left - base.margins.left).toBeCloseTo(linha);
    expect(comTitulos.margins.right - base.margins.right).toBeCloseTo(linha);
  });

  it('o titulo do eixo onHover entra e sai com ele: recolhido, o desenho ocupa tambem a sala do titulo', () => {
    const titulos = { x: 'Mês', y: 'R$', yRight: '%' };
    const eixos = { xAxis: 'onHover', yAxis: 'onHover', yAxisRight: 'onHover' } as const;
    const recolhido = layout({ ...eixos, axisTitles: titulos });
    const revelado = layout({ ...eixos, axisTitles: titulos, revealed: true });
    const linha = fonte.lineHeight + CHART_LABEL_OFFSET;

    expect(recolhido).toEqual(layout(eixos));
    expect(revelado.margins.left - layout({ ...eixos, revealed: true }).margins.left).toBeCloseTo(linha);
    expect(revelado.margins.right - layout({ ...eixos, revealed: true }).margins.right).toBeCloseTo(linha);
  });

  it('com o eixo de baixo em cima, o titulo dele tambem sobe', () => {
    const base = layout({ xAxisPosition: 'top' });
    const comTitulo = layout({ axisTitles: { x: 'Mês' }, xAxisPosition: 'top' });

    expect(comTitulo.margins.top - base.margins.top).toBeCloseTo(fonte.lineHeight + CHART_LABEL_OFFSET);
    expect(comTitulo.margins.bottom).toBe(0);
  });

  it('a reserva a direita vale como piso da margem, nunca a diminui', () => {
    expect(layout({ rightRoom: 80 }).margins.right).toBe(80);
    expect(layout({ rightLabels: ['R$ 1.480.900,00'], rightRoom: 1, yAxisRight: 'visible' }).margins.right).toBe(
      layout({ rightLabels: ['R$ 1.480.900,00'], yAxisRight: 'visible' }).margins.right,
    );
  });
});

describe('calhas do eixo', () => {
  it('reserva a esquerda conforme o rotulo mais largo, e nao uma constante', () => {
    const curto = layout({ leftLabels: ['1', '2'] });
    const longo = layout({ leftLabels: ['1', 'R$ 1.480.900,00'] });

    expect(longo.margins.left).toBeGreaterThan(curto.margins.left);
    expect(longo.plot.width).toBeLessThan(curto.plot.width);
  });

  it('com o eixo de baixo levado para cima, a calha dele passa para o topo', () => {
    const embaixo = layout();
    const emCima = layout({ xAxisPosition: 'top' });

    expect(emCima.margins.top).toBe(embaixo.margins.bottom);
    expect(emCima.margins.bottom).toBe(0);
  });

  it('em cima, os rotulos girados avancam para a direita e a calha da direita os acomoda', () => {
    const longos = ['Ticket médio', 'Conversão', 'Devoluções'];
    const embaixo = layout({ bottomLabels: longos, labelAngle: 45 });
    const emCima = layout({ bottomLabels: longos, labelAngle: 45, xAxisPosition: 'top' });

    expect(emCima.margins.right).toBeGreaterThan(embaixo.margins.right);
  });

  it('devolve a area ao desenho quando o eixo e desabilitado', () => {
    const comEixo = layout({ leftLabels: ['R$ 1.480.900,00'] });
    const semEixo = layout({ leftLabels: ['R$ 1.480.900,00'], yAxis: 'hidden' });

    expect(semEixo.plot.width).toBeGreaterThan(comEixo.plot.width);
  });

  it('no modo dinamico o desenho ocupa a calha, e so a cede com o eixo revelado', () => {
    const fixo = layout({ leftLabels: ['R$ 1.480.900,00'] });
    const oculto = layout({ leftLabels: ['R$ 1.480.900,00'], yAxis: 'hidden' });
    const recolhido = layout({ leftLabels: ['R$ 1.480.900,00'], yAxis: 'onHover' });
    const revelado = layout({ leftLabels: ['R$ 1.480.900,00'], revealed: true, yAxis: 'onHover' });

    expect(recolhido.plot.width).toBe(oculto.plot.width);
    expect(revelado.plot.width).toBe(fixo.plot.width);
  });

  it('abre calha a direita somente quando o eixo da direita aparece', () => {
    const semDireita = layout();
    const comDireita = layout({ yAxisRight: 'visible', rightLabels: ['R$ 1.480.900,00'] });

    expect(comDireita.margins.right).toBeGreaterThan(semDireita.margins.right);
  });

  it('reserva o topo pedido pelos rotulos de valor', () => {
    expect(layout({ topRoom: 40 }).margins.top).toBe(40);
  });
});

describe('angulo dos rotulos de baixo', () => {
  it('mantem os rotulos deitados quando eles cabem no passo', () => {
    expect(bottomLabelRotation(['jan', 'fev'], fonte, 80)).toBe(0);
  });

  it('gira a 45 graus quando nao cabem deitados mas a diagonal ainda separa', () => {
    expect(bottomLabelRotation(['Janeiro de 2026'], fonte, 50)).toBe(45);
  });

  it('gira a 90 graus quando nem a diagonal separa duas linhas de base', () => {
    expect(bottomLabelRotation(['Janeiro de 2026'], fonte, 14)).toBe(90);
  });

  it('nao gira sem rotulos nem sem espaco medido', () => {
    expect(bottomLabelRotation([], fonte, 40)).toBe(0);
    expect(bottomLabelRotation(['Janeiro'], fonte, 0)).toBe(0);
  });

  it('calcula o angulo sozinho, e respeita o que o consumidor impuser', () => {
    const muitasCategorias = Array.from({ length: 40 }, (_, indice) => `Categoria ${indice}`);

    expect(layout({ bottomLabels: muitasCategorias, labelAngle: 'auto' }).rotation).toBe(90);
    expect(layout({ bottomLabels: muitasCategorias, labelAngle: 0 }).rotation).toBe(0);
  });

  it('reserva embaixo a caixa do texto ja girado', () => {
    const rotulos = ['Janeiro de 2026', 'Fevereiro de 2026'];
    const deitado = layout({ bottomLabels: rotulos, labelAngle: 0 });
    const inclinado = layout({ bottomLabels: rotulos, labelAngle: 45 });
    const empe = layout({ bottomLabels: rotulos, labelAngle: 90 });

    expect(inclinado.margins.bottom).toBeGreaterThan(deitado.margins.bottom);
    expect(empe.margins.bottom).toBeGreaterThan(inclinado.margins.bottom);
  });

  it('dispensa a faixa de baixo quando o eixo x e desabilitado', () => {
    expect(layout({ xAxis: 'hidden' }).margins.bottom).toBe(0);
  });
});

describe('espaco do rotulo de valor', () => {
  it('acompanha a entrelinha medida, em vez de um numero fixo', () => {
    const maior = { ...fonte, lineHeight: fonte.lineHeight * 2 };

    expect(valueLabelRoom(maior)).toBeGreaterThan(valueLabelRoom(fonte));
    expect(valueLabelRoom(fonte)).toBeGreaterThan(fonte.lineHeight);
  });
});

describe('altura do desenho', () => {
  it('usa o numero declarado, ignorando a medida do contêiner', () => {
    expect(chartHeight(260, 400)).toEqual({ fillHeight: false, value: 260 });
  });

  it('assume a altura do contêiner quando o consumidor entrega a decisao a ele', () => {
    expect(chartHeight('fill', 400)).toEqual({ fillHeight: true, value: 400 });
  });
});

describe('rotulos de medida', () => {
  it('formata as marcas do dominio com o formatador do consumidor', () => {
    const rotulos = valueLabelsFor({ min: 0, max: 100 }, 260, (valor) => `${valor}%`);

    expect(rotulos[0]).toBe('0%');
    expect(rotulos.at(-1)).toBe('100%');
  });
});

describe('folga das pontas na escala de banda', () => {
  const nomes = [
    'FRANCIELI',
    'JHENIFER',
    'MAXIMILIANO',
    'ROSEMEIRE',
    'VALDECIR',
    'ANTÔNIO',
    'BERNADETE',
    'CLEUSA',
    'DORIVAL',
    'EDINALDO',
  ];
  const eixoNoHover = {
    bottomLabels: nomes,
    leftLabels: ['0', '5K', '10K', '15K'],
    width: 1700,
    yAxis: 'onHover',
  } as const;

  it('com faixas largas, o eixo oculto deixa so o vao da borda, e o revelado so a largura do eixo', () => {
    const oculto = layout({ ...eixoNoHover, bottomBand: true });
    const revelado = layout({ ...eixoNoHover, bottomBand: true, revealed: true });

    expect(oculto.margins.left).toBe(CHART_EDGE_GAP);
    expect(oculto.margins.right).toBe(CHART_EDGE_GAP);
    expect(revelado.margins.left).toBeCloseTo(widestLabel(eixoNoHover.leftLabels, fonte) + CHART_LABEL_OFFSET);
    expect(revelado.plot.width).toBeLessThan(oculto.plot.width);
  });

  it('em escala continua, a folga continua sendo meio rotulo', () => {
    const meio = widestLabel(nomes, fonte) / 2;

    expect(layout({ ...eixoNoHover }).margins.left).toBeCloseTo(Math.max(meio, CHART_EDGE_GAP));
  });

  it('com faixas estreitas, so o que passa da meia faixa entra na folga', () => {
    const estreito = layout({ ...eixoNoHover, bottomBand: true, width: 400, yAxis: 'hidden' });
    const faixa = estreito.plot.width / nomes.length;
    const excedente = widestLabel(nomes, fonte) / 2 - faixa / 2;

    expect(excedente).toBeGreaterThan(CHART_EDGE_GAP);
    expect(estreito.margins.left).toBeCloseTo(excedente, 0);
    expect(estreito.margins.left).toBeLessThan(widestLabel(nomes, fonte) / 2);
  });
});
