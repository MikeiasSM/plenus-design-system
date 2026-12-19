import { AnnotatedSection, Badge, Card, PageHeader, Textarea } from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { Coluna, Pagina } from '../Pagina';
import {
  RodapeDoFormulario,
  SecaoDeCondicoes,
  SecaoDeContato,
  SecaoDeEndereco,
  SecaoDeIdentificacao,
  useFormularioDoCliente,
} from './NovoClientePecas';

export function NovoCliente() {
  const formulario = useFormularioDoCliente();

  return (
    <Pagina caminho={['Clientes', 'Novo cliente']} rodape={<RodapeDoFormulario formulario={formulario} />}>
      <PageHeader maxWidth="1120px">
        <PageHeader.Back href={`${CAMINHO_DAS_COMPOSICOES}/clientes-base`} label="Voltar para Base de clientes">
          Base de clientes
        </PageHeader.Back>
        <PageHeader.Title>Novo cliente</PageHeader.Title>
        <PageHeader.Badges>
          <Badge tone="neutral">Rascunho</Badge>
        </PageHeader.Badges>
        <PageHeader.Description>Cadastro completo, por assunto. O rascunho é salvo sozinho.</PageHeader.Description>
      </PageHeader>
      <Coluna largura={1120}>
        <SecaoDeIdentificacao formulario={formulario} />
        <SecaoDeContato formulario={formulario} />
        <SecaoDeEndereco formulario={formulario} />
        <SecaoDeCondicoes formulario={formulario} />
        <AnnotatedSection description="Anotações internas. O cliente não vê." title="Observações">
          <Card>
            <Card.Body>
              <Textarea label="Observações" {...formulario.texto('observacoes')} />
            </Card.Body>
          </Card>
        </AnnotatedSection>
      </Coluna>
    </Pagina>
  );
}
