import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

/**
 * Snapshot da API publicada: o que um consumidor enxerga em cada entrada e em cada modo de resolucao,
 * separado em execucao (valores) e tipo. Uso: `node scripts/check-exports.mjs [pacote.tgz] [--atualizar]`.
 * Sem tarball, empacota com `--ignore-scripts`.
 */

const raiz = resolve(import.meta.dirname, '..');
const arquivoSnapshot = resolve(import.meta.dirname, 'exports.snapshot.txt');
const atualizar = process.argv.includes('--atualizar');
const tarballArg = process.argv.slice(2).find((arg) => arg.endsWith('.tgz'));

const ENTRADAS = [
  ['.', '@plenustech/design-system'],
  ['./icons', '@plenustech/design-system/icons'],
  ['./icons/IconCheck', '@plenustech/design-system/icons/IconCheck'],
];

const MODOS = {
  bundler: {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    arquivo: 'consumidor.ts',
  },
  node16: { module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16, arquivo: 'consumidor.mts' },
  node10: {
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    arquivo: 'consumidor.ts',
  },
};

/** Erros de resolucao dentro dos `.d.ts` do pacote: o especificador sem extensao, por exemplo, so quebra no node16. */
const CODIGOS_DE_RESOLUCAO = new Set([2307, 2792, 2834, 2835]);

const base = resolve(raiz, 'node_modules/.cache/check-exports');
const pasta = resolve(base, `${process.pid}`);
const destino = resolve(pasta, 'node_modules/@plenustech/design-system');
let tarballTemporario;

function descompactar() {
  let tarball = tarballArg && resolve(tarballArg);

  if (!tarball) {
    mkdirSync(pasta, { recursive: true });
    const saida = execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', pasta], {
      cwd: raiz,
      encoding: 'utf8',
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'inherit'],
    });

    tarball = tarballTemporario = resolve(pasta, JSON.parse(saida.slice(saida.search(/^\[$/m)))[0].filename);
  }

  // package.json proprio do consumidor: sem ele o TS acharia o do repositorio e resolveria o pacote por autorreferencia, ao `dist/` do repositorio.
  writeFileSync(resolve(pasta, 'package.json'), '{"name":"consumidor-check-exports","private":true}');
  mkdirSync(destino, { recursive: true });
  // Pela entrada padrao: o tar do Git Bash toma `C:` por maquina remota, mesmo num caminho relativo entre discos.
  execFileSync('tar', ['-xzf', '-', '--strip-components=1'], {
    cwd: destino,
    input: readFileSync(tarball),
    stdio: 'pipe',
  });
}

function nomesDaEntrada(especificador, modo) {
  const { arquivo, ...opcoes } = MODOS[modo];
  const contexto = resolve(pasta, arquivo);
  const compilador = {
    ...opcoes,
    noEmit: true,
    strict: true,
    jsx: ts.JsxEmit.ReactJSX,
    types: [],
    lib: ['lib.esnext.d.ts', 'lib.dom.d.ts'],
  };
  const resolvido = ts.resolveModuleName(especificador, contexto, compilador, ts.sys).resolvedModule;

  if (!resolvido || !/\.d\.[cm]?ts$/.test(resolvido.resolvedFileName)) {
    return { naoResolve: true };
  }

  const programa = ts.createProgram({ rootNames: [resolvido.resolvedFileName], options: compilador });
  const verificador = programa.getTypeChecker();
  const fonte = programa.getSourceFile(resolvido.resolvedFileName);
  const modulo = verificador.getSymbolAtLocation(fonte);
  const valores = [];
  const tipos = [];

  for (const simbolo of verificador.getExportsOfModule(modulo)) {
    const real = simbolo.flags & ts.SymbolFlags.Alias ? verificador.getAliasedSymbol(simbolo) : simbolo;

    (real.flags & ts.SymbolFlags.Value ? valores : tipos).push(simbolo.name);
  }

  const erros = programa
    .getSourceFiles()
    .filter((arquivoFonte) => arquivoFonte.fileName.includes('/@plenustech/design-system/'))
    .flatMap((arquivoFonte) => programa.getSemanticDiagnostics(arquivoFonte))
    .filter((diagnostico) => CODIGOS_DE_RESOLUCAO.has(diagnostico.code))
    .map(
      (diagnostico) =>
        `${diagnostico.file.fileName.split('/@plenustech/design-system/')[1]}: ${ts.flattenDiagnosticMessageText(diagnostico.messageText, ' ')}`,
    );

  return { valores: valores.sort(), tipos: tipos.sort(), erros };
}

