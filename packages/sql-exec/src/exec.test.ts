import initSqlJs from 'sql.js'
import { describe, expect, it } from 'vitest'
import { MAX_ROWS, runSqlCase, type SqlSetup } from './index.ts'

const SQL = await initSqlJs()
const setup: SqlSetup = {
  schema: 'CREATE TABLE "Customers" ("Id" INTEGER NOT NULL PRIMARY KEY, "Name" TEXT NOT NULL);',
  tables: [{ table: 'Customers', key: 'customers', columns: [{ column: 'Id', key: 'id' }, { column: 'Name', key: 'name' }] }],
}
const dataset = { customers: [{ id: 2, name: 'Bea' }, { id: 1, name: 'Ada' }] }
const run = (source: string, data: unknown = dataset) => runSqlCase(SQL, setup, data, source)

describe('runSqlCase', () => {
  it('runs one SELECT against the seeded case and reports its columns and rows', () => {
    expect(run('SELECT Id, Name FROM Customers ORDER BY Name;')).toEqual({
      outcome: 'returned',
      value: { columns: ['Id', 'Name'], rows: [[1, 'Ada'], [2, 'Bea']], statements: ['SELECT Id, Name FROM Customers ORDER BY Name;'] },
    })
  })

  it('starts every case from a fresh database', () => {
    expect(run('SELECT COUNT(*) FROM Customers', { customers: [] })).toMatchObject({ value: { rows: [[0]] } })
    expect(run('SELECT COUNT(*) FROM Customers')).toMatchObject({ value: { rows: [[2]] } })
  })

  it('refuses writes, in words a learner understands', () => {
    expect(run('DELETE FROM Customers')).toEqual({ outcome: 'threw', error: expect.stringMatching(/read-only/) })
    expect(run('DROP TABLE Customers')).toEqual({ outcome: 'threw', error: expect.stringMatching(/read-only/) })
  })

  it('runs no rows from more than one statement, but lists them all', () => {
    expect(run('SELECT 1; SELECT 2')).toEqual({ outcome: 'returned', value: { columns: [], rows: [], statements: ['SELECT 1;', 'SELECT 2'] } })
  })

  it("passes SQLite's syntax errors through", () => {
    expect(run('SELEC Id FROM Customers')).toEqual({ outcome: 'threw', error: 'near "SELEC": syntax error' })
    expect(run('SELECT Nmae FROM Customers')).toEqual({ outcome: 'threw', error: 'no such column: Nmae' })
  })

  it('stops a runaway query at the row cap', () => {
    const endless = 'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT x FROM n'
    expect(run(endless)).toEqual({ outcome: 'threw', error: `The query returned more than ${MAX_ROWS.toLocaleString('en-GB')} rows.` })
  })

  it('throws when the dataset does not fit the model, since that is not the learner’s fault', () => {
    expect(() => run('SELECT 1', { customers: [{ id: 1 }] })).toThrow()
  })
})
