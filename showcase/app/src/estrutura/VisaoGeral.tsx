import { idDaFamilia, type Familia } from '../catalogo';
import { CAMINHO_DA_VISAO_GERAL } from '../inicio/Inicio';
import { Cabecalho } from './Cabecalho';
import { IndiceLateral, IndiceRecolhido } from './NestaPagina';

export function VisaoGeral({ familias }: { familias: readonly Familia[] }) {
  const itens = familias.map((familia) => ({
    href: `${CAMINHO_DA_VISAO_GERAL}/familia-${idDaFamilia(familia.nome)}`,
    rotulo: familia.nome,
  }));

  return (
    <div className="page">
      <IndiceLateral itens={itens} />
      <article className="page-content overview">
        <Cabecalho
          resumo="Cada componente tem a própria página, agrupados pelas famílias do catálogo."
          titulo="Introdução"
          trilha={[{ href: CAMINHO_DA_VISAO_GERAL, label: 'Começar' }, { label: 'Introdução' }]}
        />
        <IndiceRecolhido itens={itens} />
        {familias.map((familia) => (
          <section
            aria-labelledby={`familia-${idDaFamilia(familia.nome)}`}
            className="overview-family"
            key={familia.nome}
          >
            <h2 id={`familia-${idDaFamilia(familia.nome)}`}>
              {familia.nome} <span>{familia.componentes.length}</span>
            </h2>
            <div className="overview-grid">
              {familia.componentes.map((componente) => (
                <a className="overview-card" href={`#/${componente.nome.toLowerCase()}`} key={componente.nome}>
                  <strong>{componente.nome}</strong>
                  <small>{componente.papel}</small>
                </a>
              ))}
            </div>
          </section>
        ))}
      </article>
    </div>
  );
}
