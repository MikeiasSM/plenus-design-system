# Guia de uso

Este documento reúne o uso do pacote na aplicação: folhas de estilo, tema e paleta, ícones e fontes.

## Folha de estilo

A folha de estilo do Design System acompanha o pacote e deve ser importada uma vez, no ponto de entrada da aplicação. Ela carrega os tokens e o estilo de todos os componentes:

```ts
import '@plenustech/design-system/styles.css';
```

Sem essa importação os componentes são renderizados sem estilo.

## CSS só dos componentes que a tela usa

`styles.css` continua sendo a folha inteira (cerca de 40 KB comprimida com gzip). Quem quer carregar só o CSS dos componentes que usa importa a base e uma folha por componente:

```ts
import '@plenustech/design-system/styles/base.css';
import '@plenustech/design-system/styles/Button.css';
import '@plenustech/design-system/styles/Select.css';
```

- `styles/base.css` traz os tokens, os temas e a base de página que os componentes pressupõem. Vem sempre, e uma vez.
- `styles/<Componente>.css` traz o CSS de um componente, com o nome do módulo: `Button`, `InputText`, `Table`, `ChartBar`, `CardMetricBar`.
- Cada folha já importa, com `@import`, as folhas de que o componente depende: `styles/Select.css` traz as de `List`, `Field` e `Label`, sem que o consumidor as liste. O empacotador junta as repetidas.
- Um componente que recebe outros como filhos, como o `Dialog` com um `Button` dentro, não traz o CSS dos filhos: importe a folha de cada um que a tela usa.
- Não misture com `styles.css`, que já contém tudo.

Para uma tela com `Button`, `InputText`, `Select`, `Dialog` e `Table`, a base e as folhas somam cerca de 11 KB comprimidos com gzip. A base sozinha tem cerca de 3,3 KB e a folha do `Button`, com as que ela importa, cerca de 1,5 KB.

Há uma segunda folha, **opcional**, com a base de página do sistema — tipografia do corpo, títulos, links, controles nativos e barra de rolagem (incluída da `scrollbar.css`):

```ts
import '@plenustech/design-system/reset.css';
```

Uma aplicação nova ganha a aparência completa do sistema importando as duas. Uma aplicação existente, que já tem a própria base, importa apenas a primeira: os componentes não dependem do reset.

Não é recomendado importar arquivos internos diretamente:

```tsx
// Evitar
import Button from '@plenustech/design-system/src/components/actions/Button';
```

A API pública do Design System é definida pelas exportações do ponto de entrada:

- `src/index.ts`

Isso permite alterar a organização interna do projeto sem transformar a estrutura de arquivos em uma API pública.

## Barra de rolagem

Os componentes já trazem a barra de rolagem do sistema. A folha `scrollbar.css` leva o mesmo desenho à página e aos contêineres do produto:

```ts
import '@plenustech/design-system/styles.css';
import '@plenustech/design-system/scrollbar.css';
```

Quem importa o `reset.css` já a recebe e não precisa importá-la. A folha depende dos tokens, que vêm no `styles.css` ou no `styles/base.css`.

A barra tem 6px, sem setas e sem trilho. Fica invisível em repouso, aparece suave com o ponteiro na área que rola ou o foco dentro dela e escurece com o ponteiro sobre ela ou ao ser arrastada. Onde não há ponteiro que paire, como no toque, vale a barra do navegador, sem cor em repouso e na cor suave com o foco dentro. Em cores forçadas, fica sempre visível, numa cor do sistema.

- No Firefox, que não aceita a espessura em pixels, vale a barra fina do navegador, na cor suave; a espessura e a cor forte não se aplicam.
- No macOS, a barra de sobreposição do sistema dá lugar à barra de 6px.

O ajuste é feito por token, no `:root` ou num contêiner: `--pl-scrollbar-size` (espessura), `--pl-scrollbar-thumb` (cor suave) e `--pl-scrollbar-thumb-hover` (cor forte). As cores têm um valor por tema: para trocá-las, declare as duas em cada escopo de tema em uso; com só a suave, a barra volta à cor do sistema sob o ponteiro. Não é necessário CSS próprio com `::-webkit-scrollbar`, e declarar `scrollbar-width` ou `scrollbar-color` num elemento substitui o desenho pelo do navegador. Uma regra global do produto com `::-webkit-scrollbar` ou `scrollbar-*`, carregada depois das folhas da biblioteca, vale também dentro dos componentes; se ela não declara o `:hover` do polegar, a cor forte do sistema aparece sob o ponteiro.

### Esconder a barra

Numa faixa que rola de lado, o atributo `data-scrollbar="hidden"` no elemento que rola esconde a barra. A rolagem continua por roda, toque e teclado.

```html
<div class="faixa" data-scrollbar="hidden" tabindex="0" role="region" aria-label="Categorias">...</div>
```

