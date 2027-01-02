import { useState, type ReactNode } from 'react';
import { Button, ButtonIcon, IconFilter, Splitter, type PanelSize } from '@plenustech/design-system';
import { gerarJsx } from '../estrutura/codigo';
import { definirPlayground, type Pagina } from '../estrutura/tipos';
import { Demonstracao } from '../estrutura/Demonstracao';

function Moldura({ altura = 220, children }: { altura?: number | 'auto'; children: ReactNode }) {
  return (
    <div
      style={{
        background: 'var(--pl-color-surface)',
        border: '1px solid var(--pl-color-border)',
        borderRadius: 'var(--pl-radius-md)',
        height: altura,
        minWidth: 0,
        overflow: 'hidden',
        width: '100%',
      }}
    >
      {children}
    </div>
  );
}

function Conteudo({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 'var(--pl-space-2)', padding: 'var(--pl-space-3)' }}>
      <strong>{titulo}</strong>
      {children}
    </div>
  );
}

function Navegacao() {
  return (
    <Conteudo titulo="Pastas">
      {['Rascunhos', 'Em análise', 'Aprovados', 'Publicados', 'Arquivados', 'Modelos', 'Lixeira'].map((nome) => (
        <Button key={nome} size="sm" style={{ justifyContent: 'flex-start' }} variant="ghost">
          {nome}
        </Button>
      ))}
    </Conteudo>
  );
}

interface DemoProps {
  aninhado: boolean;
  collapsedSize: number;
  collapsible: boolean;
  controlado: boolean;
  defaultSize: number;
  disabled: boolean;
  inspetor: boolean;
  maxSize: number;
  minSize: number;
  orientation: 'horizontal' | 'vertical';
  registrar: (evento: string) => void;
  resetOnDoubleClick: boolean;
  stackBelow: number;
  step: number;
  unidade: string;
  withHandle: boolean;
}

function Demo({ registrar, ...v }: DemoProps) {
  const vertical = v.orientation === 'vertical';
  const medida = (valor: number): PanelSize => (v.unidade === 'px' ? valor : `${valor}%`);
  const [salvo, setSalvo] = useState<PanelSize[]>([]);

  return (
    <div style={{ display: 'grid', gap: 'var(--pl-space-3)', width: '100%' }}>
      <Moldura altura={v.stackBelow ? 'auto' : 360}>
        <Splitter
          disabled={v.disabled}
          key={`${v.unidade}-${v.inspetor}-${v.orientation}-${v.defaultSize}`}
          orientation={v.orientation}
          resetOnDoubleClick={v.resetOnDoubleClick}
          sizes={v.controlado ? salvo : undefined}
          stackBelow={v.stackBelow || undefined}
          step={v.step}
          style={v.stackBelow ? { minHeight: 360 } : undefined}
          withHandle={v.withHandle}
          onSizesChange={(sizes) => {
            setSalvo(sizes);
            registrar(`onSizesChange(${JSON.stringify(sizes)})`);
          }}
          onSizesCommit={(sizes) => registrar(`onSizesCommit(${JSON.stringify(sizes)})`)}
        >
          <Splitter.Panel
            collapsedSize={v.collapsedSize}
            collapsible={v.collapsible}
            defaultSize={medida(v.defaultSize)}
            key="nav"
            label="navegação"
            maxSize={medida(v.maxSize)}
            minSize={medida(v.minSize)}
            onCollapsedChange={(recolhido) => registrar(`onCollapsedChange(${recolhido})`)}
          >
            <Navegacao />
          </Splitter.Panel>
          <Splitter.Panel key="meio" label="documento" minSize={vertical ? 80 : 120}>
            {v.aninhado ? (
              <Splitter disabled={v.disabled} orientation={vertical ? 'horizontal' : 'vertical'}>
                <Splitter.Panel label="editor" minSize={60}>
                  <Conteudo titulo="Documento">Painel aninhado.</Conteudo>
                </Splitter.Panel>
                <Splitter.Panel collapsible defaultSize="35%" label="registro" minSize={40}>
                  <Conteudo titulo="Registro">10:02 salvo. 10:05 conferido.</Conteudo>
                </Splitter.Panel>
              </Splitter>
            ) : (
              <Conteudo titulo="Documento">
                Arraste a divisória, ou dê foco a ela e use as setas, Home, End e Enter.
              </Conteudo>
            )}
          </Splitter.Panel>
          {v.inspetor && (
            <Splitter.Panel
              collapsible
              defaultSize={vertical ? '22%' : 150}
              key="detalhes"
              label="detalhes"
              minSize={vertical ? 40 : 90}
            >
              <Conteudo titulo="Detalhes">Recolhe com Enter.</Conteudo>
            </Splitter.Panel>
          )}
        </Splitter>
      </Moldura>
      {v.controlado && (
        <div style={{ alignItems: 'center', display: 'flex', flexWrap: 'wrap', gap: 'var(--pl-space-3)' }}>
          <code>{salvo.length ? JSON.stringify(salvo) : 'nada guardado'}</code>
          <Button size="sm" variant="secondary" onClick={() => setSalvo([])}>
            Descartar
          </Button>
        </div>
      )}
    </div>
  );
}

