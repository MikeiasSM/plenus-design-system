# Token Reference Colors

Este documento define a referencia de cores para os tokens do Plenus Design System.

Ele complementa `TOKENS.md` detalhando as identidades de marca, as escalas tonais, os neutros e as cores funcionais. Os componentes nao devem consumir diretamente as cores deste documento. Devem consumir tokens semanticos definidos pelo tema ativo.

## Principio

O Design System oferece identidades de marca alternativas. Cada produto ou aplicacao seleciona uma identidade principal.

As identidades nao devem ser combinadas automaticamente na mesma interface:

```text
Produto A -> Tema Orange
Produto B -> Tema Blue
Produto C -> Tema Purple
```

A identidade selecionada alimenta os tokens semanticos de acao principal:

```text
Tema Orange -> color.primary = brand.orange.50
Tema Blue   -> color.primary = brand.blue.50
Tema Purple -> color.primary = brand.purple.50
```

Os componentes permanecem os mesmos. Apenas os valores resolvidos pelo tema mudam.

## Hierarquia

```text
Brand Colors
      |
      v
Uma identidade selecionada
      |
      v
Tema de marca + modo de aparencia
      |
      v
Tokens semanticos
      |
      v
Componentes
```

O modo de aparencia, como `light` ou `dark`, e uma dimensao separada da identidade de marca. O sistema deve permitir, por exemplo, `orange-light`, `orange-dark`, `blue-light` e `purple-dark`.

## Cores de marca

As tres cores abaixo sao identidades alternativas. A cor laranja e a identidade principal atual da marca.

| Identidade | Nome | Hex base | Papel |
| --- | --- | --- | --- |
| `brand.orange` | Laranja Plenustech | `#F26B35` | Identidade principal |
| `brand.blue` | Azul Oceano | `#49619C` | Identidade alternativa |
| `brand.purple` | Roxo Plenustech | `#6E2A92` | Identidade alternativa |

### Regra de uso

- `brand.orange`, `brand.blue` e `brand.purple` sao primitivas de identidade.
- Uma aplicacao seleciona uma identidade principal por tema.
- Componentes nao devem consumir `brand.*` diretamente.
- A identidade selecionada alimenta `color.primary` e seus estados derivados.
- Uma cor de marca nao recebe significado funcional automaticamente.

## Escalas tonais

As escalas abaixo sao uma referencia inicial para os temas. O nivel `50` preserva a cor oficial informada para cada identidade.

Os niveis claros sao destinados principalmente a superficies, fundos e containers. Os niveis escuros sao destinados principalmente a texto, bordas fortes e estados de interacao. A aplicacao final deve validar contraste antes de disponibilizar cada combinacao.

### Orange

Cor oficial: `#F26B35`

| Token | Hex | Uso de referencia |
| --- | --- | --- |
| `brand.orange.10` | `#FFF4EE` | Fundo muito sutil |
| `brand.orange.20` | `#FFE5D8` | Container claro |
| `brand.orange.30` | `#FFC4AA` | Borda clara |
| `brand.orange.40` | `#FA9870` | Estado intermediario |
| `brand.orange.50` | `#F26B35` | Cor principal da identidade |
| `brand.orange.60` | `#D95522` | Hover |
| `brand.orange.70` | `#B9441A` | Active |
| `brand.orange.80` | `#8F3418` | Borda escura ou texto |
| `brand.orange.90` | `#642615` | Texto em superficie clara |
| `brand.orange.100` | `#3A160D` | Maior profundidade |

### Blue

Cor oficial: `#49619C`

| Token | Hex | Uso de referencia |
| --- | --- | --- |
| `brand.blue.10` | `#F2F5FC` | Fundo muito sutil |
| `brand.blue.20` | `#E1E7F5` | Container claro |
| `brand.blue.30` | `#C1CDE9` | Borda clara |
| `brand.blue.40` | `#8EA2D0` | Estado intermediario |
| `brand.blue.50` | `#49619C` | Cor principal da identidade |
| `brand.blue.60` | `#3C5184` | Hover |
| `brand.blue.70` | `#30416A` | Active |
| `brand.blue.80` | `#263353` | Borda escura ou texto |
| `brand.blue.90` | `#1B253D` | Texto em superficie clara |
| `brand.blue.100` | `#101624` | Maior profundidade |

