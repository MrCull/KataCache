import { beforeAll, describe, expect, it } from 'vitest'
import variant from '@jitl/quickjs-wasmfile-release-sync'
import { DEFAULT_LIMITS, loadQuickJS, runCase, type QuickJSWASMModule } from './index.ts'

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

  it('reports memory exhaustion separately', () => {
    const out = run('export function solve() { const a = []; while (true) a.push(new Array(1e5).fill(1)) }', [], 5000, {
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

  it('awaits async solutions', () => {
    expect(run('export async function solve(x) { await null; return x * 2 }', [21])).toMatchObject({
      outcome: 'returned',
      value: 42,
    })
    const rejected = run('export async function solve() { throw new Error("later") }')
    expect(rejected.outcome === 'threw' && rejected.error).toContain('Error: later')
  })

  it('keeps working after abnormal endings (no module abort)', () => {
    const errors: string[] = []
    const original = console.error
    console.error = (...a: unknown[]) => void errors.push(a.join(' '))
    try {
      run('export function solve() { const f = (n) => f(n + 1) + 1; return f(0) }')
      run('export function solve() { while (true) {} }', [], 100)
      expect(run('export function solve() { return 7 }')).toMatchObject({ outcome: 'returned', value: 7 })
    } finally {
      console.error = original
    }
    expect(errors.filter((e) => e.includes('Aborted'))).toEqual([])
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
})
