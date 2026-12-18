import { beforeAll, describe, expect, it } from 'vitest'
import variant from '@jitl/quickjs-wasmfile-release-sync'
import { DEFAULT_LIMITS, loadQuickJS, runCase, type Codecs, type QuickJSWASMModule } from './index.ts'

let quickjs: QuickJSWASMModule
beforeAll(async () => {
  quickjs = await loadQuickJS(variant)
})

const run = (source: string, args: unknown[] = [], ms = 1000, extra: Partial<typeof DEFAULT_LIMITS> = {}) =>
  runCase(quickjs, { source, entry: 'solve', args, limits: { ...DEFAULT_LIMITS, ...extra, deadline: Date.now() + ms } })

describe('runCase', () => {
  it('calls the exported function with JSON arguments', () => {
    const out = run('export function solve(a, b) { return a.map((x) => x + b) }', [[1, 2], 3])
    expect(out).toMatchObject({ outcome: 'returned', value: [4, 5] })
  })

  it('captures bounded console output', () => {
    const out = run('export function solve() { console.log("hi", [1], {a: 1}); return 0 }')
    expect(out.stdout).toBe('hi [1] {"a":1}')
    const flood = run('export function solve() { for (let i = 0; i < 1e5; i++) console.log("x".repeat(100)); return 0 }', [], 5000, {
      outputBytes: 1024,
    })
    expect(flood.stdout.length).toBeLessThan(1200)
    expect(flood.stdout).toContain('output truncated')
  })

  it('stops an infinite loop at the deadline', () => {
    const out = run('export function solve() { while (true) {} }', [], 200)
    expect(out.outcome).toBe('timeout')
  })

  it('stops an infinite loop at module top level', () => {
    expect(run('while (true) {}\nexport function solve() {}', [], 200).outcome).toBe('timeout')
  })

  // A generous deadline: memory runs out in well under a second, but a loaded
  // full run once took 7.6s and reported 'timeout'. The run still ends as soon
  // as memory does.
  it('reports memory exhaustion separately', { timeout: 30_000 }, () => {
    const out = run('export function solve() { const a = []; while (true) a.push(new Array(1e5).fill(1)) }', [], 30_000, {
      memoryBytes: 16 * 1024 * 1024,
    })
    expect(out.outcome).toBe('memory')
  })

  it('reports thrown errors with their message', () => {
    const out = run('export function solve() { throw new RangeError("nope") }')
    expect(out).toMatchObject({ outcome: 'threw' })
    expect(out.outcome === 'threw' && out.error).toContain('RangeError: nope')
  })

  it('reports deep recursion as an error, not a crash', () => {
    const out = run('export function solve() { const f = (n) => f(n + 1) + 1; return f(0) }')
    expect(out.outcome).toBe('threw')
  })

  it('has no network, timers or imports', () => {
    expect(run('export function solve() { return [typeof fetch, typeof setTimeout, typeof XMLHttpRequest, typeof WebSocket] }')).toMatchObject({
      outcome: 'returned',
      value: ['undefined', 'undefined', 'undefined', 'undefined'],
    })
    const imported = run('import fs from "fs"\nexport function solve() { return 1 }')
    expect(imported.outcome).toBe('threw')
  })

  it('explains a missing export and a missing return', () => {
    const missing = run('function solve() { return 1 }')
    expect(missing.outcome === 'threw' && missing.error).toContain('must export a function named solve')
    const noReturn = run('export function solve() { }')
    expect(noReturn.outcome === 'threw' && noReturn.error).toContain('returned undefined')
  })

  it('counts steps the same way every run, and only for the call itself', () => {
    const quadratic = 'export function solve(n) { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c++; return c }'
    const steps = (n: number) => {
      const out = run(quadratic, [n], 10_000)
      return out.outcome === 'returned' ? out.steps : -1
    }
    expect(steps(400)).toBe(steps(400))
    // Doubling n quadruples the work.
    expect(steps(800) / steps(400)).toBeCloseTo(4, 0)
    // Loading the module isn't counted: only the call is.
    const heavyLoad = run('for (let i = 0; i < 1e6; i++) {}\nexport function solve() { return 1 }')
    expect(heavyLoad).toMatchObject({ outcome: 'returned', steps: 0 })
  })

  it('awaits async solutions', () => {
    expect(run('export async function solve(x) { await null; return x * 2 }', [21])).toMatchObject({
      outcome: 'returned',
      value: 42,
    })
    const rejected = run('export async function solve() { throw new Error("later") }')
    expect(rejected.outcome === 'threw' && rejected.error).toContain('Error: later')
  })

  it('keeps working after abnormal endings (no module abort)', () => {
    // The shared test setup fails this test if QuickJS prints "Aborted(...)".
    run('export function solve() { const f = (n) => f(n + 1) + 1; return f(0) }')
    run('export function solve() { while (true) {} }', [], 100)
    expect(run('export function solve() { return 7 }')).toMatchObject({ outcome: 'returned', value: 7 })
  })

  it('keeps a safety margin above the 1,000-level recursion budget (see docs/authoring.md)', () => {
    // The ceiling depends on the host's stack (it differs between Node builds and browsers).
    const reaches = (n: number) =>
      run('export function solve(n) { const f = (k) => (k === 0 ? 0 : 1 + f(k - 1)); return f(n) }', [n], 3000).outcome === 'returned'
    let low = 0
    let high = 20_000
    while (low < high) {
      const mid = Math.ceil((low + high) / 2)
      if (reaches(mid)) low = mid
      else high = mid - 1
    }
    console.log(`QuickJS recursion ceiling on this host: ${low} nested calls`)
    expect(low).toBeGreaterThanOrEqual(1_250)
  })

  it('isolates state between cases', () => {
    const source = 'globalThis.count = (globalThis.count ?? 0) + 1; export function solve() { return globalThis.count }'
    expect(run(source)).toMatchObject({ value: 1 })
    expect(run(source)).toMatchObject({ value: 1 })
  })

  it('does not let a solution mutate the caller’s arguments', () => {
    const args = [[3, 1, 2]]
    run('export function solve(a) { a.sort(); return a }', args)
    expect(args).toEqual([[3, 1, 2]])
  })

  describe('linked lists and trees', () => {
    const go = (source: string, args: unknown[], codecs: Codecs) =>
      runCase(quickjs, { source, entry: 'solve', args, codecs, limits: { ...DEFAULT_LIMITS, deadline: Date.now() + 1000 } })
    const list: Codecs = { params: ['list'], returns: 'list' }
    const tree: Codecs = { params: ['tree'], returns: 'tree' }

    it('builds a real linked list and encodes the returned one', () => {
      const reverse = `export function solve(head) {
        let prev = null
        while (head) { const next = head.next; head.next = prev; prev = head; head = next }
        return prev
      }`
      expect(go(reverse, [[1, 2, 3]], list)).toMatchObject({ outcome: 'returned', value: [3, 2, 1] })
      expect(go(reverse, [[]], list)).toMatchObject({ outcome: 'returned', value: [] })
      expect(go('export function solve(h) { return new ListNode(7, h) }', [[8]], list)).toMatchObject({ value: [7, 8] })
    })

    it('reports a returned cycle or a non-node instead of hanging', () => {
      const cyclic = go('export function solve(h) { h.next.next = h; return h }', [[1, 2]], list)
      expect(cyclic.outcome === 'threw' && cyclic.error).toContain('cycle')
      const wrong = go('export function solve(h) { return [1, 2] }', [[1, 2]], list)
      expect(wrong.outcome === 'threw' && wrong.error).toContain('Expected a ListNode or null')
    })

    it('round-trips level-order trees with gaps', () => {
      const identity = 'export function solve(root) { return root }'
      for (const t of [[], [1], [1, 2], [1, null, 3], [5, 3, 8, null, 4, 7], [1, 2, 3, 4, null, null, 7]])
        expect(go(identity, [t], tree)).toMatchObject({ outcome: 'returned', value: t })
      const depth = `export function solve(root) { return root === null ? 0 : 1 + Math.max(solve(root.left), solve(root.right)) }`
      expect(go(depth, [[1, null, 2, null, 3]], { params: ['tree'], returns: 'json' })).toMatchObject({ value: 3 })
    })

    it('only defines the helpers a signature uses', () => {
      const probe = 'export function solve() { return [typeof ListNode, typeof TreeNode] }'
      expect(run(probe)).toMatchObject({ value: ['undefined', 'undefined'] })
      expect(go(probe, [[]], { params: ['list'], returns: 'json' })).toMatchObject({ value: ['function', 'undefined'] })
    })

    it('a returned tree that shares a node is rejected', () => {
      const out = go('export function solve(r) { r.left = r.right = new TreeNode(2); return r }', [[1]], tree)
      expect(out.outcome === 'threw' && out.error).toContain('same node twice')
    })
  })

  describe('classes', () => {
    const calls = (source: string, ctor: unknown[], list: unknown[][], voidMethods = ['put'], ms = 1000) =>
      runCase(quickjs, {
        source,
        entry: 'Box',
        args: [ctor, list],
        codecs: { params: ['json', 'json'], returns: 'json' },
        classEntry: { voidMethods },
        limits: { ...DEFAULT_LIMITS, deadline: Date.now() + ms },
      })
    const box = `export class Box {
      constructor(start) { this.items = [start] }
      put(x) { this.items.push(x); return this }
      all() { return this.items }
      get(i) { return this.items[i] }
      fail() { throw new RangeError('nope') }
    }`

    it('constructs the class, makes each call in order and ignores what void methods return', () => {
      const out = calls(box, [1], [['put', 2], ['get', 1], ['put', 3], ['get', 0]])
      expect(out).toMatchObject({ outcome: 'returned', value: { results: [null, 2, null, 1] } })
    })

    it('copies each result when it is returned, so later calls cannot change it', () => {
      const out = calls(box, [1], [['all'], ['put', 2], ['all']])
      expect(out).toMatchObject({ value: { results: [[1], null, [1, 2]] } })
    })

    it('reports the call that threw, with the results before it', () => {
      const out = calls(box, [1], [['get', 0], ['fail'], ['get', 0]])
      expect(out).toMatchObject({ outcome: 'returned', value: { results: [1], error: { call: 2 } } })
      expect(out.outcome === 'returned' && JSON.stringify(out.value)).toContain('RangeError: nope')
    })

    it('reports a throwing constructor as call 0', () => {
      const out = calls('export class Box { constructor() { throw new Error("no") } }', [], [['get', 0]])
      expect(out).toMatchObject({ value: { results: [], error: { call: 0 } } })
    })

    it('reports a missing method and a forgotten return at the call', () => {
      expect(calls(box, [1], [['size']])).toMatchObject({ value: { results: [], error: { call: 1, message: expect.stringContaining('Box has no method named size') } } })
      expect(calls(box, [1], [['get', 5]])).toMatchObject({ value: { error: { call: 1, message: expect.stringContaining('get returned undefined') } } })
    })

    it('asks for an exported class when there is none', () => {
      const out = calls('export function solve() {}', [], [['get', 0]])
      expect(out.outcome === 'threw' && out.error).toContain('export a class named Box')
    })

    it('ends the case on an engine error such as a stack overflow, as a function would', () => {
      const out = calls('export class Box { deep(n) { return n === 0 ? 0 : 1 + this.deep(n - 1) } }', [], [['deep', 1e6]], [])
      expect(out.outcome).toBe('threw')
      expect(out.outcome === 'threw' && out.error).toMatch(/stack/i)
    })

    it('still stops an endless call at the deadline', () => {
      const out = calls('export class Box { spin() { while (true) {} } }', [], [['spin']], [], 200)
      expect(out.outcome).toBe('timeout')
    })
  })
})
