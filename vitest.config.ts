import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/**
 * DSH client packages ship loader-format browser bundles (`window.__ModuleLoader__.load`)
 * in `lib/client.js`, which Vitest cannot import as ESM. Resolve the client subpaths to the
 * published source entries instead, as DSH's own tsconfig paths do.
 */
function dshClientSource(name: string): string {
  return fileURLToPath(new URL(`./packages/client/node_modules/@deepseek-ai/${name}/src/client/index.ts`, import.meta.url))
}

export default defineConfig({
  resolve: {
    alias: [
      // Subpath entries first: a bare package alias must not capture the `/client` specifier.
      { find: '@deepseek-ai/dsh-client-ui-primitives/client', replacement: dshClientSource('dsh-client-ui-primitives') },
      { find: '@deepseek-ai/dsh-client-ui-slots/client', replacement: dshClientSource('dsh-client-ui-slots') },
      { find: '@deepseek-ai/dsh-client-ui-primitives', replacement: dshClientSource('dsh-client-ui-primitives') },
      { find: '@deepseek-ai/dsh-client-ui-slots', replacement: dshClientSource('dsh-client-ui-slots') },
      {
        find: '@deepseek-ai/dsh-client-test-runtime',
        replacement: fileURLToPath(new URL('./packages/client/tests/support/dsh-test-runtime.tsx', import.meta.url)),
      },
    ],
  },
  test: {
    include: ['packages/*/tests/**/*.spec.{ts,tsx}'],
    environment: 'node',
    testTimeout: 30_000,
    server: {
      deps: {
        inline: [/@deepseek-ai\//],
      },
    },
  },
})
