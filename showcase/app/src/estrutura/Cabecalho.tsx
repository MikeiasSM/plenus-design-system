import { Breadcrumb, type BreadcrumbItem } from '@plenustech/design-system';
import type { ReactNode } from 'react';

/** O cabeçalho de toda página: a trilha (Seção, Grupo, Página), o título e uma linha de descrição. */
export function Cabecalho({
  resumo,
  titulo,
  trilha,
}: {
  resumo?: ReactNode;
  titulo: string;
  trilha: BreadcrumbItem[];
}) {
  return (
    <header className="page-cabecalho">
      <Breadcrumb items={trilha} />
      <h1 className="page-titulo">{titulo}</h1>
      {resumo && <p className="page-lead">{resumo}</p>}
    </header>
  );
}
