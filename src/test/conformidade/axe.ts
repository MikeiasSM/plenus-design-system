import axe from 'axe-core';

// O jsdom nao calcula cores nem layout, e o componente isolado nao e uma pagina: as regras de pagina inteira nao se aplicam.
export const regrasDesligadas = [
  'color-contrast',
  'region',
  'landmark-one-main',
  'landmark-no-duplicate-banner',
  'landmark-no-duplicate-contentinfo',
  'landmark-no-duplicate-main',
  'landmark-banner-is-top-level',
  'landmark-contentinfo-is-top-level',
  'landmark-main-is-top-level',
  'landmark-complementary-is-top-level',
  'landmark-unique',
  'page-has-heading-one',
];

export async function violacoesDeAcessibilidade(contexto: Element) {
  const resultado = await axe.run(contexto, {
    rules: Object.fromEntries(regrasDesligadas.map((id) => [id, { enabled: false }])),
  });

  return resultado.violations;
}
