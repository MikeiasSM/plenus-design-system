# Tokens

Este documento é para quem cria componentes ou tokens do design system. Quem usa o pacote parte do `README.md` e do `docs/COMPONENTS-CATALOG.md`.

Os tokens são a fonte oficial da linguagem visual do Plenus Design System.

Eles transformam decisões visuais em valores reutilizáveis e permitem que componentes compartilhem a mesma base visual.

## Referências especializadas

Para especificações detalhadas, consulte:

- [TOKENS-REFERENCE-COLORS.md](TOKENS-REFERENCE-COLORS.md) — identidades de marca, escalas tonais, neutros, estados funcionais e temas de cor.
- [TOKENS-REFERENCE-TYPOGRAPHY.md](TOKENS-REFERENCE-TYPOGRAPHY.md) — famílias tipográficas, pesos, escala, papéis e regras de uso.

## 1. Hierarquia

A arquitetura de tokens segue:

```text
Tokens primitivos
       │
       ▼
Tokens semânticos
       │
       ▼
Temas
       │
       ▼
Componentes
```

## 2. Tokens primitivos

Tokens primitivos representam valores fundamentais.

Exemplos:

- Cores
- Espaçamentos
- Tipografia
- Raios
- Elevação
- Motion
- Breakpoints

Exemplo conceitual:

```ts
export const cores = {
  azul500: '#...',
  cinza900: '#...',
};

export const espacamentos = {
  xs: '...',
  sm: '...',
  md: '...',
};
```

Tokens primitivos não devem carregar significado específico de componente.

Evitar:

```ts
corBotaoPrincipal
```

como token primitivo.

Preferir:

```ts
azul500
```

e definir o significado posteriormente por meio de um token semântico.

## 3. Tokens semânticos

Tokens semânticos representam o papel de um valor.

Exemplos:

- `--pl-color-text`
- `--pl-color-text-secondary`
- `--pl-color-surface`
- `--pl-color-surface-muted`
- `--pl-color-border`
- `--pl-color-border-subtle`
- `--pl-color-primary`
- `--pl-color-primary-hover`
- `--pl-color-danger`
- `--pl-color-success`

Um token semântico pode apontar para diferentes valores primitivos dependendo do tema.

`--pl-color-border-subtle` é a divisória interna, um degrau abaixo de `--pl-color-border`: `#f1f1f1` no claro e `#25282c` no escuro. É decorativa, sem mínimo de contraste (o laudo `check:contraste` a mede só para registro), e quase não se distingue de `--pl-color-surface-muted` no claro. Nenhum componente a usa: o contorno externo segue em `--pl-color-border`, e o de controle, em `--pl-control-border`.

## 4. Temas

Temas alteram os valores semânticos sem exigir alterações nos componentes.

Exemplo:

```css
:root {
  --pl-color-surface: var(--pl-neutral-white);
  --pl-color-text: var(--pl-neutral-graphite);
}

[data-theme='dark'] {
  --pl-color-surface: #1B1D20;
  --pl-color-text: #E9EAEB;
}
```

O componente utiliza:

```css
color: var(--pl-color-text);
background: var(--pl-color-surface);
```

e não precisa conhecer a implementação do tema.

### Escopo do tema

O tema vale por subárvore, como a paleta:

- `data-theme="dark"` e `data-theme="light"` em qualquer elemento aplicam o tema àquele elemento e a tudo o que ele contém: um painel escuro numa página clara, ou o inverso.
- Sem `data-theme` em lugar nenhum, o tema segue `prefers-color-scheme` do sistema. `data-theme="light"` força o claro mesmo com o sistema escuro.
- `color-scheme` acompanha o tema no mesmo escopo, e os controles nativos e as barras de rolagem o seguem.
- Uma variável CSS derivada de outra, seja por `var()` ou por `color-mix`, é calculada onde é declarada e não se recalcula nos descendentes. Por isso o token derivado de cor é declarado também no seletor de cada escopo de tema (`:root, [data-theme]`) e de paleta (`[data-palette]`). Onde a escolha depende do tema e da paleta ao mesmo tempo, como a cor primária, o valor usa `light-dark()`, que se resolve pelo `color-scheme` de quem usa o token.
- Pela mesma razão, o produto que ajusta um tema redefine os tokens de base no elemento que leva o `data-theme`, com especificidade maior, como `html[data-theme="dark"]`. Redefinidos num descendente, como o `body`, eles não chegam aos derivados, que já foram calculados acima.
- Os seletores são `[data-theme="light"]` e `[data-theme="dark"]`, mais `:root:not([data-theme])` dentro de `@media (prefers-color-scheme: dark)`. O seletor `:root[data-theme="dark"]` das versões anteriores à 0.6.0 deixou de existir.

