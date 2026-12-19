import { useState } from 'react';
import {
  Badge,
  Button,
  ButtonIcon,
  IconLink,
  IconSearch,
  InputText,
  type InputTextSize,
} from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';

const TAMANHOS = ['sm', 'md', 'lg'] as const;
const TIPOS = ['text', 'search', 'email', 'tel', 'url'] as const;

const playground = definirPlayground({
  inicial: {
    label: 'Nome do módulo',
    placeholder: '',
    hint: '',
    error: '',
    type: 'text',
    size: 'md',
    icon: false,
    maxLength: 0,
    showCharacterCount: false,
    required: false,
    disabled: false,
  },
  controles: [
    { tipo: 'texto', nome: 'label' },
    { tipo: 'texto', nome: 'placeholder' },
    { tipo: 'texto', nome: 'hint' },
    { tipo: 'texto', nome: 'error' },
    { tipo: 'opcoes', nome: 'type', opcoes: TIPOS },
    { tipo: 'opcoes', nome: 'size', opcoes: TAMANHOS },
    { tipo: 'booleano', nome: 'icon' },
    { tipo: 'numero', nome: 'maxLength', min: 0, max: 200 },
    { tipo: 'booleano', nome: 'showCharacterCount' },
    { tipo: 'booleano', nome: 'required' },
    { tipo: 'booleano', nome: 'disabled' },
  ],
  renderizar: (valores, registrar) => (
    <div style={{ width: '100%', maxWidth: 360 }}>
      <InputText
        disabled={valores.disabled}
        error={valores.error || undefined}
        hint={valores.hint || undefined}
        icon={valores.icon ? <IconSearch /> : undefined}
        label={valores.label || undefined}
        maxLength={valores.maxLength || undefined}
        onBlur={() => registrar('onBlur')}
        onChange={(evento) => registrar(`onChange: "${evento.currentTarget.value}"`)}
        onFocus={() => registrar('onFocus')}
        placeholder={valores.placeholder || undefined}
        required={valores.required}
        showCharacterCount={valores.showCharacterCount}
        size={valores.size as InputTextSize}
        type={valores.type}
      />
    </div>
  ),
  codigo: (valores) =>
    gerarJsx('InputText', [
      ['label', valores.label || undefined],
      ['type', valores.type, 'text'],
      ['icon', valores.icon ? expr('<IconSearch />') : undefined],
      ['placeholder', valores.placeholder || undefined],
      ['hint', valores.hint || undefined],
      ['error', valores.error || undefined],
      ['size', valores.size, 'md'],
      ['maxLength', valores.maxLength || undefined],
      ['showCharacterCount', valores.showCharacterCount, false],
      ['required', valores.required, false],
      ['disabled', valores.disabled, false],
      ['onChange', expr('mudar')],
    ]),
  verificar: (valores) => {
    const verificacoes: Verificacao[] = [
      valores.label.trim()
        ? { nivel: 'ok', titulo: 'Nome acessível', detalhe: `"${valores.label.trim()}", ligado ao campo pelo rótulo.` }
        : {
            nivel: 'falha',
            titulo: 'Sem nome acessível',
            detalhe:
              valores.icon || valores.placeholder
                ? 'Nem o ícone nem o placeholder nomeiam o campo. Dê um label.'
                : 'Sem label, nomeie o campo por aria-label ou aria-labelledby.',
          },
      {
        nivel: 'atencao',
        titulo: 'Contorno em repouso 1,33:1',
        detalhe:
          'Exceção aceita, registrada na conferência de contraste. No hover e no foco a borda chega a 3,03:1 e 5,57:1.',
      },
    ];

    if (valores.icon) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Ícone decorativo',
        detalhe: 'Fica fora da leitura; o nome continua no label.',
      });
    }

    if (valores.error.trim()) {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Erro anunciado',
        detalhe: 'aria-invalid, descrição do campo e role="alert" quando aparece. Ele substitui a ajuda.',
      });
    }

    if (valores.showCharacterCount && !valores.maxLength) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Contador sem limite',
        detalhe: 'Sem maxLength, mostra só o total.',
      });
    }

    if (valores.disabled) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Desabilitado',
        detalhe: 'Sai da tabulação e não vai no envio do formulário. Diga perto dele por quê.',
      });
    }

    return verificacoes;
  },
});

