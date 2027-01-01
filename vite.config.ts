import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { entradasDosIcones, iconesPorModulo } from './scripts/icones-por-modulo.ts';

// So o modulo com hook, contexto ou portal e do cliente; o resto segue utilizavel num Server Component.
const usaApiDoCliente = /\b(use[A-Z]\w*|createContext|createPortal|flushSync)\b/;

const marcaModulosDoCliente: Plugin = {
  name: 'marca-modulos-do-cliente',
  // Sem os comentarios: o empacotador escreve neles o caminho do modulo, e `hooks/useSelection` passaria por um hook.
  renderChunk: (code) =>
    usaApiDoCliente.test(code.replace(/^\s*\/\/.*$/gm, '')) ? { code: `'use client';\n${code}`, map: null } : null,
};

export default defineConfig({
  plugins: [iconesPorModulo, react(), marcaModulosDoCliente],
  build: {
    // O erro no consumidor aponta arquivo e linha da fonte; o mapa nao leva o codigo, que fica fora do pacote.
    sourcemap: true,
    // Um .css por modulo: `finaliza-pacote` monta deles as folhas por componente e a folha inteira.
    cssCodeSplit: true,
    // Os navegadores do `browserslist`, que o Vite nao le: sem isto, ele converte `light-dark()` e as propriedades
    // logicas para navegadores mais antigos.
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5', 'ios17.5'],
    lib: {
      // A suite de icones e uma entrada propria, publicada em `@plenustech/design-system/icons`, e cada icone dela
      // tem ainda o proprio modulo, em `@plenustech/design-system/icons/<Nome>`.
      entry: { index: 'src/index.ts', icons: 'src/icons.ts', ...entradasDosIcones },
      formats: ['es', 'cjs'],
      // A extensao decide o formato: com `type: module` no pacote, um `.js`
      // e lido como ESM, e o bundle CommonJS nao exportaria nada.
      fileName: (format, modulo) => `${modulo}.${format === 'es' ? 'js' : 'cjs'}`,
    },
    rolldownOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', /^@react-aria\//, /^@internationalized\//, /^d3-/],
      // Um modulo por arquivo: num arquivo so, o empacotador do consumidor poe na primeira visita tudo o que
      // qualquer tela carregada sob demanda usa da biblioteca.
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        exports: 'named',
        sourcemapExcludeSources: true,
        strict: true,
        // Com os comandos unidos por virgula, o Vite deixa uma virgula solta ao tirar os `require` de CSS, e a entrada
        // CommonJS nao carrega.
        minify: { compress: { sequences: false }, mangle: true },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/components/icons/suite.tsx', 'src/**/*.d.ts'],
    },
  },
});