### Purple

Cor oficial: `#6E2A92`

| Token | Hex | Uso de referencia |
| --- | --- | --- |
| `brand.purple.10` | `#F8F1FB` | Fundo muito sutil |
| `brand.purple.20` | `#EBDCF3` | Container claro |
| `brand.purple.30` | `#D6B9E3` | Borda clara |
| `brand.purple.40` | `#A97AC0` | Estado intermediario |
| `brand.purple.50` | `#6E2A92` | Cor principal da identidade |
| `brand.purple.60` | `#5E237D` | Hover |
| `brand.purple.70` | `#4D1D67` | Active |
| `brand.purple.80` | `#3B164F` | Borda escura ou texto |
| `brand.purple.90` | `#291038` | Texto em superficie clara |
| `brand.purple.100` | `#17091F` | Maior profundidade |

## Neutros

Neutros nao representam identidades de marca. Eles sustentam superficies, textos, bordas e estados desabilitados.

| Nome | Hex | Papel inicial |
| --- | --- | --- |
| `neutral.graphite` | `#373435` | Texto forte e superficies escuras |
| `neutral.gray` | `#606062` | Texto secundario e metadados |
| `neutral.white` | `#FFFFFF` | Superficie clara e texto sobre cores escuras |
| `neutral.black` | `#000000` | Referencia tecnica, scrim e texto sobre cores claras de dados |

Os neutros deverao receber uma escala propria antes da implementacao definitiva dos temas claro e escuro.

## Cores funcionais

As cores abaixo representam estados da interface, nao identidades de marca:

| Token primitivo | Hex | Token semantico inicial |
| --- | --- | --- |
| `status.green` | `#67BD50` | `color.success` |
| `status.red` | `#ED3237` | `color.danger` |
| `status.yellow` | `#FCB52F` | `color.warning` |

`color.info` deve possuir uma definicao semantica propria. A existencia da identidade azul nao obriga o sistema a usar azul como informacao.

As cores funcionais deverao receber variantes de fundo, borda, hover e texto durante a implementacao dos componentes de feedback. Essas variantes precisam ser validadas por contraste.

## Tokens semanticos

Os componentes devem consumir tokens semanticos, nunca a paleta de marca diretamente:

```css
.component {
  background: var(--pl-color-primary);
  color: var(--pl-color-on-primary);
  border-color: var(--pl-color-border);
}
```

Exemplos de tokens semanticos relacionados a marca:

```text
color.primary
color.primary-hover
color.primary-active
color.primary-container
color.on-primary
```

Exemplos independentes da identidade escolhida:

```text
color.background
color.surface
color.text
color.text-secondary
color.border
color.border-subtle
color.success
color.warning
color.info
color.danger
```

## Paleta ativa

A identidade de marca chega aos tokens semanticos por uma paleta ativa, o contrato `--pl-palette-*`, declarado em `src/tokens/semantic/palette.css`:

| Variavel | Papel |
| --- | --- |
| `--pl-palette-10` a `--pl-palette-100` | Rampa de dez tons, do mais claro ao mais escuro; o 50 e um tom medio |
| `--pl-palette-solid` | Cor da marca como preenchimento; sem ela, vale o 50 |
| `--pl-palette-on-solid` | Texto sobre o preenchimento no tema claro |
| `--pl-palette-on-40` | Texto sobre o preenchimento no tema escuro |
| `--pl-palette-strong-light` | Traco no tema claro: texto, borda e foco, a 4,5:1 sobre a superficie |
| `--pl-palette-strong-dark` | Traco no tema escuro, com o mesmo minimo |
| `--pl-palette-fill-hover` | Opcional. Fundo do hover sob o texto, quando o texto nao se le sobre o passo 60 |
| `--pl-palette-fill-active` | Opcional. Fundo do pressionado sob o texto, quando o texto nao se le sobre o passo 70 |
| `--pl-color-primary-outline` | Opcional. Borda do preenchimento no `Switch` ligado e no `Checkbox` marcado, quando o preenchimento fica abaixo de 3:1 contra a superficie clara. Cada escopo de `data-palette` o zera |

