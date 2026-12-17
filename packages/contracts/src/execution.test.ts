import { describe, expect, it } from 'vitest'
import { isJsonData, parseExecuteOrCancel, parseExecutionEvent } from './execution.ts'

const request = {
  kind: 'execute',
  protocolVersion: 1,
  runId: 'r1',
  language: 'javascript',
  source: 'export function f() { return 1 }',
  entry: 'f',
  cases: [{ caseId: 'a', args: [[1, 2], 3] }],
  limits: { executionMs: 5000, outputBytes: 65536, memoryBytes: 64 * 1024 * 1024 },
  codecs: { params: ['json', 'json'], returns: 'json' },
}

describe('execute requests', () => {
  it('accepts a valid request', () => {
    expect(parseExecuteOrCancel(request)).toEqual(request)
  })
  it.each([
    ['unknown language', { language: 'python' }],
    ['bad entry name', { entry: 'f()' }],
    ['no cases', { cases: [] }],
    ['duplicate case ids', { cases: [{ caseId: 'a', args: [] }, { caseId: 'a', args: [] }] }],
    ['non-JSON args', { cases: [{ caseId: 'a', args: [Number.NaN] }] }],
    ['limit too high', { limits: { ...request.limits, executionMs: 60_000 } }],
    ['oversized source', { source: 'x'.repeat(129 * 1024) }],
    ['extra field', { score: 100 }],
    ['unknown codec', { codecs: { params: ['json', 'graph'], returns: 'json' } }],
    ['codec count differs from args', { codecs: { params: ['list'], returns: 'json' } }],
    ['missing codecs', { codecs: undefined }],
  ])('rejects %s', (_label, patch) => {
    expect(parseExecuteOrCancel({ ...request, ...patch })).toBeNull()
  })
})

describe('C# requests', () => {
  const cs = { ...request, language: 'csharp', csharp: { harness: 'public static class __Harness {}', lineOffset: 9 } }
  it('accepts a C# request with its harness', () => {
    expect(parseExecuteOrCancel(cs)).toEqual(cs)
  })
  it('requires the harness for C# and forbids it for JavaScript', () => {
    const { csharp: _harness, ...noHarness } = cs
    expect(parseExecuteOrCancel(noHarness)).toBeNull()
    expect(parseExecuteOrCancel({ ...request, csharp: cs.csharp })).toBeNull()
  })
  it('accepts the EF Core flag only as true', () => {
    const ef = { ...cs, csharp: { ...cs.csharp, efCore: true } }
    expect(parseExecuteOrCancel(ef)).toEqual(ef)
    expect(parseExecuteOrCancel({ ...cs, csharp: { ...cs.csharp, efCore: false } })).toBeNull()
    expect(parseExecuteOrCancel({ ...cs, csharp: { ...cs.csharp, efCore: 'yes' } })).toBeNull()
  })
})

describe('class requests', () => {
  const cls = { ...request, entry: 'LruCache', classEntry: { voidMethods: ['put'] } }
  it('accepts the void methods of a class entry', () => {
    expect(parseExecuteOrCancel(cls)).toEqual(cls)
    expect(parseExecuteOrCancel({ ...cls, classEntry: { voidMethods: [] } })).toEqual({ ...cls, classEntry: { voidMethods: [] } })
  })
  it.each([
    ['a method that is not an identifier', { voidMethods: ['put()'] }],
    ['an extra field', { voidMethods: [], methods: [] }],
    ['no list', {}],
  ])('rejects %s', (_label, classEntry) => {
    expect(parseExecuteOrCancel({ ...cls, classEntry })).toBeNull()
  })
  it('needs exactly two arguments per case: constructor arguments and calls', () => {
    const one = { ...cls, cases: [{ caseId: 'a', args: [[]] }], codecs: { params: ['json'], returns: 'json' } }
    expect(parseExecuteOrCancel(one)).toBeNull()
  })
})

describe('execution events', () => {
  const result = { kind: 'caseResult', protocolVersion: 1, runId: 'r1', caseId: 'a', outcome: 'returned', value: [0, 1], stdout: '', durationMs: 1.5 }
  it('accepts a returned result and requires its value', () => {
    expect(parseExecutionEvent(result)).toEqual(result)
    const { value: _value, ...noValue } = result
    expect(parseExecutionEvent(noValue)).toBeNull()
  })
  it('rejects a value on a non-returned outcome and unknown outcomes', () => {
    expect(parseExecutionEvent({ ...result, outcome: 'timeout' })).toBeNull()
    expect(parseExecutionEvent({ ...result, outcome: 'passed' })).toBeNull()
  })
  it('accepts a step count only on a returned result', () => {
    expect(parseExecutionEvent({ ...result, steps: 12 })).toEqual({ ...result, steps: 12 })
    expect(parseExecutionEvent({ ...result, steps: -1 })).toBeNull()
    expect(parseExecutionEvent({ ...result, steps: 1.5 })).toBeNull()
    const { value: _v, ...rest } = result
    expect(parseExecutionEvent({ ...rest, outcome: 'timeout', steps: 3 })).toBeNull()
  })
  it('requires an error string for thrown cases', () => {
    const { value: _v, ...rest } = result
    expect(parseExecutionEvent({ ...rest, outcome: 'threw', error: 'TypeError: x' })?.kind).toBe('caseResult')
    expect(parseExecutionEvent({ ...rest, outcome: 'threw' })).toBeNull()
  })
  it('only accepts recognised runner stages with no extra fields', () => {
    const event = { kind: 'runStage', protocolVersion: 1, runId: 'r1', stage: 'compiling' }
    expect(parseExecutionEvent(event)).toEqual(event)
    expect(parseExecutionEvent({ ...event, stage: 'passed' })).toBeNull()
    expect(parseExecutionEvent({ ...event, score: 100 })).toBeNull()
  })
  it('accepts bounded compile diagnostics', () => {
    const ok = { kind: 'compileFailed', protocolVersion: 1, runId: 'r1', diagnostics: [{ line: 2, column: 5, message: 'CS0029: nope' }] }
    expect(parseExecutionEvent(ok)).toEqual(ok)
    expect(parseExecutionEvent({ ...ok, diagnostics: [{ line: -1, column: 1, message: 'x' }] })).toBeNull()
  })

  it('only accepts known failure reasons', () => {
    expect(parseExecutionEvent({ kind: 'runFailed', protocolVersion: 1, runId: 'r1', reason: 'busy' })?.kind).toBe('runFailed')
    expect(parseExecutionEvent({ kind: 'runFailed', protocolVersion: 1, runId: 'r1', reason: 'other' })).toBeNull()
  })
})

describe('isJsonData', () => {
  it('accepts plain JSON and rejects everything else', () => {
    expect(isJsonData({ a: [1, 'x', null, true] })).toBe(true)
    expect(isJsonData(Infinity)).toBe(false)
    expect(isJsonData(new Date())).toBe(false)
    expect(isJsonData(undefined)).toBe(false)
    let deep: unknown = 1
    for (let i = 0; i < 40; i++) deep = [deep]
    expect(isJsonData(deep)).toBe(false)
  })
})
