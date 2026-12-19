import type { Fragmento } from '../telas';
import {
  RodapeDoFormulario,
  SecaoDeCondicoes,
  SecaoDeIdentificacao,
  useFormularioDoCliente,
} from '../telas/NovoClientePecas';

function PreviaDaIdentificacao() {
  const formulario = useFormularioDoCliente();

  return <SecaoDeIdentificacao formulario={formulario} />;
}

function PreviaDasCondicoes() {
  const formulario = useFormularioDoCliente();

  return <SecaoDeCondicoes formulario={formulario} />;
}

function PreviaDoRodape() {
  const formulario = useFormularioDoCliente();

  return (
    <>
      <SecaoDeIdentificacao formulario={formulario} />
      <RodapeDoFormulario formulario={formulario} />
    </>
  );
}

export const fragmentsDeNovoCliente: readonly Fragmento[] = [
  {
    id: 'secao-anotada',
    nome: 'Seção anotada de formulário',
    descricao:
      'Título e explicação no trilho à esquerda e os campos no cartão à direita. Em tela estreita o trilho passa para cima. Os rótulos acompanham o tipo de pessoa.',
    componentes: ['AnnotatedSection', 'Card', 'Grid', 'RadioGroup', 'Radio', 'InputText'],
    Previa: PreviaDaIdentificacao,
    largura: true,
    codigo: `const [tipo, setTipo] = useState('PJ');
const [documento, setDocumento] = useState('');
const [razao, setRazao] = useState('');
const [erroDaRazao, setErroDaRazao] = useState<string>();
const pessoaJuridica = tipo === 'PJ';

<AnnotatedSection description="Como o cliente aparece nos pedidos e nas notas fiscais." title="Identificação">
  <Card>
    <Card.Body>
      <Grid columns={2} minColumnWidth={252}>
        <RadioGroup label="Tipo de pessoa" onValueChange={setTipo} orientation="horizontal" value={tipo}>
          <Radio label="Jurídica" value="PJ" />
          <Radio label="Física" value="PF" />
        </RadioGroup>
        <InputText
          inputMode="numeric"
          label={pessoaJuridica ? 'CNPJ' : 'CPF'}
          onValueChange={setDocumento}
          required
          value={documento}
        />
        <InputText
          error={erroDaRazao}
          label={pessoaJuridica ? 'Razão social' : 'Nome completo'}
          onValueChange={setRazao}
          required
          value={razao}
        />
      </Grid>
    </Card.Body>
  </Card>
</AnnotatedSection>`,
  },
  {
    id: 'condicoes-comerciais',
    nome: 'Seção com seletores, moeda e chave',
    descricao:
      'Campos de natureza diferente na mesma grade: seletores, valor em moeda e uma chave com dica. O que vale por padrão já vem preenchido.',
    componentes: ['AnnotatedSection', 'Card', 'Grid', 'Select', 'InputCurrency', 'Switch'],
    Previa: PreviaDasCondicoes,
    largura: true,
    codigo: `<AnnotatedSection
  description="Limite, prazo e tabela de preço que valem para os próximos pedidos."
  title="Condições comerciais"
>
  <Card>
    <Card.Body>
      <Grid columns={2} minColumnWidth={252}>
        <InputCurrency label="Limite de crédito" onValueChange={setLimite} value={limite} />
        <Select
          label="Prazo padrão"
          onValueChange={setPrazo}
          options={['À vista', '14 dias', '28 dias', '28/56 dias'].map((valor) => ({ label: valor, value: valor }))}
          value={prazo}
        />
        <Select
          label="Tabela de preço"
          onValueChange={setTabela}
          options={['Varejo', 'Atacado', 'Frotista'].map((valor) => ({ label: valor, value: valor }))}
          value={tabela}
        />
        <Select
          label="Vendedor responsável"
          onValueChange={setVendedor}
          options={vendedores.map((valor) => ({ label: valor, value: valor }))}
          value={vendedor}
        />
        <Switch
          checked={bloquear}
          hint="Recomendado"
          label="Bloquear venda com atraso"
          onCheckedChange={setBloquear}
        />
      </Grid>
    </Card.Body>
  </Card>
</AnnotatedSection>`,
  },
  {
    id: 'rodape-com-rascunho',
    nome: 'Rodapé fixo com rascunho automático',
    descricao:
      'O rodapé da página com a situação do rascunho à esquerda, anunciada ao leitor de tela, e Cancelar e Salvar à direita. Salvar sem o campo obrigatório mostra o erro no campo.',
    componentes: ['AppShell', 'SaveStatus', 'Button', 'InputText'],
    Previa: PreviaDoRodape,
    largura: true,
    codigo: `type Rascunho = { estado: 'vazio' } | { estado: 'salvando' } | { estado: 'salvo'; hora: string };

const [rascunho, setRascunho] = useState<Rascunho>({ estado: 'vazio' });
const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

function alterar(proximo: Cliente) {
  setCliente(proximo);
  setRascunho({ estado: 'salvando' });
  clearTimeout(espera.current);
  espera.current = setTimeout(() => setRascunho({ estado: 'salvo', hora: horaAgora() }), 600);
}

const situacao = {
  vazio: <SaveStatus>Nenhuma alteração ainda</SaveStatus>,
  salvando: <SaveStatus status="saving">Salvando rascunho…</SaveStatus>,
  salvo: rascunho.estado === 'salvo' && <SaveStatus status="saved">Rascunho salvo às {rascunho.hora}</SaveStatus>,
}[rascunho.estado];

<AppShell.Page>
  <AppShell.PageBody>…</AppShell.PageBody>
  <AppShell.PageFooter status={situacao}>
    <Button href="/clientes" variant="secondary">Cancelar</Button>
    <Button onClick={salvarCliente} variant="primary">Salvar cliente</Button>
  </AppShell.PageFooter>
</AppShell.Page>`,
  },
];
