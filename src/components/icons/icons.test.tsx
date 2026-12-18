import { render, screen } from '@testing-library/react';
import * as curados from './icons';
import { IconCalendar, IconChevronDown, IconClose, IconStar, IconStarFill } from './icons';
import * as suite from './suite';
import { IconCircleFill, IconFolder } from './suite';

describe('icones', () => {
  it('traz a estrela de contorno e a preenchida com desenhos diferentes', () => {
    const contorno = render(<IconStar />)
      .container.querySelector('path')
      ?.getAttribute('d');
    const preenchida = render(<IconStarFill />)
      .container.querySelector('path')
      ?.getAttribute('d');

    expect(contorno).toBeTruthy();
    expect(preenchida).toBeTruthy();
    expect(contorno).not.toBe(preenchida);
  });

  it('fica fora da arvore de acessibilidade quando e decorativo', () => {
    const { container } = render(<IconChevronDown />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).not.toHaveAttribute('role');
  });

  it('ganha nome acessivel quando carrega significado sozinho', () => {
    render(<IconClose label="Fechar" />);
    const svg = screen.getByRole('img', { name: 'Fechar' });

    expect(svg).not.toHaveAttribute('aria-hidden');
  });

  it('acompanha o tamanho do texto ao redor quando nao se declara medida', () => {
    const { container } = render(<IconCalendar />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('width', '1em');
    expect(svg).toHaveAttribute('height', '1em');
  });

  it('aceita medida declarada', () => {
    const { container } = render(<IconCalendar size={20} />);

    expect(container.querySelector('svg')).toHaveAttribute('width', '20');
  });

  it('herda a cor do texto, para nao fixar cor no proprio icone', () => {
    const { container } = render(<IconChevronDown />);

    expect(container.querySelector('svg')).toHaveAttribute('fill', 'currentColor');
  });

  it('sai da ordem de tabulacao, que pertence ao controle e nao ao icone', () => {
    const { container } = render(<IconChevronDown />);

    expect(container.querySelector('svg')).toHaveAttribute('focusable', 'false');
  });

  it('aceita classe do consumidor, para o controle girar ou colorir o icone', () => {
    const { container } = render(<IconChevronDown className="girado" />);

    expect(container.querySelector('svg')).toHaveClass('girado');
  });

  it('a suíte usa a mesma base: decorativa sem nome, imagem nomeada com ele, nos elementos do desenho original', () => {
    const { container, rerender } = render(<IconFolder />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 16 16');

    rerender(<IconCircleFill label="Gravando" />);

    expect(screen.getByRole('img', { name: 'Gravando' }).querySelector('circle')).toHaveAttribute('r', '8');
  });

  it.each(['IconFullscreen', 'IconLayoutSidebarInset', 'IconZoomIn', 'IconZoomOut'] as const)(
    'o %s curado desenha o mesmo que o da suíte, que o Sidebar e o ChartMap importam sem carregá-la',
    (nome) => {
      const Curado = curados[nome];
      const Suite = suite[nome];

      expect(render(<Curado />).container.innerHTML).toBe(render(<Suite />).container.innerHTML);
    },
  );
});
