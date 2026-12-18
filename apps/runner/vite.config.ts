import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { defineConfig } from 'vite'
import { emitSwaConfig } from '../../scripts/emit-swa-config.ts'
import { runnerConfig } from '../../scripts/swa-config.ts'
import { parseOriginList } from '../../packages/contracts/src/origins.ts'
import { javaLoaderName, javaRuntime } from '../../scripts/java-runtime.ts'

// Which app origins may frame this runner. Comma-separated; a leading `*.`
// wildcard is allowed for PR previews only. Defaults suit local development.
const appOrigins = process.env.APP_ORIGINS ?? 'http://localhost:5173'
parseOriginList(appOrigins) // fail the build early on a malformed list

const pythonDir = dirname(createRequire(import.meta.url).resolve('pyodide'))
const pythonFiles = ['pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'pyodide-lock.json', 'python_stdlib.zip']
const runnerBuild = process.env.BUILD_ID ?? 'dev'

export default defineConfig({
  define: {
    __APP_ORIGINS__: JSON.stringify(appOrigins),
    __RUNNER_BUILD__: JSON.stringify(runnerBuild),
    __JAVA_LOADER__: JSON.stringify(javaLoaderName(import.meta.dirname)),
  },
  build: { target: 'es2023', sourcemap: true },
  worker: { format: 'es' },
  plugins: [{
    name: 'self-host-python',
    configureServer(server) {
      server.middlewares.use('/assets/python-0.29.3', (req, res, next) => {
        const file = pythonFiles.find(f => req.url === '/' + f.replace('.mjs', '.js'))
        if (!file) return next()
        res.setHeader('Content-Type', file.endsWith('js') ? 'text/javascript' : file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream')
        res.end(readFileSync(join(pythonDir, file)))
      })
    },
    generateBundle() {
      for (const file of pythonFiles) {
        this.emitFile({ type: 'asset', fileName: 'assets/python-0.29.3/' + file.replace('.mjs', '.js'), source: readFileSync(join(pythonDir, file)) })
      }
    },
  }, javaRuntime(import.meta.dirname), emitSwaConfig(() => runnerConfig({ appOrigins }))],
})
