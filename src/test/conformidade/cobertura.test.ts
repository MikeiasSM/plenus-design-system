import * as api from '../../index';
import { componentes } from './componentes';

/** Exports em PascalCase que nao sao componentes de tela: so provem contexto, sem marcacao propria. */
const excluidos: Record<string, string> = {
  ChartsProvider: 'provider puro de contexto dos graficos, sem marcacao',
  PortalProvider: 'provider puro do container dos overlays, sem marcacao',
  SidebarProvider: 'provider puro do estado da barra lateral, sem marcacao',
  ToastProvider: 'provider puro das notificacoes, sem marcacao',
  TourProvider: 'provider puro dos tours, sem marcacao',
};

/** A variante, como `Table (ordenavel)`, conta pelo componente que ela exercita. */
const naTabela = new Set(Object.keys(componentes).map((chave) => chave.replace(/ \(.+\)$/, '')));

const REACT_CONTEXT = Symbol.for('react.context');
const REACT_PROVIDER = Symbol.for('react.provider');

function pareceComponente(nome: string, valor: unknown) {
  if (!/^[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*$/.test(nome) || /^(Create|Use)[A-Z]/.test(nome)) {
    return false;
  }

  if (typeof valor === 'function') {
    return true;
  }

  const tipo = (valor as { $$typeof?: symbol } | null)?.$$typeof;

  return typeof valor === 'object' && tipo !== undefined && tipo !== REACT_CONTEXT && tipo !== REACT_PROVIDER;
}

describe('cobertura da conformidade', () => {
  const candidatos = Object.entries(api)
    .filter(([nome, valor]) => pareceComponente(nome, valor))
    .map(([nome]) => nome);

  it('todo componente exportado esta na tabela ou na lista de excluidos', () => {
    const faltando = candidatos.filter((nome) => !naTabela.has(nome) && !(nome in excluidos));

    expect(faltando, 'exports que parecem componente e nao estao em componentes.tsx').toEqual([]);
  });

  it('a tabela e a lista de excluidos so tem exports que existem', () => {
    const exportados = new Set(Object.keys(api));
    const sobrando = [...naTabela, ...Object.keys(excluidos)].filter((nome) => !exportados.has(nome));

    expect(sobrando).toEqual([]);
  });

  it('o excluido nao esta tambem na tabela', () => {
    expect(Object.keys(excluidos).filter((nome) => naTabela.has(nome))).toEqual([]);
  });
});
