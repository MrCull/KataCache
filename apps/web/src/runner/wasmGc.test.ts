import { expect, it } from 'vitest'
import { supportsWasmGc } from './wasmGc.ts'

it('detects WebAssembly GC, which Node 22 supports', () => {
  expect(supportsWasmGc()).toBe(true)
})
