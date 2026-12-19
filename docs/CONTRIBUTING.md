# Contribuindo

Este documento é para quem cria componentes ou tokens do design system. Quem usa o pacote parte do `README.md` e do `docs/COMPONENTS-CATALOG.md`.

Este documento descreve o processo para desenvolvimento, alteração e manutenção do Plenus Design System.

## 1. Antes de começar

Antes de implementar uma alteração, identifique se ela pertence ao Design System.

Pergunte:

- É um padrão compartilhado?
- Será utilizado por mais de uma aplicação?
- A API pode ser generalizada?
- Existe um componente ou token semelhante?
- A alteração introduz uma dependência desnecessária?

Evite incorporar regras específicas de produto.

Para trabalhar no repositório:

```bash
npm install
npm run dev:showcase      # Showcase com a biblioteca em desenvolvimento
npm test                  # suíte do Vitest
npm run build:pacote      # pacote em dist/
npm run check:pacote      # confere o pacote construído
npm run check:contraste   # mede o contraste dos tokens nos dois temas
npm run check:consumo     # instala o pacote em apps mínimos e confere o consumo real
```

A publicação repete os testes, o build, o `check:pacote` e o `check:contraste` antes de enviar o pacote ao npm. O `check:consumo` roda na máquina, com o Chrome instalado, depois do build.

## 2. Estrutura de um componente

Um componente normalmente deve seguir:

```text
Component/
├── Component.tsx
├── Component.module.css
├── Component.test.tsx
└── index.ts
```

Dependendo da complexidade, arquivos adicionais podem ser utilizados:

```text
Component/
├── Component.tsx
├── Component.module.css
├── Component.test.tsx
├── Component.types.ts
├── Component.state.ts
└── index.ts
```

O arquivo de estado deve ser utilizado apenas quando houver uma necessidade arquitetural clara.

## 3. Criando um componente

Antes de implementar:

- Verifique componentes existentes.
- Verifique tokens existentes.
- Verifique hooks existentes.
- Defina a responsabilidade do componente.
- Defina a API pública.
- Defina o comportamento acessível.
- Defina os estados visuais.
- Defina os testes necessários.

### Pesquisa de mercado e protótipo vivo

Componente novo, e variante nova que muda o desenho de um existente, começam por um levantamento de mercado entregue num artefato com protótipo vivo. Nada se implementa antes da aprovação desse artefato. Ele tem, nesta ordem:

1. **Papel e fronteira.** O que o componente responde, em uma frase, e como se distingue dos vizinhos do catálogo (por exemplo, `ChartGauge` contra `ChartRadial`, `ChartTimeline` contra `Timeline`).
2. **Protótipo vivo.** O componente desenhado com os tokens `--pl-*`, nos temas claro e escuro, com dados de exemplo fictícios. Um painel ao lado liga cada propriedade proposta, com o nome dela. Abaixo, o JSX das escolhas atuais e o que o leitor de tela ouve. A largura estreita também se testa ali.
3. **Cenários.** Usos reais com a mesma API, cada um com outra configuração, para mostrar a amplitude e os limites.
4. **Matriz de recursos.** Uma linha por recurso e uma coluna por referência de mercado (bibliotecas de gráficos, design systems, ferramentas de BI, conforme a peça). Marca-se só o que se conhece com razoável certeza. Cada recurso recebe um veredito com o motivo: **Entra** nesta versão, **Depois**, quando houver consumidor, ou **Fora** do componente.
5. **API proposta.** Propriedades, tipos e padrões, com os nomes que a família já usa.
6. **Acessibilidade e teclado.** Papel, nome, valor, ordem de foco, teclas, cor nunca sozinha e movimento reduzido.
7. **Decisões em aberto.** Perguntas objetivas ao mantenedor, cada uma com a recomendação.

Depois da aprovação, todo recurso marcado **Depois** vira item de roadmap, com a origem e o motivo, para não se perder. O que é **Fora** e marca uma fronteira entra no catálogo, junto com o componente.

