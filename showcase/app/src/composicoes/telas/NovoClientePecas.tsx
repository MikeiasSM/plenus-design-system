import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AnnotatedSection,
  AppShell,
  Button,
  Card,
  Grid,
  InputCurrency,
  InputText,
  Radio,
  RadioGroup,
  SaveStatus,
  Select,
  Switch,
  showToast,
} from '@plenustech/design-system';
import { CAMINHO_DAS_COMPOSICOES } from '../menu';
import { VENDEDORES } from '../dados';

export interface Cliente {
  bairro: string;
  bloquear: boolean;
  cargo: string;
  cep: string;
  cidade: string;
  contato: string;
  documento: string;
  email: string;
  limite: number | null;
  logradouro: string;
  numero: string;
  observacoes: string;
  prazo: string;
  razao: string;
  tabela: string;
  telefone: string;
  tipo: string;
  uf: string;
  vendedor: string;
}

const VAZIO: Cliente = {
  tipo: 'PJ',
  documento: '',
  razao: '',
  email: '',
  telefone: '',
  contato: '',
  cargo: '',
  cep: '',
  logradouro: '',
  numero: '',
  bairro: '',
  cidade: '',
  uf: 'BA',
  limite: null,
  prazo: '28 dias',
  tabela: 'Varejo',
  vendedor: VENDEDORES[0],
  bloquear: true,
  observacoes: '',
};

const opcoes = (valores: readonly string[]) => valores.map((valor) => ({ label: valor, value: valor }));

type Rascunho = { estado: 'vazio' } | { estado: 'salvando' } | { estado: 'salvo'; hora: string };

const horaAgora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function useFormularioDoCliente() {
  const [cliente, setCliente] = useState<Cliente>(VAZIO);
  const [rascunho, setRascunho] = useState<Rascunho>({ estado: 'vazio' });
  const [erroDaRazao, setErroDaRazao] = useState<string>();
  const esperaDoRascunho = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pessoaJuridica = cliente.tipo === 'PJ';

  useEffect(() => () => clearTimeout(esperaDoRascunho.current), []);

  function alterar(proximo: Cliente) {
    setCliente(proximo);
    setRascunho({ estado: 'salvando' });
    clearTimeout(esperaDoRascunho.current);
    esperaDoRascunho.current = setTimeout(() => setRascunho({ estado: 'salvo', hora: horaAgora() }), 600);
  }

  const texto = (campo: keyof Cliente) => ({
    onValueChange: (valor: string) => alterar({ ...cliente, [campo]: valor }),
    value: cliente[campo] as string,
  });

  function salvar() {
    if (!cliente.razao.trim()) {
      setErroDaRazao(`Informe ${pessoaJuridica ? 'a razão social' : 'o nome completo'}.`);
      return;
    }
    showToast({ title: 'Cliente salvo', description: `${cliente.razao} entrou na Base de clientes.`, tone: 'success' });
    setErroDaRazao(undefined);
    clearTimeout(esperaDoRascunho.current);
    setCliente(VAZIO);
    setRascunho({ estado: 'vazio' });
  }

  const situacao = {
    vazio: <SaveStatus>Nenhuma alteração ainda</SaveStatus>,
    salvando: <SaveStatus status="saving">Salvando rascunho…</SaveStatus>,
    salvo: rascunho.estado === 'salvo' && <SaveStatus status="saved">Rascunho salvo às {rascunho.hora}</SaveStatus>,
  }[rascunho.estado];

  return { alterar, cliente, erroDaRazao, pessoaJuridica, salvar, situacao, texto };
}

export type FormularioDoCliente = ReturnType<typeof useFormularioDoCliente>;

export function RodapeDoFormulario({ formulario }: { formulario: FormularioDoCliente }) {
  return (
    <AppShell.PageFooter status={formulario.situacao}>
      <Button href={`${CAMINHO_DAS_COMPOSICOES}/clientes-base`} variant="secondary">
        Cancelar
      </Button>
      <Button onClick={formulario.salvar} variant="primary">
        Salvar cliente
      </Button>
    </AppShell.PageFooter>
  );
}

