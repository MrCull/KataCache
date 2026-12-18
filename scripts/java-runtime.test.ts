import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { javaFiles, javaLoaderName } from './java-runtime.ts'

describe('the self-hosted Java compiler', () => {
  it('checks every file against its checksum and patches the loader so it builds no code from strings', () => {
    const files = javaFiles(new URL('../apps/runner/', import.meta.url).pathname)
    expect([...files.keys()].sort()).toEqual(['compile-classlib-teavm.bin', 'compiler.wasm', 'loader.js', 'runtime-classlib-teavm.bin'])
    const loader = files.get('loader.js')!.toString('utf8')
    expect(loader).not.toMatch(/new Function|\beval\(/)
    expect(loader).toContain('export{s as load')
    // Safari throws when listing the compiler's imports; the loader must survive that.
    expect(loader).toContain('try{q=WebAssembly.Module.imports(t)}catch(e){return}')
  })
  it('serves the loader under a name that changes with its content, so cached browsers fetch a new patch', () => {
    const from = new URL('../apps/runner/', import.meta.url).pathname
    const hash = createHash('sha256').update(javaFiles(from).get('loader.js')!).digest('hex')
    expect(javaLoaderName(from)).toBe(`loader-${hash.slice(0, 12)}.js`)
  })
})
