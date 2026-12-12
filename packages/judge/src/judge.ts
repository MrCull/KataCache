import type { ChallengeMeta, TestCase } from './challenge.ts'
import { checkValue, parseType, type ValueType } from './types.ts'

/** What the runner reported for one case. Treated as untrusted. */
export type CaseReport =
  | { caseId: string; outcome: 'returned'; value: unknown; stdout: string; durationMs: number }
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
  stdout: string
  durationMs: number
}

export type SuiteResult = { passed: number; total: number; score: number; cases: CaseVerdict[] }

/** Structural equality on JSON-like values. Distinguishes -0 from 0 only via JSON (it doesn't). */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]))
  return false
}

export function judgeCase(meta: ChallengeMeta, tc: TestCase, report: CaseReport | undefined): CaseVerdict {
  const base = { caseId: tc.id, args: tc.args, expected: tc.expected }
  if (!report || report.caseId !== tc.id) return { ...base, verdict: 'not-run', stdout: '', durationMs: 0 }
  const shared = { stdout: report.stdout, durationMs: report.durationMs }
  switch (report.outcome) {
    case 'threw':
      return { ...base, ...shared, verdict: 'error', detail: report.error }
    case 'timeout':
    case 'memory':
    case 'not-run':
      return { ...base, ...shared, verdict: report.outcome }
    case 'returned': {
      const returnType = parseType(meta.entry.returns) as ValueType
      const problem = checkValue(returnType, report.value)
      if (problem) return { ...base, ...shared, verdict: 'invalid-output', actual: report.value, detail: problem }
      const ok = compare(meta.comparison.kind, tc.expected, report.value)
      return { ...base, ...shared, verdict: ok ? 'passed' : 'wrong-answer', actual: report.value }
    }
  }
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
  return { passed, total: cases.length, score: scoreOf(passed, cases.length), cases: verdicts }
}

export function scoreOf(passed: number, total: number): number {
  return total === 0 ? 0 : Math.floor((100 * passed) / total)
}
