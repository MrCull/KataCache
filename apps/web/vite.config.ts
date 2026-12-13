import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { emitSwaConfig } from '../../scripts/emit-swa-config.ts'
import { webConfig } from '../../scripts/swa-config.ts'
import { parseOriginRule } from '../../packages/contracts/src/origins.ts'

// Exact origin of the runner site. Defaults suit local development and the
// e2e harness, which serve the app on localhost:5173 and the runner on
// 127.0.0.1:5174 (two distinct origins and sites).
const runnerOrigin = process.env.RUNNER_ORIGIN ?? 'http://127.0.0.1:5174'
if (parseOriginRule(runnerOrigin).wildcard) throw new Error('RUNNER_ORIGIN must be exact')

export default defineConfig({
  define: {
    __RUNNER_ORIGIN__: JSON.stringify(runnerOrigin),
    __APP_BUILD__: JSON.stringify(process.env.BUILD_ID ?? 'dev'),
    __APP_BUILT_AT__: JSON.stringify(new Date().toISOString()),
  },
  build: { target: 'es2023', sourcemap: true },
  plugins: [vue(), emitSwaConfig(() => webConfig({ runnerOrigin }))],
})
