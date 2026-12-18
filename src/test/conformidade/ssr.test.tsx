// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { componentes, type Entrada } from './componentes';
import { conferir } from './conferir';

describe.each(Object.entries(componentes))('%s', (_nome, entrada: Entrada) => {
  it('renderiza no servidor sem lancar', async () => {
    await conferir(entrada, 'ssr', () => {
      expect(() => renderToString(entrada.render({}))).not.toThrow();
    });
  });
});
