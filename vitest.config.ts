import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Component tests mount .vue files (Vue Test Utils in happy-dom, chosen per file
  // with a `@vitest-environment happy-dom` comment). See docs/decisions/2026-12-14-component-tests.md.
  plugins: [vue()],
  // Build constants the app reads (see apps/web/vite.config.ts), with test values.
  define: {
    __RUNNER_ORIGIN__: JSON.stringify('http://127.0.0.1:5174'),
    __APP_BUILD__: JSON.stringify('test'),
    __APP_BUILT_AT__: JSON.stringify('2026-01-01T00:00:00.000Z'),
    __GA_ID__: JSON.stringify(''),
  },
  test: {
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts', 'scripts/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    setupFiles: ['scripts/vitest-setup.ts'],
  },
})
