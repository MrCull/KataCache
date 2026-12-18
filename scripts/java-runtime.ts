/**
 * Serves teavm-javac (OpenJDK javac plus TeaVM, compiled to WebAssembly GC) from
 * the runner's own origin, under /assets/java-<version>/. The files come from the
 * npm package @browserrun/java, which repackages teavm.org's playground build; the
 * build refuses them unless they match the checksums below. TeaVM's loader builds
 * functions from strings, which the runner's CSP forbids, so `patchLoader` rewrites
 * those few spots as closures, and makes it work in Safari (docs/decisions/2026-12-18-java.md).
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

export const JAVA_VERSION = '0.1.0'

/** SHA-256 of teavm.org's files, as published with @browserrun/java (runtimes/java/SHA256SUMS in its repository). */
const SHA256: Record<string, string> = {
  'compiler.wasm': 'a79245353ac623df4fde5740bb2bedacedc9c98544253f01aa4b63268f9cb8ba',
  'compiler.wasm-runtime.js': '75b2b94394f162c384d42d540836375cdbb0207e6e5605b92a18ce56eb158741',
  'compile-classlib-teavm.bin': '4ed72de9e6ea1b58adfaa1b75c30379d7bccde71c529f795df383d62045367d9',
  'runtime-classlib-teavm.bin': 'e62ab99ce291a3379abc0756a1e80f4796f00c60fee655e488b82e37b469d5b7',
}

/** The files as served: the loader is patched and renamed, the rest are as published. */
export function javaFiles(from: string): Map<string, Buffer> {
  const dir = dirname(createRequire(join(from, 'package.json')).resolve('@browserrun/java/package.json'))
  const files = new Map<string, Buffer>()
  for (const [name, sum] of Object.entries(SHA256)) {
    const bytes = readFileSync(join(dir, name))
    if (createHash('sha256').update(bytes).digest('hex') !== sum) throw new Error(`@browserrun/java: ${name} does not match its published checksum`)
    files.set(name === 'compiler.wasm-runtime.js' ? 'loader.js' : name, name === 'compiler.wasm-runtime.js' ? Buffer.from(patchLoader(bytes.toString('utf8'))) : bytes)
  }
  return files
}

/**
 * TeaVM's loader calls `new Function` for global lookups, JS interop wrappers and
 * `@JSBody` methods. The compiler's only `@JSBody` methods return a parameter or
 * `new Array(size)`, so those are recognised; any other body fails when called.
 */
export function patchLoader(source: string): string {
  let s = source
  const replaceOnce = (from: string, to: string) => {
    const at = s.indexOf(from)
    if (at < 0 || s.includes(from, at + 1)) throw new Error(`TeaVM loader: expected exactly one ${from.slice(0, 50)}`)
    s = s.slice(0, at) + to + s.slice(at + from.length)
  }
  const replaceSpan = (start: string, end: string, to: string) => {
    const at = s.indexOf(start)
    const stop = s.indexOf(end, at)
    if (at < 0 || stop < 0 || s.includes(start, at + 1)) throw new Error(`TeaVM loader: expected exactly one ${start.slice(0, 50)}`)
    s = s.slice(0, at) + to + s.slice(stop + end.length)
  }
  const lookup = 'e=>e.split(".").reduce((o,k)=>o[k],globalThis)'
  replaceOnce('let S=function(e){let t=n.get(e);if(typeof t==="undefined"){t=new Function("return "+e+";");n.set(e,t)}return t()};', `let S=${lookup};`)
  replaceOnce('let D=function(e,t){new Function("value",e+" = value;")(t)};', 'let D=function(e,t){let p=e.split("."),k=p.pop();p.reduce((o,k)=>o[k],globalThis)[k]=t};')
  replaceSpan('function A(t){', ';`)(j,t)}', 'function A(t){return function(...e){try{return t(...e)}catch(e){j(e)}}}')
  replaceSpan('function C(e,t){', '`)(t)}', 'function C(e,t){return function(n,r){return t.call(this,n,r)}}')
  replaceSpan('defineMethod(e,t,n){', ';`)(j,n)}', 'defineMethod(e,t,n){e.prototype[t]=function(...r){try{return n(this,...r)}catch(e){j(e)}}}')
  // Safari's WebAssembly.Module.imports throws on the compiler's module ("unable to produce import
  // descriptors"). The loader only reads it to find imported JS-module globals, which neither the
  // compiler nor the learner's program has, so a module whose imports can't be listed has none to load.
  replaceOnce(
    'async function h(t,a){let r=[];let l={};for(let{module:o,name:e,kind:n}of WebAssembly.Module.imports(t)){',
    'async function h(t,a){let r=[];let l={};let q;try{q=WebAssembly.Module.imports(t)}catch(e){return}for(let{module:o,name:e,kind:n}of q){',
  )
  replaceSpan(
    'let k=[];for(let r=0;r<32;++r){',
    'k.push(n)}',
    'let jsBody=(...p)=>{let b=p.pop(),m=/^return (new Array\\()?([A-Za-z_$][\\w$]*)\\)?;$/.exec(b),i=m?p.indexOf(m[2]):-1;' +
      'if(i<0)return()=>{throw new Error("Unsupported @JSBody: "+b)};return m[1]?(...a)=>new Array(a[i]):(...a)=>a[i]};' +
      'for(let r=0;r<32;++r){o.teavmJso["createFunction"+r]=jsBody;o.teavmJso["bindFunction"+r]=(e,...t)=>e.bind(null,...t);' +
      'o.teavmJso["callFunction"+r]=(f,...a)=>{try{return f(...a)}catch(e){v(e)}};' +
      'o.teavmJso["callMethod"+r]=(i,m,...a)=>{try{return i!==null?i[m](...a):S(m)(...a)}catch(e){v(e)}};' +
      'o.teavmJso["construct"+r]=(c,...a)=>{try{return new c(...a)}catch(e){v(e)}};o.teavmJso["arrayOf"+r]=(...a)=>a}',
  )
  if (/new Function|\beval\(/.test(s)) throw new Error('TeaVM loader: still builds code from strings')
  return s
}

const TYPES: Record<string, string> = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.bin': 'application/octet-stream' }

/**
 * The patched loader's served name carries a hash of its content. The asset path is cached
 * as immutable, so a browser that kept an older patch (one that broke Java on Safari) must
 * be sent a new name to fetch the new one.
 */
export function javaLoaderName(from: string): string {
  return `loader-${createHash('sha256').update(javaFiles(from).get('loader.js')!).digest('hex').slice(0, 12)}.js`
}

export function javaRuntime(from: string): Plugin {
  const prefix = `/assets/java-${JAVA_VERSION}/`
  let files: Map<string, Buffer> | undefined
  const load = () => (files ??= new Map([...javaFiles(from)].map(([name, bytes]) => [name === 'loader.js' ? javaLoaderName(from) : name, bytes])))
  return {
    name: 'self-host-java',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.startsWith(prefix) ? req.url.slice(prefix.length) : undefined
        const bytes = name ? load().get(name) : undefined
        if (!name || !bytes) return next()
        res.setHeader('Content-Type', TYPES[name.slice(name.lastIndexOf('.'))] ?? 'application/octet-stream')
        res.end(bytes)
      })
    },
    generateBundle() {
      for (const [name, source] of load()) this.emitFile({ type: 'asset', fileName: `${prefix.slice(1)}${name}`, source })
    },
  }
}
