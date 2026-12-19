import { version } from '../../../../package.json';
import { CAMINHO_DAS_COMPOSICOES } from '../composicoes/menu';
import { CAMINHO_DOS_PATTERNS } from '../patterns/catalogo';
import { GITHUB, NPM } from './enderecos';

const GRUPOS = [
  {
    links: [
      { href: '#/visao-geral', rotulo: 'Visão geral' },
      { href: '#/fundamentos', rotulo: 'Fundamentos' },
      { href: CAMINHO_DOS_PATTERNS, rotulo: 'Patterns' },
      { href: CAMINHO_DAS_COMPOSICOES, rotulo: 'Composições' },
    ],
    nome: 'Documentação',
  },
  {
    links: [
      { href: `${GITHUB}/blob/main/docs/USO.md`, rotulo: 'Guia de uso' },
      { href: `${GITHUB}/blob/main/docs/CHANGELOG.md`, rotulo: 'Changelog' },
      { href: `${GITHUB}/tree/main/docs/roadmap`, rotulo: 'Roadmap' },
      { href: `${GITHUB}/blob/main/docs/CONTRIBUTING.md`, rotulo: 'Contribuir' },
    ],
    nome: 'Recursos',
  },
  {
    links: [
      { href: GITHUB, rotulo: 'GitHub' },
      { href: NPM, rotulo: 'npm' },
      { href: `${GITHUB}/blob/main/LICENSE`, rotulo: 'Licença' },
    ],
    nome: 'Projeto',
  },
];

export function Rodape() {
  return (
    <footer className="rodape">
      <div className="rodape-corpo">
        <div className="rodape-marca">
          <span className="brand">
            <span aria-hidden="true" className="brand-mark">
              P
            </span>
            PlenusDS
          </span>
          <p>Componentes React acessíveis, tokens e temas para construir interfaces web consistentes.</p>
        </div>
        {GRUPOS.map((grupo) => (
          <nav aria-label={grupo.nome} className="rodape-grupo" key={grupo.nome}>
            <h2>{grupo.nome}</h2>
            <ul>
              {grupo.links.map((link) => {
                const externo = link.href.startsWith('https://');

                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      rel={externo ? 'noreferrer' : undefined}
                      target={externo ? '_blank' : undefined}
                    >
                      {link.rotulo}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
      <p className="rodape-base">v{version} · Plenus Design System, by Plenustech</p>
    </footer>
  );
}