### Camadas em portal

Os overlays em portal (`Dialog`, `Drawer`, `Popover`, `Tooltip`, `Menu`, `Toolbar`, `ChartTooltip` e os painéis dos campos) são renderizados no `body`, fora da subárvore do gatilho. Herdam, portanto, o tema do documento e não o do gatilho: o CSS herda pela árvore de elementos, e o destino do portal decide. A regra é a mesma que já vale para o `data-palette`. Para um overlay seguir o tema ou a paleta de uma subárvore, o destino do portal deve estar dentro dela. Pelo `PortalProvider`, o produto indica o elemento da subárvore uma vez, e todos os overlays abaixo dele vão para lá; a propriedade `portalContainer` de um overlay vale sobre o provider. Sem nenhum dos dois, o destino é o `document.body`.

## 5. Espaçamento

Componentes devem utilizar a escala oficial de espaçamento, em `src/tokens/primitive/space.css`: de `--pl-space-1` a `--pl-space-7`.

Evitar valores arbitrários quando existir um token equivalente.

A altura dos campos de formulário também é token, em `src/tokens/semantic/control.css`: `--pl-control-height-sm`, `--pl-control-height-md` e `--pl-control-height-lg`. O pequeno e o médio são as alturas do `Button` pequeno e médio, e é por eles que uma peça montada pelo produto alinha com os campos numa barra, sem copiar o número. O respiro vertical dos campos e desses botões é calculado a partir do token, e não escrito à parte. O grande, de 56px, é o do campo de destaque, como a busca principal de uma página. Quando o ponteiro principal é o dedo (`@media (pointer: coarse)`), o pequeno e o médio sobem para 44px, a referência da Apple, e a fonte dos campos de texto passa a 16px, pelo token `--pl-control-font-size-touch`, o piso que evita o zoom de foco do iOS; isso vale sozinho, sem opção de desligar.

O respiro da moldura de tela é token próprio, em `src/tokens/semantic/shell.css`: `--pl-shell-gap`, de 6px, separa as folhas do `AppShell` entre si e da borda da janela. É a única medida de espaçamento fora da escala de 4px, por decisão do mantenedor: 4px apaga a leitura das camadas, e 8px afasta demais as folhas. No mesmo arquivo, `--pl-safe-top`, `--pl-safe-right`, `--pl-safe-bottom` e `--pl-safe-left` guardam `env(safe-area-inset-*, 0px)`, o recorte da janela. O `AppShell` os zera para o que está dentro dele, porque a moldura já soma o inset ao próprio respiro. O `--pl-shell-height` é a altura da moldura e não é declarado em `shell.css`: sem valor, ela ocupa a janela (`100dvh`), e quem a embute numa caixa o redefine, por exemplo para `100%`.

`--pl-control-border`, declarado com as cores semânticas, é a borda de controle com ao menos 3:1 contra a superfície e a página nos dois temas (WCAG 1.4.11): campos de texto, `Textarea`, `Select`, `ComboBox`, seletores de data e hora, `InputPassword`, a caixa do `Checkbox` e do `Radio`, o cartão do `RadioGroup` e do `CheckboxGroup`, o trilho do `Switch` desligado, a zona do `FileUpload`, a caixa das listas, o trilho do `Slider`, o contorno do `Meter` e as caixas do `PinInput`. `--pl-color-border-strong` continua para divisas e gráficos. Um produto que quiser a borda clara redefine `--pl-control-border`, por escolha própria.

