import { useState, type CSSProperties } from 'react';
import { Badge, Button, CopyField, Text, createPalette, nearestPaletteColor } from '@plenustech/design-system';
import { version } from '../../../../package.json';
import { familias } from '../catalogo';
import { Esteira } from './Esteira';
import { GITHUB } from './enderecos';
import { Pilha } from './Pilha';
import { Rodape } from './Rodape';
import './inicio.css';

export const CAMINHO_DA_VISAO_GERAL = '#/visao-geral';

const COR_INICIAL = '#7c3aed'; // pl-verificar-ignorar cor-fixa valor inicial do seletor de qualquer cor
const PALETAS_PRONTAS = [
  { nome: 'orange', rotulo: 'Laranja' },
  { nome: 'blue', rotulo: 'Azul' },
  { nome: 'purple', rotulo: 'Roxo' },
] as const;

type Paleta = { nome: (typeof PALETAS_PRONTAS)[number]['nome'] } | { cor: string };

const totalDeComponentes = familias
  .flatMap((familia) => familia.componentes)
  .filter((componente) => !componente.previsto).length;

/** O escopo da paleta da página: o atributo de uma pronta, ou o que `createPalette` devolve para a cor escolhida. */
function escopoDa(paleta: Paleta): { 'data-palette': string; style?: CSSProperties } {
  return 'nome' in paleta ? { 'data-palette': paleta.nome } : createPalette(nearestPaletteColor(paleta.cor));
}

/** A página de entrada do Showcase, sem o menu lateral. */
export function Inicio() {
  const [paleta, setPaleta] = useState<Paleta>({ nome: 'orange' });
  const [corLivre, setCorLivre] = useState(COR_INICIAL);

  return (
    <main className="inicio" id="conteudo" tabIndex={-1} {...escopoDa(paleta)}>
      <section className="inicio-hero">
        <div className="inicio-hero-texto">
          <a
            className="inicio-novidade"
            href={`${GITHUB}/blob/main/docs/CHANGELOG.md`}
            rel="noreferrer"
            target="_blank"
          >
            <Badge variant="brand">v{version}</Badge>
            <span>Changelog →</span>
          </a>
          <h1>Plenus Design System</h1>
          <p className="inicio-lead">
            Componentes React acessíveis, tokens e temas para construir interfaces web consistentes.
          </p>
          <div className="inicio-instalacao">
            <CopyField label="Instalação" value="npm install @plenustech/design-system" />
          </div>
          <div className="inicio-acoes">
            <Button href={CAMINHO_DA_VISAO_GERAL} size="lg">
              Começar →
            </Button>
            <Button href={CAMINHO_DA_VISAO_GERAL} size="lg" variant="secondary">
              Ver componentes
            </Button>
          </div>
          <div className="inicio-paleta">
            <Text tone="secondary" variant="caption">
              Paleta da página
            </Text>
            <div aria-label="Paleta da página" className="inicio-bolinhas" role="group">
              {PALETAS_PRONTAS.map((pronta) => (
                // pl-verificar-ignorar html-cru bolinha de cor do próprio showcase, estilizada por inicio.css
                <button
                  aria-label={pronta.rotulo}
                  aria-pressed={'nome' in paleta && paleta.nome === pronta.nome}
                  className="inicio-bolinha"
                  data-palette={pronta.nome}
                  key={pronta.nome}
                  onClick={() => setPaleta({ nome: pronta.nome })}
                  type="button"
                />
              ))}
              <label
                className="inicio-bolinha inicio-bolinha-livre"
                data-ativa={'cor' in paleta || undefined}
                title="Qualquer cor"
              >
                {/* pl-verificar-ignorar html-cru seletor nativo de cor, escondido sob a bolinha de qualquer cor */}
                <input
                  aria-label="Paleta a partir de qualquer cor"
                  onChange={(evento) => {
                    setCorLivre(evento.currentTarget.value);
                    setPaleta({ cor: evento.currentTarget.value });
                  }}
                  type="color"
                  value={corLivre}
                />
              </label>
            </div>
          </div>
        </div>
        <Pilha />
      </section>

      <Esteira />

      <section className="inicio-chamada">
        <h2>{totalDeComponentes} componentes em um pacote</h2>
        <p>Estes são alguns deles, funcionando.</p>
        <div className="inicio-acoes">
          <Button href={CAMINHO_DA_VISAO_GERAL} size="lg">
            Ver o catálogo
          </Button>
          <Button
            href={`${GITHUB}/blob/main/docs/USO.md`}
            linkProps={{ rel: 'noreferrer', target: '_blank' }}
            size="lg"
            variant="secondary"
          >
            Ler o guia
          </Button>
        </div>
      </section>

      <Rodape />
    </main>
  );
}
