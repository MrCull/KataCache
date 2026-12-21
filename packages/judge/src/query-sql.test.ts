import { describe, expect, it } from 'vitest'
import { validateMeta, type ChallengeMeta, type TestCase } from './challenge.ts'
import { judgeSuite } from './judge.ts'
import { sqlSetup } from './query.ts'
import { isStarter, starterFor } from './starters.ts'

const lab: ChallengeMeta = {
  schemaVersion: 1,
  id: 'highest-spending-customers',
  revision: 1,
  track: 'query-labs',
  title: 'Highest spending customers',
  summary: 'Top three by paid spend.',
  aliases: [],
  difficulty: 'medium',
  topics: ['ef-core'],
  languages: ['csharp', 'sql'],
  entry: { kind: 'query', name: 'highestSpenders', model: 'shop-v1', returns: 'CustomerSpend', startFrom: 'Customers' },
  comparison: { kind: 'exact' },
  provenance: { kind: 'original', licence: 'MIT' },
}

const expected = [{ customerId: 1, totalPence: 500 }, { customerId: 2, totalPence: 300 }]
const cases: TestCase[] = [{ id: 'a', group: 'example', args: [{}], expected }]
const judgeOne = (value: unknown, meta = lab) =>
  judgeSuite(meta, cases, [{ caseId: 'a', outcome: 'returned', value, stdout: '', durationMs: 1 }]).cases[0]!
const report = (patch: object = {}) => ({
  columns: ['CustomerId', 'SUM(TotalPence)'],
  rows: [[1, 500], [2, 300]],
  statements: ['SELECT CustomerId, SUM(TotalPence) FROM Orders GROUP BY CustomerId'],
  ...patch,
})

describe('SQL on query labs', () => {
  it('may be offered on a query lab, alone or with C#, but not on an algorithm challenge', () => {
    expect(validateMeta(lab).problems).toEqual([])
    expect(validateMeta({ ...lab, languages: ['sql'] }).problems).toEqual([])
    const fn = { ...lab, track: 'algorithms', languages: ['javascript', 'sql'], entry: { kind: 'function', name: 'f', parameters: [], returns: 'int32' } }
    expect(validateMeta(fn).problems).toContainEqual({ path: '$.languages', message: 'may list sql only for a query lab' })
  })

  it('creates the tables EF Core would, with enums as text and the foreign keys declared', () => {
    const { schema, tables } = sqlSetup('shop-v1')
    expect(schema).toContain('CREATE TABLE "Customers" (\n  "Id" INTEGER NOT NULL PRIMARY KEY,\n  "Name" TEXT NOT NULL\n);')
    expect(schema).toContain('"Status" TEXT NOT NULL')
    expect(schema).toContain('"CustomerId" INTEGER NOT NULL REFERENCES "Customers" ("Id")')
    expect(tables.map((t) => t.table)).toEqual(['Customers', 'Orders'])
    expect(tables[1]!.columns).toContainEqual({ column: 'TotalPence', key: 'totalPence' })
  })
})

describe('SQL judging', () => {
  it('matches columns by position, so names and aliases do not matter', () => {
    const verdict = judgeOne(report())
    expect(verdict.verdict).toBe('passed')
    expect(verdict.actual).toEqual(expected)
    expect(verdict.sql).toBeUndefined()
  })

  it('fails the Result check on wrong rows, in order', () => {
    const verdict = judgeOne(report({ rows: [[2, 300], [1, 500]] }))
    expect(verdict).toMatchObject({ verdict: 'wrong-answer', detail: 'Result: The rows are right but in the wrong order. In CustomerId on row 1, expected 1 but got 2. 1 other column differs there too.' })
  })

  it('names the expected columns when the count is wrong', () => {
    const verdict = judgeOne(report({ columns: ['CustomerId'], rows: [[1], [2]] }))
    expect(verdict.verdict).toBe('invalid-output')
    expect(verdict.detail).toBe('Result: expected 2 columns (CustomerId, TotalPence), in that order, but the query returned 1 (CustomerId).')
    expect(verdict.actual).toEqual([{ CustomerId: 1 }, { CustomerId: 2 }])
  })

  it('names the row and column holding the wrong kind of value', () => {
    expect(judgeOne(report({ rows: [[1, 500], [2, 12.5]] })).detail).toBe('Result: row 2, column 2 (TotalPence) should be a whole number, but it is 12.5.')
    expect(judgeOne(report({ rows: [[1, null], [2, 300]] })).detail).toBe('Result: row 1, column 2 (TotalPence) should be a whole number, but it is NULL.')
  })

  it('fails the Query contract unless there is exactly one SELECT', () => {
    expect(judgeOne(report({ statements: ['SELECT 1;', 'SELECT 2'] })).detail).toMatch(/exactly one SQL statement, but there are 2/)
    expect(judgeOne(report({ statements: [] })).detail).toMatch(/write one SELECT/)
    expect(judgeOne(report({ statements: ['PRAGMA table_info(Orders)'] })).detail).toMatch(/must be a SELECT/)
    expect(judgeOne(report({ statements: ['-- totals\n/* by customer */ WITH t AS (SELECT 1) SELECT * FROM t'] })).verdict).toBe('passed')
  })

  it('reports a malformed report as invalid output', () => {
    expect(judgeOne(report({ rows: [[1]] })).verdict).toBe('invalid-output')
    expect(judgeOne({ statements: 'SELECT 1' }).verdict).toBe('invalid-output')
  })
})

describe('SQL starter', () => {
  it('selects a blank value for each result column, in order, from the table the brief names', () => {
    expect(starterFor(lab, 'sql')).toBe('-- Columns, in order: CustomerId, TotalPence.\nSELECT\n  0 AS CustomerId,\n  0 AS TotalPence\nFROM Customers;\n')
    expect(isStarter(lab, 'sql', starterFor(lab, 'sql'))).toBe(true)
  })

  it('lists the tables when choosing one is part of the exercise', () => {
    const open = { ...lab, entry: { ...lab.entry, startFrom: null } } as ChallengeMeta
    const starter = starterFor(open, 'sql')
    expect(starter).toContain('-- Choose the table to start from: Customers or Orders.')
    expect(starter).not.toContain('FROM')
  })
})