No mesmo arquivo dos controles ficam os dois estados de interação deles. `--pl-control-border-hover` é a borda sob o ponteiro, metade do traço primário sobre a borda do controle, para o hover não se confundir com o foco. `--pl-control-focus-halo` é o halo do foco, em volta da borda primária. Os dois derivam do traço primário, `--pl-color-primary-strong`, e são recalculados em cada escopo de `data-palette`, como a cor primária; a paleta ativa está em `TOKENS-REFERENCE-COLORS.md`.

## 6. Tipografia

A tipografia deve centralizar:

- Famílias.
- Pesos.
- Tamanhos.
- Alturas de linha.
- Espaçamento entre caracteres quando aplicável.

Componentes devem utilizar os valores definidos pelo sistema.

## 7. Raios e elevação

Raios e sombras fazem parte da linguagem visual e devem ser centralizados:

- Raios, em `src/tokens/primitive/radius.css`: `--pl-radius-sm`, `--pl-radius-md` e `--pl-radius-full`.
- Elevação, em `src/tokens/semantic/elevation.css`: `--pl-sh-1`, `--pl-sh-2` e `--pl-sh-3`, mais `--pl-sh-up`, a sombra em degradê que sobe de uma superfície ancorada na base, como o cartão da conta da `Sidebar`.

A ordem das camadas fixas também é token, em `src/tokens/semantic/layer.css`: `--pl-z-fullscreen` (90, o `DataGrid` em tela cheia), `--pl-z-modal` (100, o fundo do `Dialog` e do `Drawer`), `--pl-z-toast` (110), `--pl-z-tooltip` (120, a dica do `Tooltip` e a dos gráficos), `--pl-z-skip-link` (120) e `--pl-z-popover` (130, os painéis ancorados). Um produto com escala própria redefine esses tokens no `:root` para encaixar a biblioteca, sem sobrescrever classes. Os painéis ancorados (`Popover`, `Menu`, as listas de `Select` e `ComboBox`, os painéis de `DatePicker`, `DatePickerRange`, `DateTimePicker` e `TimePicker` e a `Toolbar` ancorada) usam `--pl-z-popover`, acima do `Dialog` e do aviso, de onde costumam abrir; o `Tooltip` usa o maior entre `--pl-z-tooltip` e `--pl-z-popover`, para a dica de um item nunca ficar embaixo do painel em que está. O valor vem no estilo inline do painel, depois do posicionamento do React Aria, que antes impunha `z-index: 100000`. A ordem só vale entre camadas do mesmo contexto de empilhamento: o destino do portal (`portalContainer` ou o do `PortalProvider`) não pode ficar dentro de um elemento que crie outro contexto, como um com `transform`, `filter`, `opacity` menor que 1, `isolation: isolate` ou `z-index` posicionado, senão o painel fica preso à camada desse elemento. O `z-index` interno da pilha de um componente, como o da `Toolbar` fixa e o das células do `DataGrid`, continua local.

A barra de rolagem também tem tokens, em `src/tokens/semantic/scroll.css`:

| Token | Papel |
| --- | --- |
| `--pl-scrollbar-size` | Espessura da barra: 6px. Não se aplica ao Firefox, que usa a barra fina do navegador. |
| `--pl-scrollbar-thumb` | Cor suave do polegar, com o ponteiro na área que rola ou o foco dentro dela: a cor do texto a 24% no claro e a 16% no escuro. |
| `--pl-scrollbar-thumb-hover` | Cor forte do polegar, com o ponteiro sobre ele ou ao arrastá-lo: a cor do texto a 54% no claro e a 37% no escuro. |

A cor forte é o menor valor inteiro de cada tema que dá ao polegar ao menos 3:1 contra `--pl-color-background` e `--pl-color-surface` (o fundo do `Dialog`), nos dois temas e nas paletas; o laudo `check:contraste` mede os pares. A cor suave é uma indicação de posição e não atinge 3:1. Em repouso o polegar é transparente. As cores derivam da cor do texto e por isso são declaradas em cada escopo de tema (`:root` e `[data-theme="light"]`, `[data-theme="dark"]` e, sem `data-theme`, o `prefers-color-scheme`), como os demais derivados; a espessura é declarada só no `:root`.

## 8. Motion

Motion deve possuir tokens para:

- Duração.
- Curvas de aceleração.
- Transições recorrentes.