function BuscaComLimparECarregar() {
  const [termo, setTermo] = useState('Aurora');
  const [carregando, setCarregando] = useState(false);

  function buscar(texto: string) {
    setTermo(texto);
    setCarregando(texto.length > 0);
    window.setTimeout(() => setCarregando(false), 900);
  }

  return (
    <div style={{ width: '100%', maxWidth: 360 }}>
      <InputText
        clearable
        icon={<IconSearch />}
        label="Buscar clientes"
        loading={carregando}
        loadingLabel="Buscando clientes"
        onValueChange={buscar}
        type="search"
        value={termo}
      />
    </div>
  );
}

function EnderecoComAcoes() {
  return (
    <div style={{ width: '100%', maxWidth: 420 }}>
      <InputText
        aside={<Button variant="secondary">Verificar</Button>}
        defaultValue="exemplo.com.br/loja"
        end={<ButtonIcon icon={<IconLink />} label="Abrir endereço" size="sm" variant="ghost" />}
        error="O endereço não respondeu."
        label="Endereço da loja"
        labelAddon={<Badge>Opcional</Badge>}
      />
    </div>
  );
}

function EmailValidado() {
  const [email, setEmail] = useState('');
  const [saiu, setSaiu] = useState(false);
  const invalido = saiu && !/^\S+@\S+\.\S+$/.test(email);

  return (
    <div style={{ width: '100%' }}>
      <InputText
        autoComplete="email"
        error={invalido ? 'Informe um e-mail como nome@empresa.com.br.' : undefined}
        label="E-mail"
        onBlur={() => setSaiu(true)}
        onChange={(evento) => setEmail(evento.currentTarget.value)}
        required
        type="email"
        value={email}
      />
    </div>
  );
}

const CPF = '000.000.000-00';

/** Telefone com 8 ou 9 dígitos no número: a máscara é uma função porque o padrão muda com a quantidade. */
function formatarTelefone(texto: string) {
  const digitos = texto.replace(/\D/g, '').slice(0, 11);
  const fimDoCorpo = digitos.length > 10 ? 7 : 6;
  const corpo = digitos.slice(2, fimDoCorpo);
  const fim = digitos.slice(fimDoCorpo);

  if (!digitos) {
    return '';
  }

  return `(${digitos.slice(0, 2)}${digitos.length > 2 ? ') ' : ''}${corpo}${fim ? `-${fim}` : ''}`;
}

function MascaraDeCpf() {
  const [formatado, setFormatado] = useState('');
  const [cru, setCru] = useState('');

  return (
    <div style={{ width: '100%' }}>
      <InputText
        hint={`Formatado: "${formatado}" · cru: "${cru}"`}
        inputMode="numeric"
        label="CPF"
        mask={CPF}
        onRawValueChange={setCru}
        onValueChange={setFormatado}
      />
    </div>
  );
}

function MascaraDeTelefone() {
  return (
    <div style={{ width: '100%' }}>
      <InputText
        hint="A função recebe o texto e devolve o texto formatado."
        inputMode="tel"
        label="Telefone"
        mask={formatarTelefone}
      />
    </div>
  );
}

function MascaraControladaCrua() {
  const [cep, setCep] = useState('01310100');

  return (
    <div style={{ width: '100%' }}>
      <InputText
        hint={`O estado guarda o cru: "${cep}".`}
        inputMode="numeric"
        label="CEP"
        mask="00000-000"
        onRawValueChange={setCep}
        value={cep}
      />
    </div>
  );
}

const CODIGO_DAS_VARIANTES = `<InputText label='size="sm"' placeholder="Nome do módulo" size="sm" />
<InputText label='size="md"' placeholder="Nome do módulo" size="md" />
<InputText label='size="lg"' placeholder="Nome do módulo" size="lg" />

<InputText label='size="md", com icon' icon={<IconSearch />} placeholder="Pesquisar" size="md" type="search" />`;

function Variantes() {
  return (
    <Demonstracao codigo={CODIGO_DAS_VARIANTES}>
      <div className="demo-grid">
        {TAMANHOS.map((tamanho) => (
          <InputText key={tamanho} label={`size="${tamanho}"`} placeholder="Nome do módulo" size={tamanho} />
        ))}
        {TAMANHOS.map((tamanho) => (
          <InputText
            icon={<IconSearch />}
            key={tamanho}
            label={`size="${tamanho}", com icon`}
            placeholder="Pesquisar"
            size={tamanho}
            type="search"
          />
        ))}
      </div>
    </Demonstracao>
  );
}

