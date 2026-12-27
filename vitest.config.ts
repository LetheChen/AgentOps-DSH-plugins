import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@deepseek-ai/dsh-client-test-runtime': fileURLToPath(
        new URL('./packages/client/tests/support/dsh-test-runtime.tsx', import.meta.url),
      ),
    },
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
