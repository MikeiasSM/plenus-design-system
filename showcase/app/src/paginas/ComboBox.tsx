import { useEffect, useRef, useState } from 'react';
import { Button, ComboBox, IconFile, IconStructure, Select, type ComboBoxSize } from '@plenustech/design-system';
import { expr, gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina, type Verificacao } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';
import { ESTADOS, RESULTADOS_DO_ACERVO } from '../dadosDeExemplo';

const REGISTROS = Array.from({ length: 10000 }, (_, indice) => ({
  value: String(indice),
  label: 'Registro ' + String(indice + 1).padStart(5, '0'),
}));

const LIMITE_DA_CONSULTA = 50;

const TAMANHO_DA_PAGINA = 20;

const CINCO_MIL = REGISTROS.slice(0, 5000);

function EstadosComAplicar() {
  const [aplicados, setAplicados] = useState<readonly string[]>(['sp']);

  return (
    <div className="stack" style={{ width: '100%' }}>
      <ComboBox
        clearable
        confirmSelection
        label="Estados do relatório"
        onValueChange={setAplicados}
        options={ESTADOS}
        selectAll
        selectionMode="multiple"
        value={aplicados}
      />
      <p className="note">Aplicados: {aplicados.length ? aplicados.join(', ') : 'nenhum'}</p>
    </div>
  );
}

const playground = definirPlayground({
  inicial: {
    label: 'Estado',
    placeholder: 'Digite para filtrar',
    selectionMode: 'single',
    hint: '',
    error: '',
    emptyMessage: 'Nenhum resultado',
    size: 'md',
    buscaExterna: false,
    loading: false,
    required: false,
    disabled: false,
  },
  controles: [
    { tipo: 'texto', nome: 'label' },
    { tipo: 'texto', nome: 'placeholder' },
    { tipo: 'opcoes', nome: 'selectionMode', opcoes: ['single', 'multiple'] },
    { tipo: 'texto', nome: 'hint' },
    { tipo: 'texto', nome: 'error' },
    { tipo: 'texto', nome: 'emptyMessage' },
    { tipo: 'opcoes', nome: 'size', opcoes: ['sm', 'md', 'lg'] },
    { tipo: 'booleano', nome: 'buscaExterna' },
    { tipo: 'booleano', nome: 'loading' },
    { tipo: 'booleano', nome: 'required' },
    { tipo: 'booleano', nome: 'disabled' },
  ],
  renderizar: (valores, registrar) => {
    const comuns = {
      disabled: valores.disabled,
      emptyMessage: valores.emptyMessage,
      error: valores.error || undefined,
      hint: valores.hint || undefined,
      label: valores.label || undefined,
      loading: valores.loading,
      onSearch: valores.buscaExterna ? (termo: string) => registrar('onSearch: ' + JSON.stringify(termo)) : undefined,
      options: ESTADOS,
      placeholder: valores.placeholder || undefined,
      required: valores.required,
      size: valores.size as ComboBoxSize,
    };

    return (
      <div style={{ width: '100%' }}>
        {valores.selectionMode === 'multiple' ? (
          <ComboBox
            {...comuns}
            key="multiple"
            onValueChange={(escolhidos) => registrar('onValueChange: ' + JSON.stringify(escolhidos))}
            selectionMode="multiple"
          />
        ) : (
          <ComboBox
            {...comuns}
            key="single"
            onValueChange={(valor) => registrar('onValueChange: ' + JSON.stringify(valor))}
          />
        )}
      </div>
    );
  },
  codigo: (valores) =>
    gerarJsx('ComboBox', [
      ['label', valores.label || undefined],
      ['placeholder', valores.placeholder || undefined],
      ['selectionMode', valores.selectionMode, 'single'],
      ['options', expr('estados')],
      ['hint', valores.hint || undefined],
      ['error', valores.error || undefined],
      ['emptyMessage', valores.emptyMessage, 'Nenhum resultado'],
      ['size', valores.size, 'md'],
      ['onSearch', valores.buscaExterna ? expr('buscar') : undefined],
      ['loading', valores.loading, false],
      ['required', valores.required, false],
      ['disabled', valores.disabled, false],
      ['onValueChange', expr(valores.selectionMode === 'multiple' ? 'setEstados' : 'setEstado')],
    ]),
  verificar: (valores) => {
    const verificacoes: Verificacao[] = [
      valores.label.trim()
        ? { nivel: 'ok', titulo: 'Nome acessível', detalhe: `"${valores.label.trim()}", no rótulo do campo.` }
        : {
            nivel: 'falha',
            titulo: 'Sem rótulo',
            detalhe: 'O placeholder some ao digitar e não é rótulo. Use label, ou aria-label.',
          },
    ];

    if (valores.buscaExterna) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Busca externa',
        detalhe:
          'Com onSearch, o componente não filtra: digite e veja o termo nos eventos. As opções filtradas vêm do produto.',
      });
    }

    if (valores.loading && !valores.buscaExterna) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'loading sem onSearch',
        detalhe: 'O carregamento acompanha a busca externa. Com filtro local, não há o que esperar.',
      });
    }

    if (valores.selectionMode === 'multiple') {
      verificacoes.push({
        nivel: 'ok',
        titulo: 'Contagem anunciada',
        detalhe: 'O campo é descrito pelo total e pelos nomes escolhidos, mesmo quando só a primeira etiqueta cabe.',
      });
    }

    if (valores.error && valores.hint) {
      verificacoes.push({
        nivel: 'atencao',
        titulo: 'Ajuda escondida pelo erro',
        detalhe: 'Só uma mensagem aparece: com erro, a ajuda sai.',
      });
    }

    return verificacoes;
  },
});

