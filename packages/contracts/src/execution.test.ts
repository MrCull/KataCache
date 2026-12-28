import { describe, expect, it } from 'vitest'
import { exceedsValueLimit, isJsonData, parseExecuteOrCancel, parseExecutionEvent, parseWarm } from './execution.ts'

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
  it('uses the existing codecs for Python and accepts its load stage', () => {
    const python = { ...request, language: 'python', source: 'def f(xs, n): return n' }
    expect(parseExecuteOrCancel(python)).toEqual(python)
    const stage = { kind: 'runStage', protocolVersion: 1, runId: 'r1', stage: 'python' }
    expect(parseExecutionEvent(stage)).toEqual(stage)
  })
  it('accepts a valid request', () => {
    expect(parseExecuteOrCancel(request)).toEqual(request)
  })
  it.each([
    ['unknown language', { language: 'cobol' }],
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

describe('Java requests', () => {
  const java = { ...request, language: 'java', source: 'class Solution {}', java: { harness: 'public class Main {}' } }
  it('accepts a Java request with its harness, and requires the harness only for Java', () => {
    expect(parseExecuteOrCancel(java)).toEqual(java)
    const { java: _harness, ...noHarness } = java
    expect(parseExecuteOrCancel(noHarness)).toBeNull()
    expect(parseExecuteOrCancel({ ...request, java: java.java })).toBeNull()
    expect(parseExecuteOrCancel({ ...java, java: { harness: 1 } })).toBeNull()
  })
})

describe('SQL requests', () => {
  const sql = {
    ...request,
    language: 'sql',
    source: 'SELECT Id FROM Customers',
    entry: 'customersInLondon',
    cases: [{ caseId: 'a', args: [{ customers: [{ id: 1 }] }] }],
    codecs: { params: ['json'], returns: 'json' },
    sql: { schema: 'CREATE TABLE "Customers" ("Id" INTEGER NOT NULL PRIMARY KEY);', tables: [{ table: 'Customers', key: 'customers', columns: [{ column: 'Id', key: 'id' }] }] },
  }
  it('accepts a SQL request with its model', () => {
    expect(parseExecuteOrCancel(sql)).toEqual(sql)
  })
  it('requires the model for SQL and forbids it for other languages', () => {
    const { sql: _model, ...noModel } = sql
    expect(parseExecuteOrCancel(noModel)).toBeNull()
    expect(parseExecuteOrCancel({ ...request, sql: sql.sql })).toBeNull()
  })
  it.each([
    ['a quoted table name', { tables: [{ ...sql.sql.tables[0], table: 'Customers"; DROP' }] }],
    ['no tables', { tables: [] }],
    ['a table with no columns', { tables: [{ ...sql.sql.tables[0], columns: [] }] }],
    ['an unknown field', { ...sql.sql, seed: 'x' }],
  ])('rejects a model with %s', (_label, patch) => {
    expect(parseExecuteOrCancel({ ...sql, sql: { ...sql.sql, ...patch } })).toBeNull()
  })
  it('takes exactly one dataset per case', () => {
    expect(parseExecuteOrCancel({ ...sql, cases: [{ caseId: 'a', args: [{}, {}] }], codecs: { params: ['json', 'json'], returns: 'json' } })).toBeNull()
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

describe('script requests', () => {
  const script = { ...request, entry: 'once', cases: [{ caseId: 'a', args: ['return once'] }], codecs: { params: ['json'], returns: 'json' }, script: { disabled: ['Promise.all', 'Array.prototype.flat'] } }
  it('accepts test code and the built-ins to switch off', () => {
    expect(parseExecuteOrCancel(script)).toEqual(script)
  })
  it.each([
    ['a built-in that is not a path', { script: { disabled: ['alert(1)'] } }],
    ['an extra field', { script: { disabled: [], extra: 1 } }],
    ['no list', { script: {} }],
    ['an argument that is not code', { cases: [{ caseId: 'a', args: [1] }] }],
    ['a class entry as well', { classEntry: { voidMethods: [] } }],
    ['another language', { language: 'python' }],
  ])('rejects %s', (_label, patch) => {
    expect(parseExecuteOrCancel({ ...script, ...patch })).toBeNull()
  })
})

describe('warm requests', () => {
  const csharp = { harness: 'class H {}', source: 'class S {}', lineOffset: 3 }
  it('accepts a language, and for C# what the first run would compile', () => {
    expect(parseWarm({ kind: 'warm', protocolVersion: 1, language: 'python' })).toEqual({ kind: 'warm', protocolVersion: 1, language: 'python' })
    const lab = { kind: 'warm', protocolVersion: 1, language: 'csharp', csharp: { ...csharp, efCore: true } }
    expect(parseWarm(lab)).toEqual(lab)
  })
  it.each([
    ['another version', { kind: 'warm', protocolVersion: 2, language: 'sql' }],
    ['an unknown language', { kind: 'warm', protocolVersion: 1, language: 'ruby' }],
    ['C# code for another language', { kind: 'warm', protocolVersion: 1, language: 'sql', csharp }],
    ['efCore false', { kind: 'warm', protocolVersion: 1, language: 'csharp', csharp: { ...csharp, efCore: false } }],
    ['a missing line offset', { kind: 'warm', protocolVersion: 1, language: 'csharp', csharp: { harness: '', source: '' } }],
    ['oversized source', { kind: 'warm', protocolVersion: 1, language: 'csharp', csharp: { ...csharp, source: 'x'.repeat(200_000) } }],
    ['an extra field', { kind: 'warm', protocolVersion: 1, language: 'javascript', runId: 'r1' }],
    ['an execute request', { kind: 'execute', protocolVersion: 1, language: 'javascript' }],
  ])('rejects %s', (_label, value) => {
    expect(parseWarm(value)).toBeNull()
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
    const warnings = { ...ok, kind: 'compileWarnings' }
    expect(parseExecutionEvent(warnings)).toEqual(warnings)
    expect(parseExecutionEvent({ ...warnings, diagnostics: Array.from({ length: 51 }, () => ok.diagnostics[0]) })).toBeNull()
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

describe('exceedsValueLimit', () => {
  it('allows a value up to 1 MiB of JSON and refuses a bigger one', () => {
    const quotes = 2
    expect(exceedsValueLimit('a'.repeat(1024 * 1024 - quotes))).toBe(false)
    expect(exceedsValueLimit('a'.repeat(1024 * 1024 - quotes + 1))).toBe(true)
    expect(exceedsValueLimit(undefined)).toBe(false)
  })
})