interface SecaoProps {
  children: ReactNode;
  description: string;
  title: string;
}

export function SecaoDoFormulario({ children, description, title }: SecaoProps) {
  return (
    <AnnotatedSection description={description} title={title}>
      <Card>
        <Card.Body>
          <Grid columns={2} minColumnWidth={252}>
            {children}
          </Grid>
        </Card.Body>
      </Card>
    </AnnotatedSection>
  );
}

export function SecaoDeIdentificacao({ formulario }: { formulario: FormularioDoCliente }) {
  const { alterar, cliente, erroDaRazao, pessoaJuridica, texto } = formulario;

  return (
    <SecaoDoFormulario description="Como o cliente aparece nos pedidos e nas notas fiscais." title="Identificação">
      <RadioGroup
        label="Tipo de pessoa"
        onValueChange={(tipo) => alterar({ ...cliente, tipo })}
        orientation="horizontal"
        value={cliente.tipo}
      >
        <Radio label="Jurídica" value="PJ" />
        <Radio label="Física" value="PF" />
      </RadioGroup>
      <InputText inputMode="numeric" label={pessoaJuridica ? 'CNPJ' : 'CPF'} required {...texto('documento')} />
      <InputText
        error={erroDaRazao}
        label={pessoaJuridica ? 'Razão social' : 'Nome completo'}
        required
        {...texto('razao')}
      />
    </SecaoDoFormulario>
  );
}

export function SecaoDeContato({ formulario: { texto } }: { formulario: FormularioDoCliente }) {
  return (
    <SecaoDoFormulario description="Quem recebe orçamentos, boletos e avisos de entrega." title="Contato">
      <InputText label="E-mail" type="email" {...texto('email')} />
      <InputText inputMode="tel" label="Telefone" {...texto('telefone')} />
      <InputText label="Pessoa de contato" {...texto('contato')} />
      <InputText label="Cargo" {...texto('cargo')} />
    </SecaoDoFormulario>
  );
}

export function SecaoDeEndereco({ formulario: { alterar, cliente, texto } }: { formulario: FormularioDoCliente }) {
  return (
    <SecaoDoFormulario description="Usado na entrega e na emissão da nota fiscal." title="Endereço">
      <InputText inputMode="numeric" label="CEP" {...texto('cep')} />
      <InputText label="Logradouro" {...texto('logradouro')} />
      <InputText label="Número" {...texto('numero')} />
      <InputText label="Bairro" {...texto('bairro')} />
      <InputText label="Cidade" {...texto('cidade')} />
      <Select
        label="UF"
        onValueChange={(uf) => alterar({ ...cliente, uf })}
        options={opcoes(['BA', 'GO', 'MG', 'PR', 'SP'])}
        value={cliente.uf}
      />
    </SecaoDoFormulario>
  );
}

export function SecaoDeCondicoes({ formulario: { alterar, cliente } }: { formulario: FormularioDoCliente }) {
  return (
    <SecaoDoFormulario
      description="Limite, prazo e tabela de preço que valem para os próximos pedidos."
      title="Condições comerciais"
    >
      <InputCurrency
        label="Limite de crédito"
        onValueChange={(limite) => alterar({ ...cliente, limite })}
        value={cliente.limite}
      />
      <Select
        label="Prazo padrão"
        onValueChange={(prazo) => alterar({ ...cliente, prazo })}
        options={opcoes(['À vista', '14 dias', '28 dias', '28/56 dias'])}
        value={cliente.prazo}
      />
      <Select
        label="Tabela de preço"
        onValueChange={(tabela) => alterar({ ...cliente, tabela })}
        options={opcoes(['Varejo', 'Atacado', 'Frotista'])}
        value={cliente.tabela}
      />
      <Select
        label="Vendedor responsável"
        onValueChange={(vendedor) => alterar({ ...cliente, vendedor })}
        options={opcoes(VENDEDORES)}
        value={cliente.vendedor}
      />
      <Switch
        checked={cliente.bloquear}
        hint="Recomendado"
        label="Bloquear venda com atraso"
        onCheckedChange={(bloquear) => alterar({ ...cliente, bloquear })}
      />
    </SecaoDoFormulario>
  );
}