function BuscaNoServidor() {
  const [opcoes, setOpcoes] = useState(REGISTROS.slice(0, LIMITE_DA_CONSULTA));
  const [carregando, setCarregando] = useState(false);
  const consulta = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(consulta.current), []);

  function buscar(termo: string) {
    clearTimeout(consulta.current);
    setCarregando(true);
    consulta.current = setTimeout(() => {
      const encontrados = REGISTROS.filter((registro) => registro.label.includes(termo));
      setOpcoes(encontrados.slice(0, LIMITE_DA_CONSULTA));
      setCarregando(false);
    }, 400);
  }

  return (
    <div style={{ width: '100%' }}>
      <ComboBox
        hint="Dez mil registros no servidor; cada consulta devolve até 50."
        label="Registro"
        loading={carregando}
        onSearch={buscar}
        options={opcoes}
        placeholder="Digite um número, como 0420"
      />
    </div>
  );
}

function encontrar(termo: string) {
  return termo ? REGISTROS.filter((registro) => registro.label.includes(termo)) : REGISTROS;
}

function PaginasSobDemanda() {
  const [termo, setTermo] = useState('');
  const [opcoes, setOpcoes] = useState(() => REGISTROS.slice(0, TAMANHO_DA_PAGINA));
  const [carregando, setCarregando] = useState(false);
  const consulta = useRef<ReturnType<typeof setTimeout>>(undefined);
  const total = encontrar(termo).length;

  useEffect(() => () => clearTimeout(consulta.current), []);

  function buscar(novoTermo: string) {
    clearTimeout(consulta.current);
    setTermo(novoTermo);
    setCarregando(true);
    consulta.current = setTimeout(() => {
      setOpcoes(encontrar(novoTermo).slice(0, TAMANHO_DA_PAGINA));
      setCarregando(false);
    }, 700);
  }

  function proximaPagina() {
    clearTimeout(consulta.current);
    consulta.current = setTimeout(() => {
      setOpcoes((atuais) => encontrar(termo).slice(0, atuais.length + TAMANHO_DA_PAGINA));
    }, 700);
  }

  return (
    <div className="stack" style={{ width: '100%' }}>
      <ComboBox
        hasMore={opcoes.length < total}
        label="Registro"
        loading={carregando}
        onLoadMore={proximaPagina}
        onSearch={buscar}
        options={opcoes}
        placeholder="Digite um número, como 042"
      />
      <p className="note">
        {opcoes.length} de {total} carregados
      </p>
    </div>
  );
}