O CSS nao mede contraste, por isso o texto e o traco sao declarados, e nao calculados.

O laranja e a paleta padrao. `data-palette="blue"` e `data-palette="purple"` trocam a identidade em qualquer elemento, inclusive numa subarvore, e os tokens semanticos sao recalculados nesse escopo:

| Token | Tema claro | Tema escuro |
| --- | --- | --- |
| `color.primary` | `palette.solid` | `palette.40` |
| `color.primary-hover` | `palette.60` | `palette.30` |
| `color.primary-active` | `palette.70` | `palette.20` |
| `color.primary-fill-hover` | `palette.fill-hover`; sem ele, `color.primary-hover` | `palette.30` |
| `color.primary-fill-active` | `palette.fill-active`; sem ele, `color.primary-active` | `palette.20` |
| `color.primary-strong` | `palette.strong-light` | `palette.strong-dark` |
| `color.primary-outline` | Declarado pela paleta propria de preenchimento fraco: `palette.strong-light`; sem ele, `color.primary` | `color.primary` |
| `color.primary-container` | `palette.10` | `palette.40` a 16% sobre a superficie |
| `color.primary-selected` | `palette.20` | `palette.40` a 26% sobre a superficie |
| `color.primary-line` | `palette.30` | `palette.40` a 34% sobre a superficie |
| `color.primary-tint` | `color.primary` a 8%, sobre transparente | `color.primary` a 12%, sobre transparente |
| `color.primary-tint-hover` | `color.primary` a 4%, sobre transparente | `color.primary` a 6%, sobre transparente |
| `color.on-primary` | `palette.on-solid` | `palette.on-40` |
| `color.on-primary-container` | `palette.80` | `palette.30` |

O tema vale por subárvore (`TOKENS.md` §4): a coluna do tema escuro vale onde `data-theme="dark"` esteja no elemento ou num ancestral, ou, sem `data-theme` em lugar nenhum, quando o sistema pede o escuro. Nestes tokens a escolha entre as colunas é feita por `light-dark()`, e por isso acompanha o tema mais próximo mesmo com a paleta declarada fora ou dentro dele.

No escuro o preenchimento desce ao passo 40: o 50 do azul mede 2,79:1 e o do roxo 1,94:1 contra a superficie escura.

`color.primary-fill-hover` e `color.primary-fill-active` sao o fundo do hover e do pressionado sob o texto `color.on-primary`, como no `Button` primario. `color.primary-hover` e `color.primary-active` seguem para o texto e para o preenchimento sem texto, como o link, a trilha, o progresso e o indicador de carregamento. Nas paletas fixas os dois pares coincidem.

`color.primary` e o preenchimento: fundo do botao primario, do interruptor ligado, da selecao. `color.primary-strong` e o traco: texto, borda de selecao, anel de foco e aba ativa. Nas paletas em que a cor da marca ja se le contra a superficie, os dois coincidem; no laranja, o traco claro e o `brand.orange.70`, a 5,38:1.

### Paleta propria

Um produto declara as mesmas variaveis num elemento com `data-palette`, ou as recebe medidas de `createPalette`:

```tsx
<div {...createPalette('#67BD50')}>...</div>
```

A regra de `createPalette`:

