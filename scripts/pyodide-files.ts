/**
 * Serves Pyodide's runtime files from the runner's own origin, under
 * /pyodide/<version>/, so Python needs no CDN and the runner's CSP stays
 * `'self'`. Dev serves them from node_modules; a build copies them into dist.
 */
import { createReadStream, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

/** What loadPyodide fetches when no extra packages are loaded. */
const FILES = ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']
const TYPES: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.zip': 'application/zip',
  '.json': 'application/json',
}

export function pyodideDir(from: string): string {
  return dirname(createRequire(join(from, 'package.json')).resolve('pyodide/package.json'))
}

export function pyodideVersion(from: string): string {
  return (JSON.parse(readFileSync(join(pyodideDir(from), 'package.json'), 'utf8')) as { version: string }).version
}

export function pyodideFiles(from: string): Plugin {
  const dir = pyodideDir(from)
  const prefix = `/pyodide/${pyodideVersion(from)}/`
  return {
    name: 'pyodide-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.startsWith(prefix) ? req.url.slice(prefix.length).split('?')[0] : undefined
        if (!name || !FILES.includes(name)) return next()
        res.setHeader('Content-Type', TYPES[name.slice(name.lastIndexOf('.'))] ?? 'application/octet-stream')
        createReadStream(join(dir, name)).pipe(res)
      })
    },
    generateBundle() {
      for (const name of FILES) this.emitFile({ type: 'asset', fileName: `${prefix.slice(1)}${name}`, source: readFileSync(join(dir, name)) })
    },
  }
}