Os tokens ficam em `src/tokens/primitive/motion.css`: `--pl-speed-1` e `--pl-speed-2` para a duração, e `--pl-ease` para a curva.

Componentes não devem criar tempos arbitrários sem justificativa.

## 9. Breakpoints

Breakpoints devem ser centralizados. Os tokens ficam em `src/tokens/primitive/layout.css`:

- `--pl-bp-sm`: 900px.
- `--pl-bp-md`: 1180px.
- `--pl-bp-lg`: 1280px.
- `--pl-container`: 1600px, a largura máxima do conteúdo.

Nenhum deles é aplicado por padrão: a aplicação os usa se quiser alinhar o próprio leiaute aos pontos do sistema. Os componentes repetem esses valores nas próprias media queries, porque variável CSS não funciona em `@media`; redefinir um token não muda o comportamento de um componente.

Aplicações e componentes não devem criar escalas paralelas de responsividade.

## 10. Uso em componentes

Um componente deve consumir tokens semânticos sempre que possível:

```css
.card {
  background: var(--pl-color-surface);
  color: var(--pl-color-text);
  border-color: var(--pl-color-border);
}
```

Isso é preferível a:

```css
.card {
  background: #ffffff;
  color: #1a1a1a;
  border-color: #dddddd;
}
```

### Ganchos de aparência

Um gancho de aparência é uma variável CSS que o componente lê e não declara: o ponto de uso traz o valor padrão como fallback, `var(--pl-sheet-radius, var(--pl-radius-md))`, e o produto define a variável em qualquer ancestral, como o `:root` ou a raiz de uma área, sem depender da ordem das folhas nem sobrescrever classes. Sem a variável, o componente fica como sempre foi. Os ganchos não são tokens: não têm valor no `tokens.css` nem por tema, e o valor que o produto der vale nos dois temas, a menos que ele o declare por tema.

Ganchos de folha, lidos pelas superfícies que ficam no mesmo nível da página: o `Card` (e por ele o `CardMetric`), a raiz do `DataGrid`, a folha da página (`AppShell.Page`) e o trilho da `Sidebar`.

| Variável | O que muda | Padrão |
| --- | --- | --- |
| `--pl-sheet-border` | A borda inteira da folha, no formato da propriedade `border`, como `none` ou `1px solid var(--pl-color-border-strong)`. | `1px solid var(--pl-color-border)` |
| `--pl-sheet-radius` | O raio dos cantos da folha. | `var(--pl-radius-md)` |
| `--pl-sheet-shadow` | A sombra da folha, como `none`. | `var(--pl-sh-1)`; `none` no `DataGrid` |

Gancho de casca, lido pelas linhas da moldura da aplicação: a cor da borda da folha da página e do trilho da `Sidebar` (quando o `--pl-sheet-border` não está definido), a linha sob a barra da página (`AppShell.PageBar`) e a linha sob o `PageHeader`.

| Variável | O que muda | Padrão |
| --- | --- | --- |
| `--pl-shell-border` | A cor das linhas da casca. | `var(--pl-color-border)` |

```css
/* Folhas sem sombra e com o canto maior, só na área de relatórios. */
.relatorios {
  --pl-sheet-shadow: none;
  --pl-sheet-radius: 12px;
}
```

O valor do gancho é do produto, e o laudo `check:contraste` não o mede. Os ganchos de um componente só, como `--card-gap`, ficam na seção dele no `COMPONENTS-CATALOG.md`.

Outras variáveis lidas com padrão no ponto de uso, que o produto define quando quer mudar o padrão. O detalhe de cada uma está na seção da peça no `COMPONENTS-CATALOG.md`.