function AberturaControlada() {
  const [aberto, setAberto] = useState(false);

  return (
    <div className="stack" style={{ width: '100%' }}>
      <Button onClick={() => setAberto(!aberto)} variant="secondary">
        {aberto ? 'Fechar a lista' : 'Abrir a lista'}
      </Button>
      <ComboBox label="Estado" onOpenChange={setAberto} open={aberto} options={ESTADOS} />
      <p className="note">open: {String(aberto)}</p>
    </div>
  );
}

const CODIGO_DAS_VARIANTES = `<ComboBox label="Médio" placeholder="Digite para filtrar" options={estados} />
<ComboBox label="Pequeno" size="sm" placeholder="Digite para filtrar" options={estados} />
<ComboBox label="Com valor" defaultValue="sp" options={estados} />
<ComboBox label="Múltipla" selectionMode="multiple" defaultValue={['sp', 'rj', 'mg']} options={estados} />
<ComboBox label="Com erro" error="Informe o estado." options={estados} />
<ComboBox label="Desabilitado" defaultValue="sp" disabled options={estados} />`;

function Variantes() {
  return (
    <Demonstracao codigo={CODIGO_DAS_VARIANTES}>
      <div className="demo-grid">
        <ComboBox label="Médio" options={ESTADOS} placeholder="Digite para filtrar" />
        <ComboBox label="Pequeno" options={ESTADOS} placeholder="Digite para filtrar" size="sm" />
        <ComboBox defaultValue="sp" label="Com valor" options={ESTADOS} />
        <ComboBox defaultValue={['sp', 'rj', 'mg']} label="Múltipla" options={ESTADOS} selectionMode="multiple" />
        <ComboBox error="Informe o estado." label="Com erro" options={ESTADOS} />
        <ComboBox defaultValue="sp" disabled label="Desabilitado" options={ESTADOS} />
      </div>
    </Demonstracao>
  );
}

function Modos() {
  return (
    <dl className="modes">
      <dt>
        <code>selectionMode</code>
      </dt>
      <dd>
        <code>single</code> preenche o campo com o texto da escolha e fecha a lista. <code>multiple</code> mantém a
        lista aberta, mostra as escolhas em etiquetas e usa o campo só para a busca. Os tipos de <code>value</code> e{' '}
        <code>onValueChange</code> acompanham o modo: <code>string</code> ou <code>string[]</code>.
      </dd>
      <dt>Etiquetas</dt>
      <dd>
        Todas aparecem enquanto cabem; quando transbordam, a primeira e a contagem das demais. As etiquetas não entram
        na tabulação, e <code>Backspace</code> no campo vazio remove a última.
      </dd>
      <dt>Filtro local</dt>
      <dd>
        Sem <code>onSearch</code>, a lista filtra pelo texto em qualquer posição, ignorando caixa e acento: "sao"
        encontra São Paulo. Sem correspondência, mostra <code>emptyMessage</code> em vez de sumir.
      </dd>
      <dt>Busca externa</dt>
      <dd>
        Com <code>onSearch</code>, o componente avisa o termo e não filtra; o produto devolve as opções e sinaliza a
        espera com <code>loading</code>. É o caminho para listas grandes, como os dez mil registros do exemplo.
      </dd>
      <dt>Espera e páginas</dt>
      <dd>
        <code>loading</code> troca as opções por uma linha "Carregando", anunciada uma vez, e a lista fica com{' '}
        <code>aria-busy</code>. Com <code>onLoadMore</code> e <code>hasMore</code>, chegar a três opções do fim, ou
        descer da última pela seta, pede a próxima página uma vez; "Carregando mais" aparece no rodapé sem tirar o foco
        nem mover a rolagem, e a contagem é anunciada quando a página chega.
      </dd>
      <dt>Listas longas</dt>
      <dd>
        Acima de 200 opções, só as linhas visíveis vão ao DOM, sem propriedade a ligar. Cada opção leva{' '}
        <code>aria-setsize</code> e <code>aria-posinset</code>, e o leitor de tela diz a posição no total.
      </dd>
      <dt>Saída do campo</dt>
      <dd>Perder o foco no meio de uma busca a desfaz: o texto volta a dizer o que está escolhido.</dd>
      <dt>
        <code>name</code>
      </dt>
      <dd>Leva ao formulário um valor por escolha, volta ao inicial no reset e não é enviado desabilitado.</dd>
    </dl>
  );
}