- A cor e o preenchimento quando mede ao menos 1,5:1 contra a superficie clara. Abaixo disso ela some na tela, e a funcao recusa com o tom aceito mais proximo na mensagem. O produto que quer a cor exata mesmo assim, como o amarelo claro de uma marca, passa `createPalette(cor, { acceptFaintFill: true })`: a funcao aceita e avisa uma vez por cor em desenvolvimento, com a razao e o tom aceito mais proximo.
- O texto sobre o preenchimento e o branco ou o grafite, o que medir mais. Se nenhum dos dois chega a 4,5:1, e o que medir mais entre branco, grafite e preto. Quem ja passa com o branco ou o grafite nao muda.
- Quando esse texto fica abaixo de 4,5:1 sobre o passo 60 ou o 70 da rampa, a funcao declara `--pl-palette-fill-hover` e `--pl-palette-fill-active`: o proprio preenchimento, com a luminosidade OKLCH afastada do texto, 0,05 no hover e 0,09 no pressionado, mais claro sob o texto escuro e mais escuro sob o claro. Quando clarear levaria o pressionado abaixo de 1,5:1 contra a superficie, o botao sumiria no clique; entao os dois escurecem, e so ate onde o texto escuro ainda mede 4,5:1. Com `#FFE14D`, o hover e `#EED037` e o pressionado, `#E1C320`. No tema escuro eles seguem nos passos 30 e 20, como antes. Sem eles, `color.primary-fill-hover` e `color.primary-fill-active` valem o hover e o pressionado de sempre.
- O traco e a propria cor quando ela chega a 4,5:1; senao, o passo mais escuro seguinte da rampa que chega.
- A rampa tem luminosidade fixa na matiz da cor. A cor sem croma gera uma rampa neutra.
- Quando o preenchimento fica abaixo de 3:1 contra a superficie clara, a funcao declara `--pl-color-primary-outline` com o traco (`--pl-palette-strong-light`) no tema claro e o proprio preenchimento no escuro. O `Switch` ligado e o `Checkbox` marcado o usam como borda; sem a declaracao, a borda e o proprio preenchimento. Assim, uma cor clara como o amarelo continua com fronteira de 3:1 (WCAG 1.4.11). O criterio olha so o preenchimento em repouso: o hover e o pressionado ficam sob o texto do `Button` primario, que nao exige fronteira de 3:1. As paletas fixas nao o declaram, e cada escopo de `data-palette` o zera, para a paleta aninhada nao herdar o contorno da de fora.

A cor que vem de fora do codigo, como a escolhida pelo usuario, passa antes por `nearestPaletteColor(cor)`: a propria cor quando aceita, ou o tom aceito mais proximo, na mesma matiz. A recusa continua em `createPalette`, e o ajuste fica explicito em quem chama: `createPalette(nearestPaletteColor(cor))`.

O laudo da paleta sai de `measurePalette(cor, opcoes)`: uma medida por papel (`text-on-fill`, `hover`, `active`, `strong`, `outline` e `container`), primeiro no tema claro e depois no escuro (`theme`), com as cores, a razao, o minimo (4,5 para texto, 3 para o contorno) e `passes`, decidido pela razao sem arredondar. `adjusted` diz se a biblioteca escolheu ali outra cor que nao a informada ou o passo padrao, e `imposed`, se a cor veio do produto, como o texto de `onSolid`. No escuro, o laudo mede o passo 40 sob `--pl-palette-on-40`, os passos 30 e 20 do hover e do pressionado, `--pl-palette-strong-dark` e o conteiner misturado sobre a superficie escura, como em `color.css`. Com `acceptFaintFill`, o laudo abre com a medida do preenchimento contra a superficie clara (`fill`, minimo 1,5), reprovada e `imposed` quando a cor fica abaixo do piso; so essa chamada tem o retorno com o papel `fill` (`PaletteFillMeasure`). E para o produto mostrar a quem escolheu a cor o que ficou como estava e o que mudou. Fica separada de `createPalette` para o retorno dela continuar espalhavel num elemento, e recusa as mesmas cores.

O texto sobre o preenchimento pode ser imposto pelo produto, com `createPalette(cor, { onSolid })`. A biblioteca aceita e, em desenvolvimento, avisa no console com a medida. A decisao fica registrada no codigo do produto, e o padrao da biblioteca continua acessivel.

## Cores de dados

As cores de serie de um grafico nao representam estado nem acao: elas identificam um dado. Sao uma terceira familia, ao lado das identidades de marca e das cores funcionais, e possuem tokens semanticos proprios com o prefixo `chart`.

