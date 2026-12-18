import type { Entrada } from './componentes';

/** O defeito declarado precisa ocorrer; sem declaracao, a verificacao precisa passar. */
export async function conferir(entrada: Entrada, regra: string, verificacao: () => unknown) {
  const excecao = entrada.excecoes?.find((candidata) => candidata.regra === regra);

  if (!excecao) {
    await verificacao();
    return;
  }

  let falhou = false;

  try {
    await verificacao();
  } catch {
    falhou = true;
  }

  expect(falhou, `a excecao "${regra}" (${excecao.tarefa}) ja nao ocorre: remova-a da tabela`).toBe(true);
}