### Redação dos textos do produto

Avisos de desenvolvimento, mensagens de erro, mensagens do `pl-verificar`, README, documentos do pacote, catálogo, changelog, issues e pull requests são redigidos como nota técnica: impessoais, formais, coesos e objetivos. Sem tratamento direto ao leitor ("você", imperativo dirigido a ele) e sem vocabulário casual. A mensagem diz o que aconteceu, o efeito e a alternativa: "Slider: controle sem nome acessível. O nome pode vir de `label`, `aria-label` ou `aria-labelledby`."

A biblioteca orienta e não obriga. O texto descreve o uso previsto, o que cada peça faz e o que não faz, e recomenda o melhor caminho; não impõe como o produto usa os componentes, porque limites de framework, de operação ou do próprio produto podem pedir outro caminho. Ferramentas da biblioteca não bloqueiam por padrão: tornar uma verificação bloqueante é escolha explícita do produto, como o `--strict` do `pl-verificar`. O que é requisito de funcionamento de uma peça, como o `aria-label` do `Dialog` sem título, é descrito como requisito dela, e não como norma de uso.

## 4. Estilos

Utilize CSS Modules:

```css
Component.module.css
```

Evite estilos globais específicos de componentes.

Utilize tokens para decisões visuais:

```css
.component {
  color: var(--pl-color-text);
  background: var(--pl-color-surface);
}
```

Evite:

```css
.component {
  color: #222;
  background: #fff;
}
```

## 5. Testes

Todo componente relevante deve possuir testes.

Os testes devem cobrir principalmente:

- Renderização.
- Interação.
- Estados.
- Eventos.
- Acessibilidade.
- Casos limites relevantes.

Quando um componente possui um State Motor, a lógica do motor deve possuir testes independentes da interface.

## 6. State Motor

Para componentes complexos, considere separar a lógica operacional:

```text
Component/
├── Component.tsx
├── Component.state.ts
├── Component.module.css
├── Component.test.tsx
└── index.ts
```

O State Motor:

- Não deve importar JSX.
- Não deve depender de CSS.
- Não deve depender da árvore visual.
- Deve poder ser testado isoladamente.
- Deve concentrar estado, transições e cálculos relacionados ao componente.

A extração não deve ser feita apenas por convenção. Componentes simples não precisam de State Motor.

## 7. Tokens

Antes de adicionar um valor visual, procure um token existente.

Se não existir um token adequado:

- Avalie se o valor representa uma decisão visual reutilizável.
- Se representar, proponha um novo token.
- Defina sua finalidade.
- Avalie impacto em temas.
- Atualize a documentação quando necessário.

Não crie tokens apenas para evitar um valor local que possui significado puramente técnico.

## 8. Utilitários de apresentação

Novos formatadores podem ser adicionados quando padronizam uma necessidade recorrente de apresentação.

Exemplos:

- `formatCurrency`
- `formatNumber`
- `formatPercent`
- `formatDate`
- `formatTime`

Esses utilitários não devem conter regras de negócio.

Evitar:

- `formatInvoiceStatus()`
- `calculateCommission()`
- `determineCustomerTier()`

Essas responsabilidades pertencem ao domínio da aplicação.

## 9. Showcase

Toda alteração visual relevante deve ser demonstrada no Showcase.

O Showcase deve apenas consumir o Design System.

Não adicionar:

- Componentes alternativos.
- Tokens locais.
- Correções específicas.
- CSS que deveria pertencer ao Design System.
- Regras de negócio do Design System.

Se algo precisa ser corrigido no Showcase porque o componente não suporta determinado comportamento, a alteração deve ser avaliada no Design System.

## 10. API pública

Novos componentes e funcionalidades públicas devem ser exportados pelo ponto de entrada oficial:

- `src/index.ts`

Não considere caminhos internos como parte da API pública.

