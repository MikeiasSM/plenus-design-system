import { Card, EmptyState, IconSearch, InputText, LinkList } from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { GRUPOS_DE_CONFIGURACAO } from '../dados';

type Grupo = (typeof GRUPOS_DE_CONFIGURACAO)[number];

const normalizar = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Filtra os itens de cada grupo ignorando caixa e acento, e esconde os grupos que ficam vazios. */
export function filtrarGrupos(grupos: readonly Grupo[], busca: string) {
  const termo = normalizar(busca.trim());

  return grupos
    .map((grupo) => ({
      ...grupo,
      itens: grupo.itens.filter(([nome, estado]) => !termo || normalizar(`${nome} ${estado}`).includes(termo)),
    }))
    .filter((grupo) => grupo.itens.length > 0);
}

export function BuscaDeConfiguracao({ aoBuscar, busca }: { aoBuscar: (busca: string) => void; busca: string }) {
  return (
    <InputText
      aria-label="Buscar configuração"
      icon={<IconSearch />}
      onValueChange={aoBuscar}
      placeholder="Buscar: boleto, limite, certificado…"
      type="search"
      value={busca}
    />
  );
}

export function GrupoDeConfiguracao({ grupo }: { grupo: Grupo }) {
  return (
    <Card>
      <Card.Header headingLevel={2} title={grupo.nome} />
      <Card.Body flush>
        <LinkList aria-label={grupo.nome} layout="grid">
          {grupo.itens.map(([nome, estado, alerta]) => (
            <LinkList.Item
              description={estado}
              href={`${CAMINHO_DAS_COMPOSICOES}/${nome === 'Descontos e aprovação' ? 'configuracao-anotada' : 'configuracoes'}`}
              key={nome}
              title={nome}
              tone={alerta ? 'danger' : 'neutral'}
            />
          ))}
        </LinkList>
      </Card.Body>
    </Card>
  );
}

export function SemResultado() {
  return (
    <Card>
      <Card.Body>
        <EmptyState description="Tente outro termo." size="sm" title="Nenhuma configuração com esse nome" />
      </Card.Body>
    </Card>
  );
}
