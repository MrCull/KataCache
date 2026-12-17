import { describe, expect, it } from 'vitest'
import { runProgress } from './runProgress.ts'

const compiling = { kind: 'compiling', stage: 'compiling' } as const

describe('runProgress', () => {
  it('jumps ahead at once, then eases up', () => {
    expect(runProgress({ kind: 'preparing' }, 0)).toBe(30)
    expect(runProgress(compiling, 1000)).toBe(49)
    expect(runProgress(compiling, 3000)).toBe(73)
    expect(runProgress(compiling, 8000)).toBe(94)
  })

  it('never shows done before the results arrive, however long the first load takes', () => {
    expect(runProgress({ kind: 'compiling', stage: 'runtime' }, 60_000)).toBe(98)
    expect(runProgress({ kind: 'running', done: 10, total: 10 }, 60_000)).toBe(99)
  })

  it('only grows as time passes', () => {
    const values = Array.from({ length: 200 }, (_, i) => runProgress(compiling, i * 100)!)
    expect(values).toEqual([...values].sort((a, b) => a - b))
  })

  it('jumps to 90% once compiled and moves forward as tests complete, never backwards', () => {
    expect(runProgress({ kind: 'running', done: 0, total: 10 }, 500)).toBe(90)
    expect(runProgress({ kind: 'running', done: 0, total: 10 }, 20_000)).toBe(runProgress(compiling, 20_000))
    expect(runProgress({ kind: 'running', done: 5, total: 10 }, 500)).toBe(94)
    expect(runProgress({ kind: 'running', done: 5, total: 10 }, 20_000)).toBe(98)
  })

  it('is absent when nothing is running', () => {
    expect(runProgress({ kind: 'idle' }, 1000)).toBeNull()
    expect(runProgress({ kind: 'cancelled' }, 1000)).toBeNull()
  })
})