### Convenções

Valem para todo componente novo e para toda mudança de contrato. Os componentes anteriores a elas migram numa versão menor, com os nomes antigos aceitos e marcados como obsoletos até a versão menor seguinte.

- Estado controlável vem no trio `x`, `defaultX` e `onXChange`: `value`, `open`, `hidden`, `expanded`, `selected`.
- Tom de estado usa um vocabulário só: `neutral`, `info`, `success`, `warning` e `danger`.
- Todo campo de formulário oferece os tamanhos `sm`, `md` e `lg`.
- O elemento raiz recebe as propriedades nativas e o `ref`, e soma a `className` do consumidor à própria.

## 11. Compatibilidade

Alterações em componentes públicos devem considerar:

- Compatibilidade de propriedades.
- Alterações de comportamento.
- Alterações visuais.
- Tokens utilizados.
- Temas.
- Acessibilidade.
- Consumidores existentes.

Alterações incompatíveis devem ser documentadas.

### Versão

O pacote segue o versionamento semântico. Incompatível é toda mudança que obriga o consumidor a alterar código, teste ou layout para manter o comportamento: propriedade removida, renomeada ou com outro tipo, interface que vira união de tipos, nome acessível, papel ARIA ou medida visual que muda.

O tipo de uma propriedade de entrada pode ser ampliado sem ser incompatível: aceitar mais valores, como um membro novo numa união de variantes ou tamanhos, ou `ReactNode` onde só se aceitava `string`, não obriga ninguém a mudar código. Estreitar o tipo de uma entrada, ou mudar o tipo do que o componente entrega (o argumento de um retorno de chamada, um valor exportado), é incompatível.

Correção de acessibilidade que muda a medida visual só onde ela reprovava, como um contraste abaixo do mínimo, é correção, e não incompatível. A entrada do `CHANGELOG.md` diz o que muda na tela.

Correção de acessibilidade que muda o papel ARIA ou o nome acessível só onde ele faltava ou estava errado, como um painel sem nome ou uma parada de Tab sem função, é correção, e não incompatível. A entrada do `CHANGELOG.md` diz o que muda para os testes do consumidor.

- Na série `0.x`, mudança incompatível sobe a versão menor (`0.2.5` → `0.3.0`). Correção e adição compatível sobem a correção.
- A partir da `1.0.0`, mudança incompatível sobe a versão maior, adição compatível sobe a menor e correção sobe a correção.
- Mudança incompatível nunca sai numa versão de correção. Se ela não puder esperar a próxima menor, a menor é antecipada.

### Changelog

Toda alteração percebida pelo consumidor entra no `CHANGELOG.md`, em `## [Não publicado]`, no mesmo commit da alteração. Ao subir a versão, essa seção ganha o número e a data.

As mudanças incompatíveis ficam no grupo **Incompatível**, cada uma com o que o consumidor precisa fazer. A publicação recusa a tag cuja versão não tem seção no `CHANGELOG.md` e a versão de correção que traz o grupo **Incompatível**.

### Roadmap

Cada versão menor tem um roadmap em `docs/roadmap/X.Y.0.md`, aberto quando a anterior é publicada. Ele enumera o que a versão pode levar, com a origem de cada item e se ele é incompatível, adição compatível ou decisão pendente. O que não é incompatível pode sair antes, numa versão de correção, e sai do roadmap ao ser publicado. O roadmap não é normativo: um item só entra com aprovação, e o que muda uma norma é sinalizado antes.

## 12. Checklist

Antes de abrir uma alteração:

- O componente pertence ao Design System.
- Não existe uma implementação equivalente.
- A API está definida.
- Tokens existentes foram reutilizados.
- Não existem estilos globais desnecessários.
- Acessibilidade foi considerada.
- Testes foram adicionados ou atualizados.
- O Showcase foi atualizado quando necessário.
- A API pública foi atualizada quando necessário.
- Não foram introduzidas regras de negócio de uma aplicação.

