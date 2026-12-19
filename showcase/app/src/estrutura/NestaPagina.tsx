import { Accordion } from '@plenustech/design-system';

export interface ItemDoIndice {
  href: string;
  /** Um nível abaixo do anterior. */
  recuado?: boolean;
  rotulo: string;
}

function Ligacoes({ itens }: { itens: readonly ItemDoIndice[] }) {
  return itens.map((item) => (
    <a className={item.recuado ? 'toc-fundo' : undefined} href={item.href} key={item.href}>
      {item.rotulo}
    </a>
  ));
}

/** O índice ao lado do artigo, antes dele no DOM: a posição à direita vem do CSS. */
export function IndiceLateral({ itens }: { itens: readonly ItemDoIndice[] }) {
  return (
    <nav aria-label="Nesta página" className="toc">
      <p>Nesta página</p>
      <Ligacoes itens={itens} />
    </nav>
  );
}

/** O substituto do índice lateral em telas estreitas: recolhido, no topo do artigo. */
export function IndiceRecolhido({ itens }: { itens: readonly ItemDoIndice[] }) {
  return (
    <div className="toc-recolhido">
      <Accordion
        appearance="separated"
        items={[
          {
            content: (
              <nav aria-label="Nesta página" className="toc-lista">
                <Ligacoes itens={itens} />
              </nav>
            ),
            key: 'indice',
            label: 'Nesta página',
          },
        ]}
      />
    </div>
  );
}
