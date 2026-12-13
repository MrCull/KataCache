/**
 * Replies from the app's C# analysis worker (Roslyn on the app origin). The
 * worker is ours and never runs learner code, but its output still crosses a
 * worker boundary: validate before handing it to the editor.
 */

export type AnalysisDiagnostic = {
  line: number
  column: number
  endLine: number
  endColumn: number
  severity: 'error' | 'warning'
  message: string
}
export type AnalysisCompletionKind =
  | 'method'
  | 'property'
  | 'constant'
  | 'enumMember'
  | 'field'
  | 'event'
  | 'variable'
  | 'module'
  | 'interface'
  | 'enum'
  | 'struct'
  | 'class'
  | 'typeParameter'
  | 'keyword'
  | 'text'
export type AnalysisCompletion = { label: string; kind: AnalysisCompletionKind; detail: string }

const MAX_DIAGNOSTICS = 100
const MAX_COMPLETIONS = 1000
const KINDS: readonly string[] = [
  'method', 'property', 'constant', 'enumMember', 'field', 'event', 'variable',
  'module', 'interface', 'enum', 'struct', 'class', 'typeParameter', 'keyword', 'text',
]

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const isPos = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 1_000_000
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max
const exactKeys = (v: Rec, keys: string[]) => Object.keys(v).length === keys.length && keys.every((k) => k in v)

/** Returns the diagnostics, or null if the reply is malformed. */
export function parseAnalysisDiagnostics(value: unknown): AnalysisDiagnostic[] | null {
  if (!Array.isArray(value) || value.length > MAX_DIAGNOSTICS) return null
  const out: AnalysisDiagnostic[] = []
  for (const d of value) {
    if (!isRec(d) || !exactKeys(d, ['line', 'column', 'endLine', 'endColumn', 'severity', 'message'])) return null
    const { line, column, endLine, endColumn, severity, message } = d
    if (!isPos(line) || !isPos(column) || !isPos(endLine) || !isPos(endColumn)) return null
    if ((severity !== 'error' && severity !== 'warning') || !isText(message, 2000)) return null
    out.push({ line, column, endLine, endColumn, severity, message })
  }
  return out
}

/** Returns the completion items, or null if the reply is malformed. */
export function parseAnalysisCompletions(value: unknown): AnalysisCompletion[] | null {
  if (!Array.isArray(value) || value.length > MAX_COMPLETIONS) return null
  const out: AnalysisCompletion[] = []
  for (const c of value) {
    if (!isRec(c) || !exactKeys(c, ['label', 'kind', 'detail'])) return null
    const { label, kind, detail } = c
    if (!isText(label, 200) || label.length === 0 || !KINDS.includes(kind as string) || !isText(detail, 1000)) return null
    out.push({ label, kind: kind as AnalysisCompletionKind, detail })
  }
  return out
}