const playground = definirPlayground({
  inicial: {
    orientation: 'horizontal',
    disabled: false,
    withHandle: true,
    resetOnDoubleClick: true,
    step: 16,
    stackBelow: 0,
    controlado: true,
    unidade: '%',
    defaultSize: 28,
    minSize: 18,
    maxSize: 60,
    collapsible: true,
    collapsedSize: 0,
    inspetor: false,
    aninhado: false,
  },
  controles: [
    { tipo: 'opcoes', nome: 'orientation', opcoes: ['horizontal', 'vertical'] },
    { tipo: 'booleano', nome: 'disabled' },
    { tipo: 'booleano', nome: 'withHandle' },
    { tipo: 'booleano', nome: 'resetOnDoubleClick' },
    { tipo: 'numero', nome: 'step', min: 1, max: 100 },
    { tipo: 'numero', nome: 'stackBelow', min: 0, max: 900, passo: 50 },
    { tipo: 'booleano', nome: 'controlado' },
    { tipo: 'opcoes', nome: 'unidade', opcoes: ['%', 'px'] },
    { tipo: 'numero', nome: 'defaultSize', min: 0, max: 400 },
    { tipo: 'numero', nome: 'minSize', min: 0, max: 400 },
    { tipo: 'numero', nome: 'maxSize', min: 0, max: 600 },
    { tipo: 'booleano', nome: 'collapsible' },
    { tipo: 'numero', nome: 'collapsedSize', min: 0, max: 120 },
    { tipo: 'booleano', nome: 'inspetor' },
    { tipo: 'booleano', nome: 'aninhado' },
  ],
  renderizar: (valores, registrar) => (
    <Demo {...valores} orientation={valores.orientation as 'horizontal' | 'vertical'} registrar={registrar} />
  ),
  codigo: (valores) => {
    const medida = (valor: number) => (valores.unidade === 'px' ? valor : `${valor}%`);

    return gerarJsx(
      'Splitter',
      [
        ['orientation', valores.orientation, 'horizontal'],
        ['disabled', valores.disabled, false],
        ['withHandle', valores.withHandle, true],
        ['resetOnDoubleClick', valores.resetOnDoubleClick, true],
        ['step', valores.step, 16],
        ['stackBelow', valores.stackBelow || undefined],
      ],
      `<Splitter.Panel label="navegação" defaultSize=${JSON.stringify(medida(valores.defaultSize))} minSize=${JSON.stringify(medida(valores.minSize))} maxSize=${JSON.stringify(medida(valores.maxSize))}${valores.collapsible ? ' collapsible' : ''}>\n  …\n</Splitter.Panel>\n<Splitter.Panel label="documento">…</Splitter.Panel>`,
    );
  },
});

function Variantes() {
  return (
    <div className="stack">
      <div className="subsection">
        <h3>Lista e detalhe</h3>
        <Demonstracao
          codigo={`<Splitter>
  <Splitter.Panel label="lista" defaultSize={140} minSize={100} maxSize={220}>…</Splitter.Panel>
  <Splitter.Panel label="detalhe">…</Splitter.Panel>
</Splitter>`}
        >
          <Moldura>
            <Splitter>
              <Splitter.Panel defaultSize={140} label="lista" maxSize={220} minSize={100}>
                <Navegacao />
              </Splitter.Panel>
              <Splitter.Panel label="detalhe">
                <Conteudo titulo="Detalhe">140 px de lista; o detalhe fica com o resto.</Conteudo>
              </Splitter.Panel>
            </Splitter>
          </Moldura>
        </Demonstracao>
      </div>
      <div className="subsection">
        <h3>Editor e prévia</h3>
        <Demonstracao
          codigo={`<Splitter orientation="vertical">
  <Splitter.Panel label="editor" minSize={60}>…</Splitter.Panel>
  <Splitter.Panel label="prévia" defaultSize="40%" minSize={50} collapsible>…</Splitter.Panel>
</Splitter>`}
        >
          <Moldura altura={260}>
            <Splitter orientation="vertical">
              <Splitter.Panel label="editor" minSize={60}>
                <Conteudo titulo="Editor" />
              </Splitter.Panel>
              <Splitter.Panel collapsible defaultSize="40%" label="prévia" minSize={50}>
                <Conteudo titulo="Prévia" />
              </Splitter.Panel>
            </Splitter>
          </Moldura>
        </Demonstracao>
      </div>
    </div>
  );
}