function montarSnapshot() {
  const linhas = [
    '# Gerado por scripts/check-exports.mjs; atualize com `node scripts/check-exports.mjs --atualizar`.',
    '# Cada entrada, por modo de resolucao do consumidor: nomes exportados em execucao e so como tipo.',
  ];
  const problemas = [];

  for (const [entrada, especificador] of ENTRADAS) {
    for (const modo of Object.keys(MODOS)) {
      const resultado = nomesDaEntrada(especificador, modo);

      linhas.push('', `## ${entrada} (${modo})`);

      if (resultado.naoResolve) {
        linhas.push('nao resolve');
        continue;
      }

      for (const erro of resultado.erros) {
        problemas.push(`${entrada} (${modo}): ${erro}`);
      }

      linhas.push(
        `### execucao (${resultado.valores.length})`,
        ...resultado.valores,
        `### tipo (${resultado.tipos.length})`,
        ...resultado.tipos,
      );
    }
  }

  return { texto: linhas.join('\n') + '\n', problemas };
}

/** Linhas de cada secao (`## entrada (modo)` com `### execucao` ou `### tipo`), indexadas pelo cabecalho sem a contagem. */
function secoes(texto) {
  const mapa = new Map();
  let entrada = '';
  let atual;

  for (const linha of texto.split('\n')) {
    if (linha.startsWith('## ')) {
      entrada = linha.slice(3);
      atual = new Set();
      mapa.set(entrada, atual);
    } else if (linha.startsWith('### ')) {
      atual = new Set();
      mapa.set(`${entrada} / ${linha.slice(4).replace(/ \(\d+\)$/, '')}`, atual);
    } else if (linha && !linha.startsWith('#') && atual) {
      atual.add(linha);
    }
  }

  return mapa;
}

function resumoDoDiff(salvo, atual, limitePorSecao = 10, limiteDeSecoes = 12) {
  const antes = secoes(salvo);
  const depois = secoes(atual);
  const listar = (sinal, nomes) =>
    nomes.length > limitePorSecao
      ? [
          ...nomes.slice(0, limitePorSecao).map((nome) => `  ${sinal} ${nome}`),
          `  ${sinal} ... e mais ${nomes.length - limitePorSecao}`,
        ]
      : nomes.map((nome) => `  ${sinal} ${nome}`);
  const blocos = [];

  for (const secao of new Set([...antes.keys(), ...depois.keys()])) {
    const a = antes.get(secao) ?? new Set();
    const d = depois.get(secao) ?? new Set();
    const rotulo = !antes.has(secao) ? ' secao nova' : !depois.has(secao) ? ' secao removida' : '';
    const sairam = [...a].filter((nome) => !d.has(nome));
    const entraram = [...d].filter((nome) => !a.has(nome));

    if (rotulo || sairam.length > 0 || entraram.length > 0) {
      blocos.push([`${secao}:${rotulo}`, ...listar('+', entraram), ...listar('-', sairam)]);
    }
  }

  return blocos.length > limiteDeSecoes
    ? [...blocos.slice(0, limiteDeSecoes).flat(), `... e mais ${blocos.length - limiteDeSecoes} secoes`]
    : blocos.flat();
}

let codigo = 0;

try {
  rmSync(base, { recursive: true, force: true });
  mkdirSync(pasta, { recursive: true });
  descompactar();

  const { texto, problemas } = montarSnapshot();

  if (problemas.length > 0) {
    console.error(
      'Tipos publicados com resolucao quebrada:\n' + problemas.map((problema) => `  - ${problema}`).join('\n'),
    );
    codigo = 1;
  }

  if (atualizar) {
    writeFileSync(arquivoSnapshot, texto);
    console.log(`Snapshot gravado em ${arquivoSnapshot.slice(raiz.length + 1).replaceAll('\\', '/')}.`);
  } else if (!existsSync(arquivoSnapshot)) {
    console.error('Snapshot ausente; rode com --atualizar.');
    codigo = 1;
  } else {
    const salvo = readFileSync(arquivoSnapshot, 'utf8').replaceAll('\r\n', '\n');

    if (salvo !== texto) {
      console.error(
        'A API publicada difere do snapshot (scripts/exports.snapshot.txt):\n' + resumoDoDiff(salvo, texto).join('\n'),
      );
      console.error('Se a mudanca e intencional, rode `node scripts/check-exports.mjs --atualizar` e revise o diff.');
      codigo = 1;
    } else {
      console.log('API publicada igual ao snapshot.');
    }
  }
} finally {
  rmSync(base, { recursive: true, force: true });
}

process.exit(codigo);
