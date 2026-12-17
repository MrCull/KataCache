/**
 * Runs a learner's SQL against one seeded, read-only SQLite database (sql.js).
 * Shared by the runner's SQL worker and `challenge:check`, so references are
 * checked on the same engine learners use.
 */
import type { Database, SqlJsStatic, SqlValue } from 'sql.js'

/** How a dataset's JSON (camelCase keys) maps onto a table's columns. */
export type SqlTable = { table: string; key: string; columns: { column: string; key: string }[] }

/** The model's `CREATE TABLE` statements, and how to seed them, in seeding order. */
export type SqlSetup = { schema: string; tables: SqlTable[] }

/** What one case reports: the statements the learner wrote, and the rows of the only one that ran. */
export type SqlReport = { columns: string[]; rows: unknown[][]; statements: string[] }

export type SqlOutcome = { outcome: 'returned'; value: SqlReport } | { outcome: 'threw'; error: string }

/** More rows than any lab expects: stops a runaway join before it fills memory. */
export const MAX_ROWS = 10_000

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`

/** Creates the schema and inserts the dataset. Throws if the dataset doesn't fit, which is our fault, not the learner's. */
export function seed(db: Database, setup: SqlSetup, dataset: Record<string, Record<string, unknown>[]>) {
  db.exec(setup.schema)
  for (const { table, key, columns } of setup.tables) {
    const insert = db.prepare(
      `INSERT INTO ${quote(table)} (${columns.map((c) => quote(c.column)).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    )
    try {
      for (const row of dataset[key] ?? []) insert.run(columns.map((c) => row[c.key] as SqlValue))
    } finally {
      insert.free()
    }
  }
}

const cell = (v: SqlValue): unknown => (v instanceof Uint8Array ? `[${v.length} bytes]` : v)

/**
 * Seeds a fresh database, makes it read-only, then runs the learner's SQL.
 * Only one statement may run: when there are more, the report has no rows
 * and lists them all, so the judge can explain the one-statement rule.
 */
export function runSqlCase(SQL: SqlJsStatic, setup: SqlSetup, dataset: unknown, source: string): SqlOutcome {
  const db = new SQL.Database()
  try {
    seed(db, setup, dataset as Record<string, Record<string, unknown>[]>)
    db.exec('PRAGMA query_only = 1')
    return { outcome: 'returned', value: execute(db, source) }
  } catch (e) {
    if (e instanceof LearnerError) return { outcome: 'threw', error: e.message }
    throw e
  } finally {
    db.close()
  }
}

class LearnerError extends Error {}

function execute(db: Database, source: string): SqlReport {
  const statements: string[] = []
  let columns: string[] = []
  const rows: unknown[][] = []
  try {
    // The iterator frees each statement when it moves to the next, so read each one as it comes.
    // Only the first runs; any later one is prepared (which reports its syntax errors) but not run.
    for (const statement of db.iterateStatements(source)) {
      statements.push(statement.getSQL().trim())
      if (statements.length > 1) continue
      while (statement.step()) {
        if (rows.length === MAX_ROWS) throw new LearnerError(`The query returned more than ${MAX_ROWS.toLocaleString('en-GB')} rows.`)
        rows.push(statement.get().map(cell))
      }
      columns = statement.getColumnNames()
    }
  } catch (e) {
    throw e instanceof LearnerError ? e : new LearnerError(message(e))
  }
  return statements.length === 1 ? { columns, rows, statements } : { columns: [], rows: [], statements }
}

/** SQLite's own message, worded for a learner where it's cryptic. */
function message(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e)
  if (/readonly database/i.test(text)) return 'The database is read-only here: write a SELECT that returns the rows, without changing any data.'
  return text
}