function Modos() {
  return (
    <div className="stack">
      <div className="subsection">
        <h3>Trilho recolhido</h3>
        <Demonstracao
          codigo={`<Splitter>
  <Splitter.Panel label="ferramentas" defaultSize={48} minSize={120} collapsible collapsedSize={48}>…</Splitter.Panel>
  <Splitter.Panel label="quadro">…</Splitter.Panel>
</Splitter>`}
        >
          <Moldura>
            <Splitter>
              <Splitter.Panel collapsedSize={48} collapsible defaultSize={48} label="ferramentas" minSize={120}>
                <div style={{ padding: 'var(--pl-space-2)' }}>
                  <ButtonIcon icon={<IconFilter />} label="Filtros" variant="ghost" />
                </div>
              </Splitter.Panel>
              <Splitter.Panel label="quadro">
                <Conteudo titulo="Quadro">Enter na divisória expande.</Conteudo>
              </Splitter.Panel>
            </Splitter>
          </Moldura>
        </Demonstracao>
      </div>
      <div className="subsection">
        <h3>Contêiner estreito</h3>
        <Demonstracao
          codigo={`<Splitter stackBelow={5000}>
  <Splitter.Panel label="lista">…</Splitter.Panel>
  <Splitter.Panel label="detalhe">…</Splitter.Panel>
</Splitter>`}
        >
          <Moldura altura="auto">
            <Splitter stackBelow={5000}>
              <Splitter.Panel label="lista">
                <Conteudo titulo="Lista" />
              </Splitter.Panel>
              <Splitter.Panel label="detalhe">
                <Conteudo titulo="Detalhe" />
              </Splitter.Panel>
            </Splitter>
          </Moldura>
        </Demonstracao>
        <p className="note">
          Abaixo de <code>stackBelow</code>, os painéis passam a um abaixo do outro, sem divisórias. A medida é a do
          contêiner, não a da janela.
        </p>
      </div>
    </div>
  );
}

export const pagina: Pagina = {
  playground,
  Variantes,
  Modos,
  teclado: [
    { teclas: ['Tab'], acao: 'Leva o foco à divisória.' },
    {
      teclas: ['←', '→', '↑', '↓'],
      acao: 'Movem a divisória no eixo dela, até o mínimo e o máximo. Shift move 5 passos.',
    },
    { teclas: ['Home', 'End'], acao: 'Menor e maior tamanho do painel principal.' },
    { teclas: ['Enter'], acao: 'Recolhe e restaura o painel recolhível.' },
    { teclas: ['Esc'], acao: 'Durante o arrasto, volta ao tamanho do início.' },
  ],
  notaDaApi: (
    <>
      <code>Splitter</code> e <code>Splitter.Panel</code> recebem as propriedades nativas de <code>div</code>. Na
      vertical, o pai precisa de altura definida.
    </>
  ),
  api: [
    {
      nome: 'orientation',
      tipo: "'horizontal' | 'vertical'",
      padrao: "'horizontal'",
      descricao: 'Direção dos painéis.',
    },
    { nome: 'sizes / defaultSizes', tipo: 'PanelSize[]', descricao: 'Número (px) ou porcentagem, como "30%".' },
    { nome: 'onSizesChange', tipo: '(sizes: PanelSize[]) => void', descricao: 'Durante o arrasto e a cada tecla.' },
    { nome: 'onSizesCommit', tipo: '(sizes: PanelSize[]) => void', descricao: 'Ao soltar, por tecla ou duplo clique.' },
    { nome: 'step', tipo: 'number', padrao: '16', descricao: 'px por seta; Shift multiplica por 5.' },
    { nome: 'resetOnDoubleClick', tipo: 'boolean', padrao: 'true', descricao: 'Volta o par à proporção declarada.' },
    { nome: 'withHandle', tipo: 'boolean', padrao: 'true', descricao: 'Pega visível na divisória.' },
    { nome: 'disabled', tipo: 'boolean', padrao: 'false', descricao: 'Divisórias fora do Tab e sem arrasto.' },
    { nome: 'stackBelow', tipo: 'number', descricao: 'Abaixo desta largura do contêiner, empilha.' },
    { nome: 'Panel label', tipo: 'string', descricao: 'Obrigatória. Nomeia a divisória.' },
    { nome: 'Panel defaultSize', tipo: 'PanelSize', padrao: 'partes iguais', descricao: 'px fixo, ou % do que sobra.' },
    { nome: 'Panel minSize / maxSize', tipo: 'PanelSize', padrao: "0 / '100%'", descricao: '% do espaço total.' },
    {
      nome: 'Panel collapsible',
      tipo: 'boolean',
      padrao: 'false',
      descricao: 'Enter, ou arrasto além de metade do caminho até o mínimo.',
    },
    { nome: 'Panel collapsedSize', tipo: 'PanelSize', padrao: '0', descricao: 'Com 0, o conteúdo fica inert.' },
    { nome: 'Panel onCollapsedChange', tipo: '(collapsed: boolean) => void', descricao: 'Ao recolher e ao restaurar.' },
  ],
};
