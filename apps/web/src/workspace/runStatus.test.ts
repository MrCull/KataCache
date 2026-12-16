import { describe, expect, it } from 'vitest'
import { runStatus } from './runStatus.ts'

const result = (passed: number, total: number, score: number) => ({ passed, total, score, cases: [] })

describe('runStatus', () => {
  it('says nothing before the first run', () => {
    expect(runStatus({ kind: 'idle' })).toBeNull()
  })

  it('counts tests while running', () => {
    expect(runStatus({ kind: 'compiling' })).toEqual({ text: 'Checking code…', tone: 'busy' })
    expect(runStatus({ kind: 'running', done: 3, total: 10 })).toEqual({ text: 'Running… 3/10', tone: 'busy' })
  })

  it('gives passed of total and the score', () => {
    expect(runStatus({ kind: 'complete', result: result(10, 10, 100) })).toEqual({ text: '✓ 10/10 passed · Score 100', tone: 'ok' })
    expect(runStatus({ kind: 'complete', result: result(4, 10, 40) })).toEqual({ text: '✗ 4/10 passed · Score 40', tone: 'bad' })
  })

  it('says when the starter was not scored', () => {
    expect(runStatus({ kind: 'complete', result: result(1, 10, 10), unscored: true })?.text).toBe('✗ 1/10 passed · Starter not scored')
    expect(runStatus({ kind: 'compile-error', diagnostics: [{ line: 1, column: 1, message: 'x' }], unscored: true })?.text).toBe('✗ 1 error · Starter not scored')
  })

  it('counts compile errors', () => {
    const d = { line: 1, column: 1, message: 'x' }
    expect(runStatus({ kind: 'compile-error', diagnostics: [d, d] })).toEqual({ text: '✗ 2 errors', tone: 'bad' })
  })

  it('names a stop and a failed run', () => {
    expect(runStatus({ kind: 'cancelled' })?.text).toBe('Stopped')
    expect(runStatus({ kind: 'failed', message: 'x' })).toEqual({ text: 'Run failed', tone: 'bad' })
  })
})
