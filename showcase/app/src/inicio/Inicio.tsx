import { Button, CodeBlock } from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../composicoes/menu';
import './inicio.css';

export const CAMINHO_DA_VISAO_GERAL = '#/visao-geral';

/** A página de entrada do Showcase, sem o menu lateral. O conteúdo é provisório e se troca inteiro, sem tocar na casca. */
export function Inicio() {
  return (
    <main className="inicio" id="conteudo" tabIndex={-1}>
      <div className="inicio-conteudo">
        <h1>Plenus Design System</h1>
        <p className="inicio-lead">
          Componentes React acessíveis, tokens e temas para construir interfaces web consistentes.
        </p>
        <CodeBlock className="inicio-instalacao" code="npm install @plenustech/design-system" language="Instalação" />
        <div className="inicio-acoes">
          <Button href={CAMINHO_DA_VISAO_GERAL} size="lg">
            Começar
          </Button>
          <Button href={CAMINHO_DAS_COMPOSICOES} size="lg" variant="secondary">
            Ver composições
          </Button>
        </div>
      </div>
    </main>
  );
}
