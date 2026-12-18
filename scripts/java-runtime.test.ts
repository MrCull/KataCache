import { describe, expect, it } from 'vitest'
import { javaFiles } from './java-runtime.ts'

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
})
