import { defineConfig } from 'vite'
import { emitSwaConfig } from '../../scripts/emit-swa-config.ts'
import { runnerConfig } from '../../scripts/swa-config.ts'
import { parseOriginList } from '../../packages/contracts/src/origins.ts'
import { pyodideFiles, pyodideVersion } from '../../scripts/pyodide-files.ts'

// Which app origins may frame this runner. Comma-separated; a leading `*.`
// wildcard is allowed for PR previews only. Defaults suit local development.
const appOrigins = process.env.APP_ORIGINS ?? 'http://localhost:5173'
parseOriginList(appOrigins) // fail the build early on a malformed list

const runnerBuild = process.env.BUILD_ID ?? 'dev'

export default defineConfig({
  define: {
    __APP_ORIGINS__: JSON.stringify(appOrigins),
    __RUNNER_BUILD__: JSON.stringify(runnerBuild),
    __PYODIDE_VERSION__: JSON.stringify(pyodideVersion(import.meta.dirname)),
  },
  build: { target: 'es2023', sourcemap: true },
  worker: { format: 'es' },
  // Pyodide loads its own runtime files at run time; Vite must not pre-bundle it.
  optimizeDeps: { exclude: ['pyodide'] },
  plugins: [pyodideFiles(import.meta.dirname), emitSwaConfig(() => runnerConfig({ appOrigins }))],
})