A regra de consumo e a mesma das demais: um grafico consome `chart.*`, nunca `brand.*`.

### Paleta de series

A ordem e fixa. A serie `N` usa sempre o mesmo token, para que um filtro que reduza as series nao repinte as restantes.

| Token | Tema claro | Tema escuro |
| --- | --- | --- |
| `chart.series-1` | `brand.blue.50` | `brand.blue.40` |
| `chart.series-2` | `brand.orange.50` | `brand.orange.40` |
| `chart.series-3` | `brand.purple.50` | `brand.purple.40` |
| `chart.series-4` | `brand.blue.70` | `brand.blue.30` |
| `chart.series-5` | `brand.orange.70` | `brand.orange.50` |
| `chart.series-6` | `brand.purple.40` | `brand.purple.30` |

O tema escuro recebe tons proprios das mesmas rampas. A paleta do claro reprova em contraste contra a superficie escura.

Acima de seis series a paleta se repete. Distinguir mais que isso por cor nao e legivel; a solucao e agrupar os dados, nao ampliar a paleta.

### Cor de tema na paleta

Uma aplicacao pode abrir a paleta com a identidade que o usuario escolheu. Ela ocupa a primeira posicao, e a posicao que repetiria essa cor e saltada.

Derivar as demais series a partir da cor escolhida esta descartado: girar a matiz em passos iguais nao separa as series de forma perceptivel e reprova na verificacao de deficiencia de visao de cores.

### Paleta do grafico

O grafico aceita `palette`: uma lista de cores em rotacao, ou `{ base }`, que gera tons da mesma matiz, do mais escuro ao mais claro. Os tons variam em luminosidade, e nao em matiz, e por isso nao caem na regra acima. Saem em hexadecimal, para que o texto sobre cada um continue medido.

A precedencia, da mais forte para a mais fraca: cor da serie, intencao, `palette`, `accent` e a paleta do tema. Cor informada pelo produto nao tem tom proprio para o tema escuro; ela vale como foi escolhida.

### Series com intencao

Quando a serie declara intencao, a cor carrega significado e nao entra na rotacao categorica.

| Token | Origem | Tema escuro |
| --- | --- | --- |
| `chart.positive` | `color.success` | igual |
| `chart.negative` | `color.danger` | igual |
| `chart.warning` | `color.warning` | igual |
| `chart.neutral` | `neutral.gray` | tom proprio, porque o cinza medio mede 2,69:1 contra a superficie escura |

### Texto sobre a cor

O rotulo escrito dentro da marca — a porcentagem na fatia, o nome no retangulo — pinta sobre a cor da serie, e nao sobre a superficie. Cada cor da paleta e cada intencao tem o seu token de texto, que aponta para o lado que mede mais contraste contra ela em cada tema.

| Token | Origem | Papel |
| --- | --- | --- |
| `chart.on-dark` | `neutral.white` | Texto sobre cor escura |
| `chart.on-light` | `neutral.black` | Texto sobre cor clara |

| Token | Tema claro | Tema escuro |
| --- | --- | --- |
| `chart.on-series-1` | `chart.on-dark` | `chart.on-light` |
| `chart.on-series-2` | `chart.on-light` | `chart.on-light` |
| `chart.on-series-3` | `chart.on-dark` | `chart.on-light` |
| `chart.on-series-4` | `chart.on-dark` | `chart.on-light` |
| `chart.on-series-5` | `chart.on-dark` | `chart.on-light` |
| `chart.on-series-6` | `chart.on-light` | `chart.on-light` |
| `chart.on-positive` | `chart.on-light` | `chart.on-light` |
| `chart.on-negative` | `chart.on-light` | `chart.on-light` |
| `chart.on-warning` | `chart.on-light` | `chart.on-light` |
| `chart.on-neutral` | `chart.on-dark` | `chart.on-light` |