Cabe quando há outra pista de continuidade, como um item cortado na borda, um degradê ou botões de avançar e voltar. Não cabe na rolagem da página, em listas e tabelas verticais nem onde a barra é o único sinal de que há mais conteúdo. Quando a faixa não tem nada focável, ela precisa de `tabindex="0"` e nome acessível para ser rolada pelo teclado.

## Tema e paleta

O tema segue `prefers-color-scheme` do sistema. `data-theme="dark"` e `data-theme="light"` fixam o tema em qualquer elemento, valem para toda a subárvore e podem se aninhar, como um painel escuro numa página clara:

```html
<html data-theme="dark">...</html>

<aside data-theme="dark">...</aside>
```

O `useColorScheme` dá e troca a escolha entre `light`, `dark` e `system`, guarda-a no `localStorage` e aplica esse atributo no `<html>`, sem atributo em `system`. O catálogo (`COMPONENTS-CATALOG.md`, seção 16) traz o uso e o script do `<head>` que evita o piscar na carga.

`data-theme="light"` força o claro mesmo com o sistema escuro. Os overlays em portal (`Dialog`, `Popover`, `Tooltip` e os painéis dos campos) vão para o `body` e seguem o tema do documento, não o da subárvore do gatilho. Para que herdem o tema e a paleta de uma subárvore, o `PortalProvider` indica o elemento de destino, ou cada overlay recebe `portalContainer`:

```tsx
import { PortalProvider } from '@plenustech/design-system';

const [destino, setDestino] = useState<HTMLElement | null>(null);

<aside data-theme="dark" ref={setDestino}>
  <PortalProvider container={destino}>...</PortalProvider>
</aside>
```

A identidade de marca vem de uma paleta. O laranja é o padrão; `data-palette="blue"` e `data-palette="purple"` trocam a paleta em qualquer elemento, inclusive numa parte da página. Uma paleta própria é gerada e medida a partir de uma cor:

```tsx
import { createPalette, nearestPaletteColor } from '@plenustech/design-system';

<div {...createPalette('#67BD50')}>...</div>

// Cor que vem de fora do código, como a escolhida pelo usuário
<div {...createPalette(nearestPaletteColor(cor))}>...</div>
```

Para mostrar a quem escolheu a cor o que a paleta manteve e o que mudou, `measurePalette(cor)` devolve o laudo: uma medida por papel, nos temas claro e escuro, com as cores, a razão de contraste, o mínimo e se a biblioteca ajustou a cor.

```tsx
import { measurePalette } from '@plenustech/design-system';

const reprovadas = measurePalette('#EED037').filter((medida) => !medida.passes);
```

As regras da paleta própria estão em [TOKENS-REFERENCE-COLORS.md](TOKENS-REFERENCE-COLORS.md).

## Ícones

Os ícones de interface vêm do ponto de entrada principal. A suíte completa do Bootstrap Icons, com os 2.050 desenhos pelo nome de cada um, tem entrada própria, e o bundle leva só os importados:

```tsx
import { IconFolder, IconTruck } from '@plenustech/design-system/icons';
```

Cada ícone da suíte tem ainda o próprio módulo, para quem não conta com o tree-shaking do empacotador: só o desenho importado entra no bundle.

```tsx
import { IconStar } from '@plenustech/design-system/icons/IconStar';
```

`icons/<Nome>` é sempre o desenho da suíte, e não o do ponto de entrada principal. Oito nomes existem nas duas entradas com desenhos diferentes. Na lista, cada nome do ponto de entrada principal vem com o nome do mesmo desenho na suíte:

| Ponto de entrada principal | Mesmo desenho na suíte |
| --- | --- |
| `IconAlignCenter` | `IconTextCenter` |
| `IconCalendar` | `IconCalendarFill` |
| `IconCheck` | `IconCheckLg` |
| `IconClock` | `IconClockFill` |
| `IconFile` | `IconFileEarmark` |
| `IconFilter` | `IconFunnel` |
| `IconLink` | `IconLink45deg` |
| `IconPlus` | `IconPlusLg` |

## Fontes

Os componentes usam três famílias, nos pesos definidos em [TOKENS-REFERENCE-TYPOGRAPHY.md](TOKENS-REFERENCE-TYPOGRAPHY.md): Poppins 600, Montserrat 400 e 600 e JetBrains Mono 500.

O pacote declara as famílias, mas **não carrega os arquivos de fonte**: o carregamento é da aplicação, conforme a infraestrutura dela. Sem ele, o texto cai nas famílias de reserva do navegador, `sans-serif` e `monospace`.

Exemplo com o Google Fonts, no `<head>` da aplicação:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500&family=Montserrat:wght@400;600&family=Poppins:wght@600&display=swap" rel="stylesheet">
```

Qualquer outra estratégia, como servir os arquivos da própria aplicação, deve carregar exatamente essas famílias e esses pesos.
