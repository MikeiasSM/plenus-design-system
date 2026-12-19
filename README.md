# Plenus Design System

Componentes React acessíveis, tokens e temas para construir interfaces web consistentes.

[Showcase](https://mikeiassm.github.io/plenus-design-system/) · [Catálogo de componentes](docs/COMPONENTS-CATALOG.md) · [Guia de uso](docs/USO.md) · [Changelog](docs/CHANGELOG.md)

## Destaques

- **Acessibilidade conferida:** teclado, leitor de tela e contraste dos tokens medidos nos temas claro e escuro.
- **Tokens e temas:** tema claro e escuro, paletas de marca e paleta própria gerada e medida a partir de uma cor.
- **Cobertura ampla:** ações, formulários, tabelas, gráficos, navegação, sobreposições e a casca da aplicação.
- **Preparado para agentes de código:** `dist/docs/index.md` descreve o uso previsto de cada peça, e `npx pl-verificar` aponta onde o código se afasta dele, com `--fix` para as trocas exatas.

## Instalação

```bash
npm install @plenustech/design-system
```

Requer React 19 e React DOM 19.

## Uso

A folha de estilo entra uma vez, no ponto de entrada da aplicação. Sem ela, os componentes aparecem sem estilo.

```tsx
import '@plenustech/design-system/styles.css';
import { Button } from '@plenustech/design-system';

export function Exemplo() {
  return <Button>Continuar</Button>;
}
```

CSS por componente, reset opcional, tema, paletas, ícones e fontes estão no [Guia de uso](docs/USO.md).

## Documentação

- [Catálogo de componentes](docs/COMPONENTS-CATALOG.md): o papel de cada peça e as fronteiras entre elas.
- [Tokens](docs/TOKENS.md), com as referências de [cores](docs/TOKENS-REFERENCE-COLORS.md) e de [tipografia](docs/TOKENS-REFERENCE-TYPOGRAPHY.md).
- [Arquitetura](https://github.com/MikeiasSM/plenus-design-system/blob/main/docs/ARCHITECTURE.md) e [convenções de componentes](https://github.com/MikeiasSM/plenus-design-system/blob/main/docs/COMPONENTS.md), para quem desenvolve a biblioteca.
- [Contribuição](docs/CONTRIBUTING.md): desenvolvimento local, verificações e compatibilidade entre versões.
- [Changelog](docs/CHANGELOG.md) e [roadmap](https://github.com/MikeiasSM/plenus-design-system/tree/main/docs/roadmap).

## Licença

Uso restrito, conforme [LICENSE](LICENSE). Estar publicado no npm não concede licença de uso.

---

by Plenustech