A cor informada pelo consumidor e a cor de tema nao tem token. Em hexadecimal, o componente mede a luminancia e escolhe entre `chart.on-dark` e `chart.on-light`; em outro formato, o texto fica em `chart.on-dark`.

O texto sobre cor clara e o preto, e nao `color.ink`: a tinta do tema claro mede 4,39:1 contra a serie 6 e 3,63:1 contra `chart.negative`, abaixo do minimo de texto.

### Cromo do grafico

Grade, eixos e rotulos nao sao dado. Eles derivam dos tokens de superficie e de texto.

| Token | Origem | Papel |
| --- | --- | --- |
| `chart.grid` | `color.border` | Linhas de grade |
| `chart.baseline` | `color.border-strong` | Linha da base e linha do eixo, um passo acima da grade |
| `chart.axis` | `color.text-tertiary` | Marcas e valores do eixo |
| `chart.label` | `color.text-secondary` | Rotulos de categoria e de serie |
| `chart.cursor` | Veu translucido | Realce da faixa sob o ponteiro. Escurece no tema claro e clareia no escuro |

### Escalas de valor

O mapa pinta regioes pela grandeza, e nao pela serie. Sao tres familias de token: sequencial, divergente e ausencia de dado. A categorica nao tem token proprio: usa `chart.series-1` a `chart.series-6`.

A regra e a mesma nos dois temas: **mais escuro e maior**. No escuro, o menor valor e o tom mais claro e o maior, o mais escuro. O custo e o maior valor ficar perto do fundo; o tom mais escuro para no azul 60, que mede 2,17:1 contra a superficie escura, e as regioes levam contorno em `color.border-strong`.

| Token | Tema claro | Tema escuro |
| --- | --- | --- |
| `chart.sequential-1` | `brand.blue.20` | `brand.blue.30` |
| `chart.sequential-2` | `brand.blue.30` | `#A8B7DC`, entre 30 e 40 |
| `chart.sequential-3` | `brand.blue.40` | `brand.blue.40` |
| `chart.sequential-4` | `#6B81B6`, entre 40 e 50 | `#778CBE`, entre 40 e 50 |
| `chart.sequential-5` | `brand.blue.50` | `#5D73AA`, entre 40 e 50 |
| `chart.sequential-6` | `brand.blue.70` | `brand.blue.50` |
| `chart.sequential-7` | `brand.blue.90` | `brand.blue.60` |

A divergente leva as intencoes nas pontas, por coerencia com a cascata e o DRE. Vermelho e verde se confundem na deuteranopia: o sinal fica escrito no balao, na legenda e na tabela.

| Token | Tema claro | Tema escuro |
| --- | --- | --- |
| `chart.diverging-negative-3` | `#A11D22` | `#B4473C` |
| `chart.diverging-negative-2` | `chart.negative` | `chart.negative` |
| `chart.diverging-negative-1` | `#F6A3A5` | `#F0ADA5` |
| `chart.diverging-center` | `#E6E8EB` | `#CDD0D4` |
| `chart.diverging-positive-1` | `#B8DDA9` | `#98CFB3` |
| `chart.diverging-positive-2` | `chart.positive` | `chart.positive` |
| `chart.diverging-positive-3` | `#3E7D2D` | `#2B7F5B` |

A ausencia de dado nao pode parecer o menor valor: tem neutro proprio e o traco da hachura.

| Token | Tema claro | Tema escuro |
| --- | --- | --- |
| `chart.no-data` | `#EEEFF1` | `#25282C` |
| `chart.no-data-hatch` | `#D3D6DA` | `#3F434A` |

Entre dois passos, a escala continua mistura os tokens vizinhos com `color-mix`, e a troca de tema repinta o mapa sem calculo. O rotulo escrito sobre a regiao leva o halo de `color.surface`, e o contraste dele e o do texto do tema, sobre qualquer tom.

### Validacao

No tema claro, as series 4, 5 e 6 sao o **segundo tom** de cada matiz, e no claro esse segundo tom desce em vez de subir: um azul claro sobre superficie clara nao alcanca o piso de 3:1 que a WCAG 1.4.11 pede a objeto grafico.

