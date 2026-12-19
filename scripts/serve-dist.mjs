#!/usr/bin/env node
/**
 * Tiny static server that emulates the parts of Azure Static Web Apps we rely
 * on: `globalHeaders`, per-route `headers` and `redirect`, `navigationFallback` (with
 * `exclude`), a `responseOverrides` rewrite for 404 and `mimeTypes`, all read
 * from the built staticwebapp.config.json.
 * Used by Playwright so tests exercise the exact headers we deploy.
 *
 * Usage: node scripts/serve-dist.mjs --root apps/web/dist --port 5173 [--host localhost]
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    root: { type: 'string' },
    port: { type: 'string' },
    host: { type: 'string', default: 'localhost' },
  },
})
if (!values.root || !values.port) {
  console.error('Usage: serve-dist.mjs --root <dir> --port <n> [--host <h>]')
  process.exit(2)
}

const root = resolve(values.root)
const configPath = join(root, 'staticwebapp.config.json')
const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, 'utf8')) : {}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.map': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
  ...(config.mimeTypes ?? {}),
}

/** SWA-style glob: `*` matches anything (including `/`), `{a,b}` alternates. */
function globToRegExp(glob) {
  let out = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*') out += '.*'
    else if (c === '{') {
      const end = glob.indexOf('}', i)
      out += '(' + glob.slice(i + 1, end).split(',').map(escape).join('|') + ')'
      i = end
    } else out += escape(c)
  }
  return new RegExp('^' + out + '$')
}
function escape(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const routes = (config.routes ?? []).map((r) => ({ re: globToRegExp(r.route), headers: r.headers ?? {}, redirect: r.redirect, statusCode: r.statusCode }))
const fallback = config.navigationFallback
const excludes = (fallback?.exclude ?? []).map(globToRegExp)

function headersFor(path) {
  const headers = { ...(config.globalHeaders ?? {}) }
  for (const r of routes) if (r.re.test(path)) Object.assign(headers, r.headers)
  return headers
}

async function fileAt(urlPath) {
  const full = normalize(join(root, urlPath))
  if (full !== root && !full.startsWith(root + sep)) return null
  try {
    const s = await stat(full)
    if (s.isFile()) return full
    if (s.isDirectory()) {
      const index = join(full, 'index.html')
      if ((await stat(index).catch(() => null))?.isFile()) return index
    }
  } catch {
    // Missing file: fall through to the SPA fallback or a 404.
  }
  return null
}

const server = createServer(async (req, res) => {
  let path
  try {
    path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
  } catch {
    res.writeHead(400).end()
    return
  }
  // The first matching route wins, as on SWA. Its redirect drops the query
  // string: SWA isn't documented to keep it, so tests mustn't rely on it.
  const moved = routes.find((r) => r.re.test(path))
  if (moved?.redirect) {
    res.writeHead(moved.statusCode ?? 302, { ...(config.globalHeaders ?? {}), Location: moved.redirect })
    res.end()
    return
  }
  let file = await fileAt(path)
  let status = 200
  let headerPath = path
  if (!file && fallback && !excludes.some((re) => re.test(path))) {
    file = await fileAt(fallback.rewrite)
    headerPath = fallback.rewrite
  }
  const notFound = config.responseOverrides?.['404']
  if (!file && notFound?.rewrite) {
    file = await fileAt(notFound.rewrite)
    headerPath = notFound.rewrite
    status = notFound.statusCode ?? 404
  }
  if (!file) {
    status = 404
    res.writeHead(status, { ...headersFor(path), 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
    return
  }
  const body = await readFile(file)
  res.writeHead(status, {
    ...headersFor(headerPath),
    ...headersFor(path),
    'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
  })
  res.end(req.method === 'HEAD' ? undefined : body)
})

server.listen(Number(values.port), values.host, () => {
  console.log(`Serving ${root} at http://${values.host}:${values.port}`)
})