| Variável | O que muda | Padrão |
| --- | --- | --- |
| `--pl-shell-height` | A altura da moldura do `AppShell`, como `100%` dentro de uma caixa. | `100dvh` |
| `--pl-avatar-group-ring` | A cor do anel entre os avatares do `AvatarGroup`. | `var(--pl-color-surface)` |
| `--pl-card-media-size` | A largura da imagem do `Card.Media` com `placement="end"`. | `88px` |
| `--pl-avatar-bg` | O fundo das iniciais do `Avatar`. | `var(--pl-color-primary-container)` |
| `--pl-avatar-fg` | O texto das iniciais do `Avatar`. | `var(--pl-color-on-primary-container)` |
| `--pl-badge-surface` | O fundo de qualquer `Badge`. | O fundo do tom do `Badge` |
| `--pl-button-bg` | O fundo do `Button` em repouso. | O fundo da variante, como `var(--pl-color-primary)` no `primary` |
| `--pl-button-fg` | O texto do `Button`. | O texto da variante, como `var(--pl-color-on-primary)` no `primary` |
| `--pl-button-border` | A cor da borda do `Button`. | A borda da variante, como `transparent` no `primary` |
| `--pl-button-bg-hover` | O fundo do `Button` sob o ponteiro. | O hover da variante |
| `--pl-button-bg-active` | O fundo do `Button` pressionado. | O pressionado da variante |
| `--pl-button-bg-pressed` | O fundo do `Button` de alternar ligado (`aria-pressed`). | `var(--pl-color-primary-container)` |
| `--pl-color-picker-size` | O diâmetro da amostra do `ColorPicker`. | `28px`; `20px` no `sm` e `36px` no `lg` |
| `--pl-color-picker-gap` | O espaço entre as amostras do `ColorPicker`. | `var(--pl-space-3)`; `var(--pl-space-2)` no `sm` |
| `--pl-input-icon-color` | A cor do ícone inicial do `InputText`. | `var(--pl-color-text-tertiary)` |
| `--pl-tag-radius` | O raio do `Tag`. | `var(--pl-radius-sm)` |
| `--pl-tag-bg` | O fundo do `Tag`. | `var(--pl-color-surface)`; `var(--pl-color-surface-muted)` no preenchido |
| `--pl-tag-shadow` | A sombra do `Tag`. | `none` |
| `--pl-field-row-label-width` | A largura comum dos textos numa lista de `FieldRow`. | Sem padrão: cada texto fica com a largura do próprio conteúdo |
| `--pl-tour-scrim` | A cor do fundo escurecido do `Tour`. | `var(--pl-color-scrim)` |
| `--sidebar-rail-width` | A largura do trilho da `Sidebar`. | `56px` |
| `--sidebar-row` | A altura dos itens do trilho e do submenu. | `34px`; `42px` com ponteiro grosso |
| `--sidebar-rail-icon-size` | O tamanho do ícone do módulo no trilho. | `20px` |
| `--sidebar-brand-size` | A altura da marca no trilho e no submenu. | `36px` |
| `--sidebar-panel-width` | A largura do submenu. | `256px` |
| `--sidebar-drawer-width` | A largura da gaveta no celular. | `auto` |
| `--sidebar-icon-color` | A cor do ícone do módulo no trilho e do item do submenu. | `currentColor` |
| `--sidebar-icon-size` | O tamanho do ícone do item do submenu. | `18px` |
| `--sidebar-item-weight` | O peso do texto do item do submenu. | `var(--pl-type-label-weight)` |
| `--sidebar-branch-weight` | O peso do item com filhos. | `var(--sidebar-item-weight)` |
| `--sidebar-avatar-size` | O tamanho do avatar da conta no submenu. | `40px` |
| `--sidebar-stack-offset` | O deslocamento da entrada do nível na pilha e da conta cobrindo a lista. | `16px` |

As variáveis desta seção constam de `dist/docs/tokens.json`, no grupo `produto/ganchos`, com o papel "Definida pelo produto" e o padrão em `$value`, e do índice `dist/docs/index.md`. O `pl-verificar` as reconhece: definir ou ler uma delas não é token inexistente.

## 11. Valores técnicos

Nem todo valor numérico precisa obrigatoriamente ser um token.

Valores técnicos pequenos e específicos da implementação podem permanecer locais quando não representam uma decisão visual compartilhada.

Exemplo:

```css
outline-offset: 2px;
```

A regra é evitar duplicação de decisões de design, não eliminar todos os números do CSS.

## 12. Evolução

Alterações nos tokens possuem potencial de impacto amplo.

Antes de alterar um token compartilhado:

- Identificar consumidores.
- Avaliar impacto visual.
- Verificar temas.
- Atualizar documentação.
- Executar testes.
- Validar o Showcase.

Alterações de tokens devem ser tratadas como alterações da linguagem visual do produto.