import { render, screen } from '@testing-library/react';

describe('display no jsdom', () => {
  it('mantém inline o filho sem classe, que não separa o texto', () => {
    render(
      <button type="button">
        Sal<strong>do</strong>
      </button>,
    );

    expect(screen.getByRole('button')).toHaveAccessibleName('Saldo');
  });

  it('separa o texto do filho com classe, estilizado pela folha', () => {
    render(
      <button type="button">
        Sal<span className="rotulo">do</span>
      </button>,
    );

    expect(screen.getByRole('button')).toHaveAccessibleName('Sal do');
  });
});
