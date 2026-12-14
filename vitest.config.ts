import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Component tests mount .vue files (Vue Test Utils in happy-dom, chosen per file
  // with a `@vitest-environment happy-dom` comment). See docs/decisions/2026-12-14-component-tests.md.
  plugins: [vue()],
  test: {
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts', 'scripts/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    setupFiles: ['scripts/vitest-setup.ts'],
  },
})