### Verificações automáticas

Todo pull request para a `main` passa pelo CI e só entra com o check `gate` verde. O `gate` reúne os jobs abaixo, que rodam em paralelo, e cada verificação tem um comando para rodar localmente.

| Job | O que confere | Comando local |
|---|---|---|
| `lint` | Formatação (Prettier), código (ESLint), CSS (Stylelint) e o showcase no `pl-verificar` | `npm run format:check`, `npm run lint`, `npm run lint:css` e `npm run check:showcase` |
| `tipos` | Tipos do repositório inteiro | `npx tsc -b` |
| `testes` | A suíte, no React atual e no mínimo declarado em `peerDependencies` | `npm test` |
| `pacote` | Build, conteúdo publicado, contraste dos tokens, orçamento de tamanho e API publicada | `npm run build:pacote`, `npm run check:pacote`, `npm run check:contraste` e `npm run check:publicacao` |
| `consumo` | O pacote instalado em Vite, em Next com Server Components e em CommonJS, com o axe no tema claro e no escuro | `npm run check:consumo`, depois do build |
| `changelog` | Mudança em `src/` fora de testes tem entrada em `## [Não publicado]` do `CHANGELOG.md`. O rótulo `sem-changelog` dispensa | `npm run check:changelog -- origin/main HEAD` |

- **Gancho de pre-commit.** Instalado com as dependências, aplica Prettier, ESLint e Stylelint aos arquivos preparados. O CI continua sendo a autoridade.
- **Formatação.** `npm run format` aplica a formatação. Markdown, CSS e arquivos gerados ficam fora dela.
- **Achados antigos.** Os achados anteriores à adoção do ESLint estão em `eslint-suppressions.json`. Achado novo bloqueia, no ESLint e no Stylelint. Quem corrige um achado suprimido tira a supressão no mesmo PR, com `npx eslint . --prune-suppressions`.
- **Avisos nos testes.** Um teste falha em `console.error` ou `console.warn` que ele não declarou. O aviso esperado se declara com `esperarAviso`, de `src/test/avisos.ts`.
- **Conformidade.** Todo componente exportado tem entrada em `src/test/conformidade/componentes.tsx`, que confere axe, `ref`, `className`, renderização no servidor e foco.
- **API publicada e orçamento.** Mudança intencional na API pública atualiza `scripts/exports.snapshot.txt`, com `node scripts/check-exports.mjs --atualizar`. Crescimento aceito de tamanho atualiza `scripts/orcamento.json`, com `node scripts/check-pacote.mjs --atualizar-orcamento`. As duas mudanças aparecem no diff do PR, para revisão.
- **Prévia do pacote.** Todo PR e todo push na `main` publicam no `pkg.pr.new` o mesmo pacote que o job `pacote` conferiu, e o PR recebe um comentário com o comando `npm i` que o instala. A prévia fica fora do `gate`: falha do serviço não bloqueia o merge. Mudança que o produto precisa validar antes da versão é testada por essa prévia.

## 13. Revisão

Alterações devem ser avaliadas considerando:

### Arquitetura

- A alteração respeita as dependências e limites do Design System?

### API

- A API é previsível e sustentável?

### Acessibilidade

- O comportamento funciona com teclado e tecnologias assistivas quando aplicável?

### Temas

- A alteração funciona nos temas suportados?

### Responsividade

- O comportamento é adequado às diferentes dimensões suportadas?

### Reutilização

- A abstração representa um padrão real ou apenas uma necessidade específica?

### Manutenção

- A implementação continuará compreensível para quem mantiver o componente no futuro?

## 14. Princípio de contribuição

Uma contribuição para o Design System deve aumentar a capacidade de reutilização do ecossistema sem aumentar desnecessariamente seu acoplamento.

```text
Padrão compartilhado
        ↓
Design System
        ↓
Showcase demonstra
        ↓
Aplicações consomem
```