import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { violacoesDeAcessibilidade } from '../../../test/conformidade/axe';
import { EmptyState } from '../../feedback/EmptyState';
import { Card } from '../Card';
import { IconTile } from './IconTile';

describe('IconTile', () => {
  it('é decorativo por padrão, em primary e md', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<IconTile className="meu" data-testid="t" icon={<svg />} ref={ref} />);

    const tile = screen.getByTestId('t');
    expect(ref.current).toBe(tile);
    expect(tile).toHaveAttribute('aria-hidden', 'true');
    expect(tile).toHaveAttribute('data-tone', 'primary');
    expect(tile.className).toMatch(/md/);
    expect(tile).toHaveClass('meu');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('com label vira imagem nomeada, no tom e no tamanho pedidos', async () => {
    const { container } = render(<IconTile icon={<svg />} label="Erro" size="lg" tone="danger" />);

    const tile = screen.getByRole('img', { name: 'Erro' });
    expect(tile).toHaveAttribute('data-tone', 'danger');
    expect(tile.className).toMatch(/lg/);
    expect(await violacoesDeAcessibilidade(container)).toEqual([]);
    expect(renderToString(<IconTile icon="x" />)).toContain('aria-hidden="true"');
  });

  it('Card.Header só muda o ladrilho com um iconTone diferente do padrão', () => {
    const header = (iconTone?: 'primary' | 'warning') => (
      <Card>
        <Card.Header icon={<svg data-testid="i" />} iconTone={iconTone} title="T" />
      </Card>
    );
    const { rerender } = render(header());
    const tile = () => screen.getByTestId('i').parentElement!;
    const original = tile().outerHTML;

    rerender(header('primary'));
    expect(tile().outerHTML).toBe(original);

    rerender(header('warning'));
    expect(tile()).toHaveAttribute('data-tone', 'warning');
  });

  it('EmptyState mantém o desenho sem iconTone, e o tom explícito fica só no ladrilho', () => {
    const { rerender } = render(<EmptyState icon={<svg data-testid="i" />} title="T" tone="danger" />);
    const tile = () => screen.getByTestId('i').parentElement!;
    expect(tile()).not.toHaveAttribute('data-tone');
    const original = tile().className;

    rerender(<EmptyState icon={<svg data-testid="i" />} iconTone="info" title="T" tone="danger" />);
    expect(tile()).toHaveAttribute('data-tone', 'info');
    expect(tile().className).not.toBe(original);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
