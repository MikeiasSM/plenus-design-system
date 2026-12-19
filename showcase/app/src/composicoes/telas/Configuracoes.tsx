import { useState } from 'react';
import { PageHeader, Stack } from '@plenustech/design-system';
import { GRUPOS_DE_CONFIGURACAO } from '../dados';
import { Coluna, Pagina } from '../Pagina';
import { BuscaDeConfiguracao, GrupoDeConfiguracao, SemResultado, filtrarGrupos } from './ConfiguracoesPecas';

export function Configuracoes() {
  const [busca, setBusca] = useState('');
  const grupos = filtrarGrupos(GRUPOS_DE_CONFIGURACAO, busca);

  return (
    <Pagina caminho={['Configurações', 'Visão geral']}>
      <PageHeader maxWidth="1120px">
        <PageHeader.Title>Configurações</PageHeader.Title>
        <PageHeader.Description>Ajustes da empresa, das vendas, do financeiro e do sistema.</PageHeader.Description>
        <PageHeader.Search>
          <BuscaDeConfiguracao aoBuscar={setBusca} busca={busca} />
        </PageHeader.Search>
      </PageHeader>
      <Coluna largura={1120}>
        <Stack>
          {grupos.map((grupo) => (
            <GrupoDeConfiguracao grupo={grupo} key={grupo.nome} />
          ))}
          {grupos.length === 0 && <SemResultado />}
        </Stack>
      </Coluna>
    </Pagina>
  );
}