export const pagina: Pagina = {
  playground,
  exemplos: [
    {
      titulo: 'Escolha simples com filtro',
      descricao: 'Digite "sao" ou "goias": o filtro ignora caixa e acento.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ComboBox label="Estado" options={ESTADOS} placeholder="Digite para filtrar" />
        </div>
      ),
      codigo:
        '<ComboBox\n  label="Estado"\n  placeholder="Digite para filtrar"\n  options={estados}\n  onValueChange={setEstado}\n/>',
    },
    {
      titulo: 'Abertura controlada',
      descricao:
        'O produto abre e fecha a lista por open. Digitar, setas, clique, Escape, Tab, clique fora, rolagem e escolha pedem a mudança por onOpenChange; o foco fica no campo.',
      Previa: AberturaControlada,
      codigo:
        'const [aberto, setAberto] = useState(false);\n\n<ComboBox label="Estado" options={estados} open={aberto} onOpenChange={setAberto} />',
    },
    {
      titulo: 'Escolha múltipla',
      descricao: 'A lista fica aberta a cada escolha. Backspace no campo vazio remove a última.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ComboBox
            defaultValue={['sp', 'rj', 'mg']}
            label="Estados atendidos"
            options={ESTADOS}
            placeholder="Digite para filtrar"
            selectionMode="multiple"
          />
        </div>
      ),
      codigo:
        '<ComboBox\n  label="Estados atendidos"\n  placeholder="Digite para filtrar"\n  selectionMode="multiple"\n  options={estados}\n  defaultValue={[\'sp\', \'rj\', \'mg\']}\n  onValueChange={setEstados}\n/>',
    },
    {
      titulo: 'Selecionar todos, limpar e aplicar',
      descricao:
        'Na escolha múltipla, o rodapé do painel marca os itens do resultado, limpa e só valida ao aplicar. Cancelar, Escape ou sair do campo descartam o rascunho. Tab leva do campo aos botões.',
      Previa: EstadosComAplicar,
      codigo:
        '<ComboBox\n  label="Estados do relatório"\n  selectionMode="multiple"\n  options={estados}\n  selectAll\n  clearable\n  confirmSelection\n  value={aplicados}\n  onValueChange={setAplicados}\n  labels={{ apply: \'Aplicar\', cancel: \'Cancelar\' }}\n/>',
    },
    {
      titulo: 'Opção composta e grupos',
      descricao: 'Segunda linha, ícone e grupo. O nome da opção é o rótulo; a segunda linha é a descrição dela.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ComboBox
            label="Buscar no acervo"
            options={RESULTADOS_DO_ACERVO.map((resultado) => ({
              ...resultado,
              icon: resultado.group === 'Coleções' ? <IconStructure /> : <IconFile />,
            }))}
            placeholder="Digite para filtrar"
          />
        </div>
      ),
      codigo:
        "<ComboBox\n  label=\"Buscar no acervo\"\n  options={[\n    { value: 'guia', label: 'Guia de integração', description: 'Faturamento', group: 'Documentos', icon: <IconFile /> },\n    { value: 'faturamento', label: 'Faturamento', description: '12 documentos', group: 'Coleções', icon: <IconStructure /> },\n  ]}\n/>",
    },
    {
      titulo: 'Busca no servidor',
      descricao: 'Dez mil registros: o produto consulta a cada termo e o campo anuncia a espera.',
      Previa: BuscaNoServidor,
      codigo:
        'function buscar(termo: string) {\n  setCarregando(true);\n  consultar(termo).then((encontrados) => {\n    setOpcoes(encontrados);\n    setCarregando(false);\n  });\n}\n\n<ComboBox\n  label="Registro"\n  options={opcoes}\n  onSearch={buscar}\n  loading={carregando}\n/>',
    },
    {
      titulo: 'Páginas sob demanda',
      descricao:
        'Páginas de 20. Digite para ver o Carregando no lugar da lista; role até perto do fim, ou desça da última opção pela seta, para pedir a próxima. A contagem é anunciada quando a página chega.',
      Previa: PaginasSobDemanda,
      codigo:
        'function buscar(termo: string) {\n  setCarregando(true);\n  consultar(termo, 0).then((pagina) => {\n    setOpcoes(pagina.itens);\n    setTotal(pagina.total);\n    setCarregando(false);\n  });\n}\n\nfunction proximaPagina() {\n  consultar(termo, opcoes.length).then((pagina) => setOpcoes([...opcoes, ...pagina.itens]));\n}\n\n<ComboBox\n  label="Registro"\n  options={opcoes}\n  onSearch={buscar}\n  loading={carregando}\n  onLoadMore={proximaPagina}\n  hasMore={opcoes.length < total}\n/>',
    },
    {
      titulo: 'Cinco mil opções',
      descricao:
        'Sem propriedade a ligar: acima de 200 opções, só as linhas visíveis são desenhadas, e cada uma diz a posição no total.',
      Previa: () => (
        <div style={{ width: '100%' }}>
          <ComboBox label="Registro" options={CINCO_MIL} placeholder="Digite para filtrar" />
        </div>
      ),
      codigo:
        '// 5.000 opções: a lista desenha só as visíveis\n<ComboBox label="Registro" options={registros} placeholder="Digite para filtrar" />',
    },
  ],
  faca: {
    Previa: () => (
      <div style={{ width: '100%' }}>
        <ComboBox label="Estado" options={ESTADOS} placeholder="Digite para filtrar" />
      </div>
    ),
    texto: 'ComboBox quando a lista é longa, precisa de busca ou admite mais de uma escolha.',
    codigo: `<ComboBox
  label="Estado"
  placeholder="Digite para filtrar"
  options={estados}
/>`,
  },
  evite: {
    Previa: () => (
      <div className="stack" style={{ width: '100%' }}>
        <ComboBox
          label="Status"
          options={[
            { label: 'Ativo', value: 'ativo' },
            { label: 'Inativo', value: 'inativo' },
          ]}
        />
        <Select
          label="Status"
          options={[
            { label: 'Ativo', value: 'ativo' },
            { label: 'Inativo', value: 'inativo' },
          ]}
        />
      </div>
    ),
    texto: 'Busca para duas opções. Escolha única numa lista curta é o Select, como o de baixo: escolha pelo papel.',
    codigo: `<ComboBox
  label="Status"
  options={[
    { label: 'Ativo', value: 'ativo' },
    { label: 'Inativo', value: 'inativo' },
  ]}
/>
<Select
  label="Status"
  options={[
    { label: 'Ativo', value: 'ativo' },
    { label: 'Inativo', value: 'inativo' },
  ]}
/>`,
  },
  Variantes,
  Modos,
  teclado: [
    { teclas: ['↓'], acao: 'Com a lista fechada, abre e ativa a primeira opção.' },
    { teclas: ['↑', '↓'], acao: 'Opção anterior ou seguinte, com o foco sempre no campo.' },
    {
      teclas: ['↓'],
      acao: 'Na última opção, com onLoadMore e hasMore, pede a próxima página; a opção ativa continua a mesma.',
    },
    { teclas: ['Enter'], acao: 'Escolhe a opção ativa. Na escolha simples, fecha a lista.' },
    { teclas: ['Escape'], acao: 'Fecha a lista e desfaz a busca.' },
    { teclas: ['Backspace'], acao: 'Na escolha múltipla, com o campo vazio, remove a última escolha.' },
    { teclas: ['Home', 'End', 'Espaço'], acao: 'Editam o texto do campo, e não a lista.' },
  ],
  garantias: [
    {
      garantia: 'Autocompletar por lista',
      como: (
        <>
          Campo com <code>role="combobox"</code>, <code>aria-autocomplete="list"</code> e <code>aria-expanded</code>.
        </>
      ),
      teste: 'ComboBox.test.tsx',
    },
    {
      garantia: 'Opção ativa',
      como: (
        <>
          O foco fica no campo, e a opção ativa em <code>aria-activedescendant</code>.
        </>
      ),
      teste: 'ComboBox.test.tsx',
    },
    {
      garantia: 'Lista vazia',
      como: 'Sem correspondência, a mensagem de vazio aparece no painel.',
      teste: 'ComboBox.test.tsx',
    },
    {
      garantia: 'Carregamento',
      como: (
        <>
          <code>aria-busy</code> na lista, a linha de espera no lugar das opções e o anúncio numa região de status.
        </>
      ),
      teste: 'carregando.test.tsx',
    },
    {
      garantia: 'Páginas',
      como: 'A próxima página é pedida uma vez, sem tirar o foco nem mover a rolagem, e a contagem é anunciada ao chegar.',
      teste: 'carregando.test.tsx',
    },
    {
      garantia: 'Lista longa',
      como: (
        <>
          Acima de 200 opções, só as visíveis no DOM, com <code>aria-setsize</code> e <code>aria-posinset</code>.
        </>
      ),
      teste: 'carregando.test.tsx',
    },
    {
      garantia: 'Total das escolhas',
      como: 'Na escolha múltipla, o campo é descrito pela contagem e pelos nomes escolhidos.',
      teste: 'ComboBox.test.tsx',
    },
    {
      garantia: 'Campo de formulário',
      como: 'Rótulo, descrição e erro pelo Field; valor, reset e desabilitado no envio.',
      teste: 'formulario.test.tsx',
    },
  ],
  notaDaApi: (
    <>
      As demais propriedades nativas de <code>&lt;input&gt;</code> e o ref vão ao campo de texto, que é o controle. Na
      escolha múltipla, <code>value</code>, <code>defaultValue</code> e <code>onValueChange</code> trabalham com{' '}
      <code>string[]</code>.
    </>
  ),
  api: [
    { nome: 'labelAddon', tipo: 'ReactNode', descricao: 'Ao lado do rótulo e fora dele. Não entra no nome do campo.' },
    { nome: 'aside', tipo: 'ReactNode', descricao: 'Ao lado do campo, na mesma linha, fora da descrição.' },
    {
      nome: 'portalContainer',
      tipo: 'HTMLElement | null',
      descricao:
        'Elemento que recebe o overlay, para herdar o tema da subárvore. Vale sobre o PortalProvider; sem ele e sem o provider, o document.body.',
    },
    {
      nome: 'options',
      tipo: 'readonly ComboBoxOption[]',
      descricao: (
        <>
          Cada opção: <code>label</code>, <code>value</code>, <code>disabled</code>, <code>description</code>,{' '}
          <code>icon</code> e <code>group</code>.
        </>
      ),
    },
    {
      nome: 'options[].description',
      tipo: 'string',
      descricao: 'Segunda linha, ligada como descrição acessível. A busca local procura só no rótulo.',
    },
    { nome: 'options[].icon', tipo: 'ReactNode', descricao: 'Decorativo, à frente do rótulo.' },
    {
      nome: 'options[].group',
      tipo: 'string',
      descricao: 'Título do grupo. As opções seguidas de um mesmo grupo aparecem juntas, sob ele.',
    },
    {
      nome: 'selectionMode',
      tipo: "'single' | 'multiple'",
      padrao: "'single'",
      descricao: 'Escolha simples ou múltipla.',
    },
    {
      nome: 'selectAll',
      tipo: 'boolean',
      padrao: 'false',
      descricao:
        'Só no modo múltiplo. Botão que marca os itens habilitados do resultado da busca, sem desmarcar o resto.',
    },
    {
      nome: 'clearable',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Só no modo múltiplo. Botão que desmarca tudo, inclusive o que a busca esconde.',
    },
    {
      nome: 'confirmSelection',
      tipo: 'boolean',
      padrao: 'false',
      descricao:
        'Só no modo múltiplo. A marcação é rascunho: onValueChange é chamado uma vez, em Aplicar. Cancelar, Escape e sair do campo descartam.',
    },
    {
      nome: 'labels',
      tipo: 'Partial<ComboBoxLabels>',
      descricao:
        "ComboBoxLabels é { selectAll, clear, apply, cancel, loading, loadingMore, results }; results é (count: number) => string, os demais string. Textos do painel, nos dois modos. Padrões: 'Selecionar todos', 'Limpar', 'Aplicar', 'Cancelar', 'Carregando', 'Carregando mais' e '20 resultados'.",
    },
    { nome: 'value', tipo: 'string | string[]', descricao: 'Chave ou chaves escolhidas, no modo controlado.' },
    { nome: 'defaultValue', tipo: 'string | string[]', descricao: 'Escolha inicial, no modo não controlado.' },
    {
      nome: 'onValueChange',
      tipo: '(value: string) => void | (values: string[]) => void',
      descricao: 'Avisa a escolha, conforme o modo.',
    },
    { nome: 'open', tipo: 'boolean', descricao: 'Abre ou fecha a lista, no modo controlado.' },
    {
      nome: 'defaultOpen',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Lista aberta de início, no modo não controlado.',
    },
    {
      nome: 'onOpenChange',
      tipo: '(open: boolean) => void',
      descricao:
        'Avisa cada abertura e fechamento, por qualquer via; no modo controlado, só muda se o produto atualizar open.',
    },
    {
      nome: 'onSearch',
      tipo: '(term: string) => void',
      descricao: 'Busca externa: avisa o termo e desliga o filtro local.',
    },
    {
      nome: 'loading',
      tipo: 'boolean',
      padrao: 'false',
      descricao:
        'Espera da busca externa: a linha "Carregando" toma o lugar das opções, anunciada uma vez, e a lista fica com aria-busy. Ao chegar, a contagem é anunciada.',
    },
    {
      nome: 'onLoadMore',
      tipo: '() => void',
      descricao:
        'Pede a próxima página quando a rolagem chega a três opções do fim ou a seta desce da última. Uma vez por página: o pedido vale até as opções mudarem de tamanho.',
    },
    {
      nome: 'hasMore',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Há mais páginas. Sem ele, onLoadMore não é chamado.',
    },
    {
      nome: 'emptyMessage',
      tipo: 'string',
      padrao: "'Nenhum resultado'",
      descricao: 'Mensagem da lista sem correspondência.',
    },
    { nome: 'label', tipo: 'string', descricao: 'Rótulo do campo.' },
    { nome: 'placeholder', tipo: 'string', descricao: 'Texto do campo vazio.' },
    { nome: 'hint', tipo: 'string', descricao: 'Ajuda abaixo do campo.' },
    { nome: 'error', tipo: 'string', descricao: 'Mensagem de erro; substitui a ajuda.' },
    { nome: 'required', tipo: 'boolean', padrao: 'false', descricao: 'Marca o rótulo e barra o envio vazio.' },
    { nome: 'disabled', tipo: 'boolean', padrao: 'false', descricao: 'Desabilita o campo.' },
    { nome: 'size', tipo: "'sm' | 'md' | 'lg'", padrao: "'md'", descricao: 'Altura do campo: 32, 36 ou 56px.' },
    { nome: 'name', tipo: 'string', descricao: 'Nome do campo no formulário.' },
  ],
};
