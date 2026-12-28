import type { ChallengeMeta, QueryEntry, TestCase } from './challenge.ts'
import { judgeClassCase } from './classes.ts'
import { rowsDifference, valueDifference } from './difference.ts'
import { checkRows, isSqlLabReport, parseQueryReport, parseSqlReport, queryContractProblem, queryDtoColumns, sqlContractProblem, sqlRows } from './query.ts'
import { judgeTypesCase } from './scripts.ts'
import { scalingNote, type ScalingNote } from './scaling.ts'
import { checkValue, parseType, type ValueType } from './types.ts'

/** What the runner reported for one case. Treated as untrusted. */
export type CaseReport =
  | { caseId: string; outcome: 'returned'; value: unknown; stdout: string; durationMs: number; steps?: number }
  | { caseId: string; outcome: 'threw'; error: string; stdout: string; durationMs: number }
  | { caseId: string; outcome: 'timeout' | 'memory' | 'not-run'; stdout: string; durationMs: number }

export type Verdict = 'passed' | 'wrong-answer' | 'invalid-output' | 'error' | 'timeout' | 'memory' | 'not-run'

export type CaseVerdict = {
  caseId: string
  verdict: Verdict
  args: unknown[]
  expected: unknown
  /** Present when the solution returned something. */
  actual?: unknown
  detail?: string
  /** Query labs: the SQL commands that ran, in order, shown under their own heading. */
  sql?: string[]
  /** Class challenges: the call that went wrong (0 is the constructor, calls count from 1). */
  failedCall?: number
  stdout: string
  durationMs: number
  /** JavaScript and TypeScript: how much work the call did, for the scaling note. */
  steps?: number
}

/** `scaling`: present only when the work grew clearly faster than the statement's goal. Never affects the score. */
export type SuiteResult = { passed: number; total: number; score: number; cases: CaseVerdict[]; scaling?: ScalingNote }

/** Structural equality on JSON-like values (key order in objects doesn't matter). Distinguishes -0 from 0 only via JSON (it doesn't). */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]))
  if (isPlain(a) && isPlain(b)) {
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && deepEqual(a[k], b[k]))
  }
  return false
}

const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function judgeCase(meta: ChallengeMeta, tc: TestCase, report: CaseReport | undefined): CaseVerdict {
  const base = { caseId: tc.id, args: tc.args, expected: tc.expected }
  if (!report || report.caseId !== tc.id) return { ...base, verdict: 'not-run', stdout: '', durationMs: 0 }
  const steps = report.outcome === 'returned' && report.steps !== undefined ? { steps: report.steps } : {}
  const shared = { stdout: report.stdout, durationMs: report.durationMs, ...steps }
  switch (report.outcome) {
    case 'threw':
      return { ...base, ...shared, verdict: 'error', detail: report.error }
    case 'timeout':
    case 'memory':
    case 'not-run':
      return { ...base, ...shared, verdict: report.outcome }
    case 'returned': {
      if (meta.entry.kind === 'query' && isSqlLabReport(report.value)) {
        const lab = parseSqlReport(report.value)
        if (typeof lab === 'string') return { ...base, ...shared, verdict: 'invalid-output', detail: lab }
        const contract = sqlContractProblem(lab.statements)
        if (contract) return { ...base, ...shared, verdict: 'wrong-answer', detail: contract }
        const mapped = sqlRows(meta.entry.model, meta.entry.returns, lab)
        if ('problem' in mapped) return { ...base, ...shared, verdict: 'invalid-output', actual: mapped.rows, detail: mapped.problem }
        return deepEqual(tc.expected, mapped.rows)
          ? { ...base, ...shared, verdict: 'passed', actual: mapped.rows }
          : { ...base, ...shared, verdict: 'wrong-answer', actual: mapped.rows, detail: rowsDetail(meta.entry, tc.expected, mapped.rows) }
      }
      if (meta.entry.kind === 'query') {
        const lab = parseQueryReport(report.value)
        if (typeof lab === 'string') return { ...base, ...shared, verdict: 'invalid-output', detail: lab }
        const { rows } = lab
        const sql = lab.commands
        const shape = checkRows(meta.entry.model, meta.entry.returns, rows)
        if (shape) return { ...base, ...shared, verdict: 'invalid-output', actual: rows, sql, detail: shape }
        const contract = queryContractProblem(lab, meta.entry.returnsList === true)
        if (contract) return { ...base, ...shared, verdict: 'wrong-answer', actual: rows, sql, detail: contract }
        const ok = deepEqual(tc.expected, rows)
        return ok
          ? { ...base, ...shared, verdict: 'passed', actual: rows, sql }
          : { ...base, ...shared, verdict: 'wrong-answer', actual: rows, sql, detail: rowsDetail(meta.entry, tc.expected, rows) }
      }
      if (meta.entry.kind === 'class') return { ...base, ...shared, ...judgeClassCase(meta.entry, tc.args, tc.expected, report.value) }
      if (meta.entry.kind === 'types') return { ...base, ...shared, ...judgeTypesCase(tc.expected, report.value) }
      if (meta.entry.kind === 'script') return { ...base, ...shared, verdict: deepEqual(tc.expected, report.value) ? 'passed' : 'wrong-answer', actual: report.value }
      const returnType = parseType(meta.entry.returns) as ValueType
      const problem = checkValue(returnType, report.value)
      if (problem) return { ...base, ...shared, verdict: 'invalid-output', actual: report.value, detail: problem }
      const ok = compare(meta.comparison.kind, tc.expected, report.value)
      if (ok) return { ...base, ...shared, verdict: 'passed', actual: report.value }
      const difference = valueDifference(returnType, tc.expected, report.value)
      return { ...base, ...shared, verdict: 'wrong-answer', actual: report.value, ...(difference ? { detail: difference } : {}) }
    }
  }
}

function rowsDetail(entry: QueryEntry, expected: unknown, actual: unknown): string {
  const columns = queryDtoColumns(entry.model, entry.returns).map((c) => c.name)
  const difference = rowsDifference(columns, expected as Record<string, unknown>[], actual as Record<string, unknown>[])
  return `Result: ${difference ?? 'the rows differ from the expected rows.'}`
}

function compare(kind: ChallengeMeta['comparison']['kind'], expected: unknown, actual: unknown): boolean {
  switch (kind) {
    case 'exact':
      return deepEqual(expected, actual)
  }
}

/** score = floor(100 × passed / required). Every case in the suite is required. */
export function judgeSuite(meta: ChallengeMeta, cases: TestCase[], reports: CaseReport[]): SuiteResult {
  const byId = new Map<string, CaseReport>()
  for (const r of reports) if (!byId.has(r.caseId)) byId.set(r.caseId, r)
  const verdicts = cases.map((tc) => judgeCase(meta, tc, byId.get(tc.id)))
  const passed = verdicts.filter((v) => v.verdict === 'passed').length
  const result: SuiteResult = { passed, total: cases.length, score: scoreOf(passed, cases.length), cases: verdicts }
  const scaling = scalingNote(meta.scaling, verdicts)
  return scaling ? { ...result, scaling } : result
}

export function scoreOf(passed: number, total: number): number {
  return total === 0 ? 0 : Math.floor((100 * passed) / total)
}
