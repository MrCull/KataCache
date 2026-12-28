import variant from '@jitl/quickjs-wasmfile-release-sync'
import { beforeAll, describe, expect, it } from 'vitest'
import { DEFAULT_LIMITS, loadQuickJS, runCase, type QuickJSWASMModule } from './index.ts'

let quickjs: QuickJSWASMModule
beforeAll(async () => {
  quickjs = await loadQuickJS(variant)
})

const run = (code: string, { source = 'export const f = (x) => x', disabled = [] as string[] } = {}) =>
  runCase(quickjs, { source, entry: 'f', args: [code], script: { disabled }, limits: { ...DEFAULT_LIMITS, deadline: Date.now() + 3000 } })
const value = (code: string, options?: Parameters<typeof run>[1]) => {
  const out = run(code, options)
  return out.outcome === 'returned' ? out.value : out
}

describe('script cases', () => {
  it('runs a test that uses the learner’s export', () => {
    expect(value('return f({ a: [1, null] })')).toEqual({ a: [1, null] })
  })

  it('fires timers in order on a clock that takes no real time', () => {
    const started = performance.now()
    const code = `const log = []
const start = Date.now()
const note = (name) => log.push(name + '@' + (Date.now() - start))
setTimeout(note, 60000, 'b')
setTimeout(note, 10, 'a')
setTimeout(note, 60000, 'c')
const id = setInterval(note, 25000, 'tick')
clearTimeout(setTimeout(note, 5, 'never'))
await wait(60000)
clearInterval(id)
await wait(60000)
return log`
    expect(value(code)).toEqual(['a@10', 'tick@25000', 'tick@50000', 'b@60000', 'c@60000'])
    expect(performance.now() - started).toBeLessThan(2000)
  })

  it('finishes pending promises before the next timer', () => {
    expect(value(`const log = []
setTimeout(() => log.push('timer'), 0)
Promise.resolve().then(() => log.push('one')).then(() => log.push('two'))
await wait(0)
return log`)).toEqual(['one', 'two', 'timer'])
  })

  it('keeps every kind of clock together', () => {
    expect(value(`const d = Date.now()
const p = performance.now()
const n = new Date().getTime()
await wait(500)
return [Date.now() - d, performance.now() - p, new Date().getTime() - n, new Date(0).getTime(), new Date() instanceof Date, typeof Date()]`)).toEqual([500, 500, 500, 0, true, 'string'])
  })

  it('explains a promise that never settles, a timer that is never cleared, and a bad callback', () => {
    expect(run('await f(new Promise(() => {}))\nreturn 1')).toMatchObject({ outcome: 'threw', error: expect.stringContaining('never finished') })
    expect(run('setInterval(() => {}, 1)\nawait f(new Promise(() => {}))\nreturn 1')).toMatchObject({ outcome: 'threw', error: expect.stringContaining('never cleared') })
    expect(run('setTimeout(f(undefined), 1)\nreturn 1')).toMatchObject({ outcome: 'threw', error: expect.stringContaining('setTimeout needs a function') })
  })

  it('reports an error thrown from a timer', () => {
    expect(run("setTimeout(() => { throw new Error('late') }, 5)\nawait wait(10)\nreturn f(1)")).toMatchObject({ outcome: 'threw', error: expect.stringContaining('late') })
    // The engine still works afterwards.
    expect(value('return f(2)')).toBe(2)
  })

  it('shows what JSON would lose', () => {
    expect(value('const loop = []\nloop.push(loop)\nreturn [undefined, NaN, () => 1, new Map(), new Error("no"), Promise.resolve(), loop, [, 1]]')).toEqual([
      '‹undefined›', '‹NaN›', '‹function›', '‹Map›', '‹Error: no›', '‹Promise›', ['‹circular›'], ['‹undefined›', 1],
    ])
    expect(value('return Object.assign(Object.create(null), { constructor: 1 })')).toEqual({ constructor: 1 })
  })

  it('switches off built-ins by name', () => {
    const disabled = ['Promise.all', 'Array.prototype.flat']
    expect(run('return await Promise.all([f(1)])', { disabled })).toMatchObject({ outcome: 'threw', error: expect.stringContaining('Promise.all is switched off') })
    expect(run('return [[f(1)]].flat()', { disabled })).toMatchObject({ outcome: 'threw', error: expect.stringContaining('Array.prototype.flat is switched off') })
    expect(value('return [[f(1)]].flat()')).toEqual([1])
  })

  it('stops a loop that never ends', () => {
    const out = runCase(quickjs, { source: 'export const f = () => { while (true) {} }', entry: 'f', args: ['return f()'], script: { disabled: [] }, limits: { ...DEFAULT_LIMITS, deadline: Date.now() + 100 } })
    expect(out.outcome).toBe('timeout')
  })
})