A separacao entre series e medida, nunca arbitrada a olho, e a medicao inclui simulacao de deficiencia de visao de cores. As cores institucionais, tomadas em conjunto, apresentam um pior par de 3,6 sob deuteranopia. A paleta definida acima leva esse pior par a 20,6.

## Cores da avaliacao

A estrela do `Rating` tem dois tokens com o prefixo `rating`. O amarelo de alerta mede 1,78:1 contra a superficie clara, abaixo dos 3:1 de um elemento grafico (WCAG 1.4.11); por isso a estrela cheia tem contorno, que desenha a forma, como o contorno do `Switch` e do `Checkbox` na paleta propria. A estrela vazia e so o contorno, em `control.border`.

| Token | Papel | Tema claro | Tema escuro |
| --- | --- | --- | --- |
| `rating.fill` | Recheio da estrela cheia | `color.warning` (`#FCB52F`) | `color.warning` (`#DDA24A`) |
| `rating.stroke` | Contorno da estrela cheia e cor do icone proprio | `#996A00`, 4,76:1 | `color.warning`, 7,51:1 |

O contorno e medido contra `color.surface` e `color.background` em `npm run check:contraste`. O produto pode redefinir os dois, desde que o contorno continue a 3:1.

## Cores de codigo

O realce de sintaxe do `CodeBlock` tem tokens proprios com o prefixo `code`. A paleta parte dos temas da JetBrains — IntelliJ Light no claro, Darcula no escuro — porque e a que quem le o codigo da casa ja conhece da IDE.

| Token | Papel | Tema claro | Tema escuro |
| --- | --- | --- | --- |
| `code.keyword` | Palavra reservada | `#0033B3` | `#CC7832` |
| `code.string` | Texto entre aspas | `#067D17` | `#7DA06B` |
| `code.number` | Numero | `#1750EB` | `#6897BB` |
| `code.comment` | Comentario | `#6E6E6E` | `#8F8F8F` |
| `code.annotation` | Anotacao e decorador | `#7A6A00` | `#BBB529` |
| `code.function` | Nome seguido de chamada | `#00627A` | `#FFC66D` |
| `code.property` | Chave de JSON e variavel de shell | `#871094` | `#A98BBB` |
| `code.tag` | Nome da tag em JSX e TSX | `#0033B3` | `#E8BF6A` |
| `code.attribute` | Atributo com valor em JSX e TSX | `#174AD4` | `#BABABA` |

Cinco tons de origem reprovavam no texto minimo contra o fundo do bloco: comentario e anotacao no claro, texto, comentario e propriedade no escuro. Eles mudaram so na luminosidade, e a matiz continua a da JetBrains. Cada token e medido contra `color.surface-subtle`, o fundo do bloco, e contra `color.warning-container`, o da linha destacada.

O peso e um so: a JetBrains Mono e carregada apenas em `500`, e nenhum papel usa negrito ou italico, que sairiam sintetizados.

## Contraste e validacao

Nenhuma escala tonal deve ser considerada definitiva apenas por sua aparencia visual. Cada tema deve validar:

- Texto normal e texto grande.
- Texto sobre `primary`.
- Botoes e controles interativos.
- Estados hover, active, disabled e focus.
- Bordas necessarias para identificar controles.
- Mensagens de sucesso, alerta, informacao e erro.
- Combinacoes dos modos claro e escuro.
- Separacao entre as series de dados, incluindo simulacao de deficiencia de visao de cores.
- Texto escrito sobre as cores de dados.

A validacao deve ocorrer antes da publicacao de um tema ou da exposicao de seus tokens como parte da API publica.

## Relacao com `TOKENS.md`

`TOKENS.md` define a politica geral de tokens primitivos, semanticos, temas, espacamento, tipografia, raios, elevacao, motion e breakpoints.

Este documento detalha exclusivamente a arquitetura de cores e o relacionamento entre identidades de marca, temas e tokens semanticos.

A regra permanece:

```text
Brand Color != Semantic Meaning
```