function Modos() {
  return (
    <div className="stack">
      <div className="subsection">
        <h3>Estados</h3>
        <Demonstracao
          codigo={`<InputText label="Com ajuda" hint="Aparece no relatório mensal." />
<InputText label="Com erro" error="Campo obrigatório." />
<InputText label="Obrigatório" required />
<InputText label="Desabilitado" defaultValue="Somente leitura" disabled />`}
        >
          <div className="demo-grid">
            <InputText hint="Aparece no relatório mensal." label="Com ajuda" />
            <InputText error="Campo obrigatório." label="Com erro" />
            <InputText label="Obrigatório" required />
            <InputText defaultValue="Somente leitura" disabled label="Desabilitado" />
          </div>
        </Demonstracao>
      </div>
      <div className="subsection">
        <h3>Contador de caracteres</h3>
        <Demonstracao
          codigo={`<InputText label="Com limite" defaultValue="Texto inicial" maxLength={80} showCharacterCount />
<InputText label="Sem limite" defaultValue="Texto inicial" showCharacterCount />`}
        >
          <div className="demo-grid">
            <InputText defaultValue="Texto inicial" label="Com limite" maxLength={80} showCharacterCount />
            <InputText defaultValue="Texto inicial" label="Sem limite" showCharacterCount />
          </div>
        </Demonstracao>
        <p className="note">
          Conta em unidades UTF-16, a mesma medida do maxLength nativo: o número bate com o ponto em que o navegador
          corta, e um emoji conta 2. Controlado ou não, o contador acompanha o valor e volta ao inicial no reset do
          formulário.
        </p>
      </div>
      <div className="subsection">
        <h3>Número e dinheiro</h3>
        <p className="note">
          Sem <code>mask</code>, o InputText não formata valores. Para número, InputNumber; para dinheiro,
          InputCurrency.
        </p>
      </div>
    </div>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Limpar e carregar',
      descricao:
        'clearable mostra o botão de limpar só com texto e devolve o foco ao campo. loading põe o Spinner ao fim e anuncia o loadingLabel numa região de status oculta, sempre montada.',
      Previa: BuscaComLimparECarregar,
      codigo:
        '<InputText\n  label="Buscar clientes"\n  type="search"\n  icon={<IconSearch />}\n  clearable\n  loading={carregando}\n  loadingLabel="Buscando clientes"\n  value={termo}\n  onValueChange={buscar}\n/>',
    },
    {
      titulo: 'Ação ao fim, complemento e botão ao lado',
      descricao:
        'end põe um controle dentro da borda, depois da unit, e o invólucro assume a borda e o foco. labelAddon fica ao lado do rótulo, fora do nome; aside divide a linha com o campo, e o erro desce para baixo dos dois.',
      Previa: EnderecoComAcoes,
      codigo:
        '<InputText\n  label="Endereço da loja"\n  labelAddon={<Badge>Opcional</Badge>}\n  end={<ButtonIcon icon={<IconLink />} label="Abrir endereço" size="sm" variant="ghost" />}\n  aside={<Button variant="secondary">Verificar</Button>}\n  error={erro}\n/>',
    },
    {
      titulo: 'Busca com ícone',
      descricao: 'A lupa é decorativa e fica fora da leitura; o nome do campo continua no label.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <InputText icon={<IconSearch />} label="Buscar clientes" placeholder="Nome ou CNPJ" type="search" />
        </div>
      ),
      codigo:
        '<InputText\n  icon={<IconSearch />}\n  label="Buscar clientes"\n  placeholder="Nome ou CNPJ"\n  type="search"\n/>',
    },
    {
      titulo: 'Busca compacta numa barra',
      descricao: 'O tamanho sm, com ícone, para barras de filtro.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <InputText icon={<IconSearch />} label="Filtrar" placeholder="Pesquisar" size="sm" type="search" />
        </div>
      ),
      codigo:
        '<InputText\n  icon={<IconSearch />}\n  label="Filtrar"\n  placeholder="Pesquisar"\n  size="sm"\n  type="search"\n/>',
    },
    {
      titulo: 'Busca de destaque',
      descricao:
        'O tamanho lg, de 56px, para a busca principal de uma página. A sombra do cartão em volta é do produto, não do campo.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <InputText
            icon={<IconSearch />}
            label="Buscar na documentação"
            placeholder="O que você procura?"
            size="lg"
            type="search"
          />
        </div>
      ),
      codigo:
        '<InputText\n  icon={<IconSearch />}\n  label="Buscar na documentação"\n  placeholder="O que você procura?"\n  size="lg"\n  type="search"\n/>',
    },
    {
      titulo: 'Validação ao sair',
      descricao: 'Digite um e-mail incompleto e saia do campo: o erro aparece e é anunciado.',
      Previa: EmailValidado,
      codigo:
        '<InputText\n  label="E-mail"\n  type="email"\n  autoComplete="email"\n  required\n  value={email}\n  error={invalido ? \'Informe um e-mail como nome@empresa.com.br.\' : undefined}\n  onChange={(evento) => setEmail(evento.currentTarget.value)}\n  onBlur={() => setSaiu(true)}\n/>',
    },
    {
      titulo: 'Texto curto com limite',
      descricao: 'O contador mostra quanto resta e entra na descrição do campo.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <InputText label="Título do aviso" maxLength={60} showCharacterCount />
        </div>
      ),
      codigo: '<InputText label="Título do aviso" maxLength={60} showCharacterCount />',
    },
    {
      titulo: 'Máscara por padrão',
      descricao:
        'O padrão diz onde entra dígito (0), letra (a) ou letra ou dígito (*); o resto é literal. Digite, apague e cole no meio: o cursor fica onde estava. CPF é só exemplo, a biblioteca não traz máscara de domínio.',
      Previa: MascaraDeCpf,
      codigo: `const [formatado, setFormatado] = useState('');
const [cru, setCru] = useState('');

<InputText
  label="CPF"
  inputMode="numeric"
  mask="000.000.000-00"
  onValueChange={setFormatado} // "123.456.789-09"
  onRawValueChange={setCru} // "12345678909"
/>`,
    },
    {
      titulo: 'Máscara por função',
      descricao:
        'Quando o padrão muda com o que se digita, como o telefone com 8 ou 9 dígitos, a máscara é uma função do texto.',
      Previa: MascaraDeTelefone,
      codigo: `function formatarTelefone(texto: string) {
  const digitos = texto.replace(/\D/g, '').slice(0, 11);
  // (11) 98765-4321 ou (11) 8765-4321
}

<InputText label="Telefone" inputMode="tel" mask={formatarTelefone} />`,
    },
    {
      titulo: 'Valor cru no estado',
      descricao: 'O estado do produto guarda o cru e o campo o exibe formatado: o value também passa pela máscara.',
      Previa: MascaraControladaCrua,
      codigo: `const [cep, setCep] = useState('01310100');

<InputText
  label="CEP"
  inputMode="numeric"
  mask="00000-000"
  value={cep}
  onRawValueChange={setCep}
/>`,
    },
  ],
  Variantes,
  Modos,
  garantias: [
    {
      garantia: 'Toque',
      como: 'Com o dedo como ponteiro principal, a fonte passa a 16px, sem zoom de foco no iOS, e a altura a 44px.',
      teste: 'mobile.test.ts',
    },
    {
      garantia: 'Rótulo associado',
      como: (
        <>
          O <code>label</code> nomeia o <code>&lt;input&gt;</code> nativo.
        </>
      ),
      teste: 'InputText.test.tsx',
    },
    {
      garantia: 'Obrigatório',
      como: (
        <>
          <code>required</code> nativo; o asterisco fica fora do nome.
        </>
      ),
      teste: 'InputText.test.tsx',
    },
    {
      garantia: 'Ajuda e erro',
      como: (
        <>
          Ligados por <code>aria-describedby</code>; o erro marca <code>aria-invalid</code>.
        </>
      ),
      teste: 'InputText.test.tsx',
    },
    {
      garantia: 'Erro anunciado',
      como: (
        <>
          O erro que aparece depois sai com <code>role=&quot;alert&quot;</code>.
        </>
      ),
      teste: 'Field.test.tsx',
    },
    {
      garantia: 'Contador',
      como: (
        <>
          Entra na descrição do campo, sem <code>aria-live</code>.
        </>
      ),
      teste: 'InputText.test.tsx',
    },
    {
      garantia: 'Ícone decorativo',
      como: (
        <>
          Dentro de <code>aria-hidden</code>; o nome continua no label.
        </>
      ),
      teste: 'InputText.test.tsx',
    },
    {
      garantia: 'Limpar devolve o foco',
      como: (
        <>
          O botão de limpar tem nome próprio e devolve o foco ao <code>&lt;input&gt;</code>.
        </>
      ),
      teste: 'InputText.test.tsx',
    },
    {
      garantia: 'Carregamento anunciado',
      como: (
        <>
          Por uma região <code>role=&quot;status&quot;</code> sempre montada, sem <code>aria-busy</code> no campo.
        </>
      ),
      teste: 'InputText.test.tsx',
    },
  ],
  notaDaApi: 'Além destas, as propriedades nativas de <input>, exceto size, e o ref, que chega ao input.',
  api: [
    { nome: 'label', tipo: 'string', descricao: 'Rótulo do campo.' },
    { nome: 'hint', tipo: 'string', descricao: 'Ajuda abaixo do campo.' },
    { nome: 'error', tipo: 'string', descricao: 'Mensagem de erro: substitui a ajuda e marca o campo como inválido.' },
    { nome: 'icon', tipo: 'ReactNode', descricao: 'Ícone decorativo à frente do texto, como a lupa de uma busca.' },
    {
      nome: 'end',
      tipo: 'ReactNode',
      descricao:
        'Fenda ao fim, dentro da borda e depois da unit. Não é decorativa: aceita botão, que precisa do próprio nome.',
    },
    {
      nome: 'clearable',
      tipo: 'boolean',
      padrao: 'false',
      descricao: "Botão de limpar, só com texto: chama onValueChange('') e devolve o foco ao campo.",
    },
    { nome: 'clearLabel', tipo: 'string', padrao: "'Limpar'", descricao: 'Nome do botão de limpar.' },
    {
      nome: 'loading',
      tipo: 'boolean',
      descricao:
        'Spinner ao fim e anúncio numa região de status oculta. Passe false desde o início, para a região já existir.',
    },
    { nome: 'loadingLabel', tipo: 'string', padrao: "'Carregando'", descricao: 'Texto anunciado quando loading liga.' },
    { nome: 'labelAddon', tipo: 'ReactNode', descricao: 'Ao lado do rótulo e fora dele. Não entra no nome do campo.' },
    { nome: 'aside', tipo: 'ReactNode', descricao: 'Ao lado do campo, na mesma linha, fora da descrição.' },
    {
      nome: 'size',
      tipo: "'sm' | 'md' | 'lg'",
      padrao: "'md'",
      descricao: 'Altura do campo: 32, 36 ou 56px. O lg é o da busca de destaque.',
    },
    {
      nome: 'mask',
      tipo: 'InputMask',
      descricao:
        "InputMask é string | ((text: string) => string). Formata o que se digita ou cola. Padrão: 0 dígito, a letra, * letra ou dígito, o resto literal ('000.000.000-00'). Função: recebe o texto e devolve o formatado. value e defaultValue também passam por ela.",
    },
    {
      nome: 'onValueChange',
      tipo: '(value: string) => void',
      descricao: 'O texto a cada mudança, ao lado do onChange nativo. Com mask, o texto formatado.',
    },
    {
      nome: 'onRawValueChange',
      tipo: '(raw: string) => void',
      descricao:
        'Com mask, o texto sem a formatação: no padrão, só o que preencheu posições; na função, as letras e os dígitos do texto.',
    },
    {
      nome: 'showCharacterCount',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Mostra o contador, contra o maxLength quando houver.',
    },
    { nome: 'maxLength', tipo: 'number', descricao: 'Limite nativo de caracteres.' },
    { nome: 'required', tipo: 'boolean', padrao: 'false', descricao: 'Obrigatório nativo, com asterisco no rótulo.' },
    { nome: 'type', tipo: 'string', padrao: "'text'", descricao: 'Tipo nativo: text, search, email, tel, url.' },
  ],
};
