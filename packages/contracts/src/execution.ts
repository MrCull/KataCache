/**
 * Execution messages carried over the handshake's dedicated MessagePort.
 * Both sides validate every message; the runner never grades or scores.
 */
import { MAX_ID_LENGTH, PROTOCOL_VERSION } from './protocol.ts'

export const EXEC_LIMITS = {
  maxSourceBytes: 128 * 1024,
  maxCases: 500,
  maxArgsBytes: 2 * 1024 * 1024,
  maxValueBytes: 1024 * 1024,
  maxStdoutBytes: 64 * 1024,
  maxErrorChars: 4000,
  maxExecutionMs: 30_000,
  maxMemoryBytes: 256 * 1024 * 1024,
  maxJsonDepth: 32,
} as const

export type ExecLanguage = 'javascript' | 'csharp' | 'java' | 'python' | 'sql'
const EXEC_LANGUAGES: ExecLanguage[] = ['javascript', 'csharp', 'java', 'python', 'sql']
const isLanguage = (v: unknown): v is ExecLanguage => EXEC_LANGUAGES.includes(v as ExecLanguage)
/**
 * Languages whose worker loads a runtime and compiles before the first case, and says so with
 * `runStage` messages. The others start testing at once, so the app shows test progress straight away.
 */
export const STAGED_LANGUAGES: readonly ExecLanguage[] = ['csharp', 'java', 'python']

/** How a query lab's dataset (camelCase keys) seeds a table's columns. */
export type SqlTableSeed = { table: string; key: string; columns: { column: string; key: string }[] }

/** How a value crosses into the learner's code: plain JSON, or decoded into list/tree nodes. */
export type WireCodec = 'json' | 'list' | 'tree'
const CODECS: WireCodec[] = ['json', 'list', 'tree']

export type ExecuteRequest = {
  kind: 'execute'
  protocolVersion: number
  runId: string
  language: ExecLanguage
  /** JavaScript: a plain module (TS is checked and emitted by the app first). C#: solution.cs, already wrapped. SQL: the learner's query. */
  source: string
  entry: string
  cases: { caseId: string; args: unknown[] }[]
  limits: { executionMs: number; outputBytes: number; memoryBytes: number }
  codecs: { params: WireCodec[]; returns: WireCodec }
  /** Set when `entry` names a class: each case's args are `[constructorArgs, calls]`, and these methods' results are ignored. */
  classEntry?: { voidMethods: string[] }
  /** JavaScript only. Set when each case's one argument is test code that uses `entry`. `disabled` names built-ins, such as `Promise.all`, that throw when called. */
  script?: { disabled: string[] }
  /**
   * C# only: the generated harness, and how many lines of wrapper precede the learner's code in `source`.
   * `efCore` also compiles against EF Core and SQLite, for query labs; those references load on first use.
   */
  csharp?: { harness: string; lineOffset: number; efCore?: true }
  /** Java only: the generated Main.java, compiled beside the learner's Solution.java. */
  java?: { harness: string }
  /** SQL only: the query lab model's `CREATE TABLE` statements, and how each case's dataset seeds them, in order. */
  sql?: { schema: string; tables: SqlTableSeed[] }
}

export type CompileDiagnostic = { line: number; column: number; message: string }

export type CancelRequest = { kind: 'cancel'; protocolVersion: number; runId: string }

/**
 * Asks the runner to start loading a language's engine before the first run, so Run tests
 * doesn't wait for the download. Best effort: the runner may ignore it, and sends no reply.
 * C# also sends what its first run would compile (`ExecuteRequest.csharp` and the wrapped
 * source), so the runner can load EF Core if needed and get Roslyn's slow first compile done.
 */
export type WarmRequest = {
  kind: 'warm'
  protocolVersion: number
  language: ExecLanguage
  csharp?: { harness: string; source: string; lineOffset: number; efCore?: true }
}

export type CaseOutcomeKind = 'returned' | 'threw' | 'timeout' | 'memory' | 'not-run'

export type CaseResultMessage = {
  kind: 'caseResult'
  protocolVersion: number
  runId: string
  caseId: string
  outcome: CaseOutcomeKind
  /** Only for `returned`. */
  value?: unknown
  /** Only for `threw`. */
  error?: string
  stdout: string
  durationMs: number
  /** Only for `returned`, from the JavaScript runner: how much work the call did (see STEP_SIZE in js-exec). */
  steps?: number
}

/** Informational only. Only case results are used to grade a run. */
export type RunStageMessage = {
  kind: 'runStage'
  protocolVersion: number
  runId: string
  stage: 'java' | 'python' | 'runtime' | 'references' | 'ef-core' | 'compiling' | 'testing'
}

/** C# only, before the first case: comparisons that compiled but probably don't do what was meant. Informational, like `runStage`. */
export type CompileWarningsMessage = { kind: 'compileWarnings'; protocolVersion: number; runId: string; diagnostics: CompileDiagnostic[] }

export type RunEndMessage =
  | { kind: 'runComplete'; protocolVersion: number; runId: string }
  | { kind: 'cancelled'; protocolVersion: number; runId: string }
  | { kind: 'runFailed'; protocolVersion: number; runId: string; reason: RunFailure }
  | { kind: 'compileFailed'; protocolVersion: number; runId: string; diagnostics: CompileDiagnostic[] }

export type RunFailure = 'busy' | 'invalid-request' | 'infrastructure' | 'watchdog'

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const isId = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= MAX_ID_LENGTH && /^[A-Za-z0-9_-]+$/.test(v)
const isIdent = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/.test(v)
/** A path to a built-in function: `Promise.all`, `Array.prototype.flat`. */
const isBuiltIn = (v: unknown): v is string => typeof v === 'string' && v.length <= 64 && /^[A-Z][A-Za-z]*(?:\.[a-z][A-Za-z]*)+$/.test(v)
const isCount = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max
const isDuration = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 3_600_000
const hasOnly = (v: Rec, allowed: string[]) => Object.keys(v).every((k) => allowed.includes(k))
/** Far more steps than any run could take before its time limit. */
const MAX_STEPS = 1_000_000_000
const utf8 = (s: string) => new TextEncoder().encode(s).length

/** Plain JSON data only (what JSON.parse could produce), bounded in depth. */
export function isJsonData(value: unknown, depth = 0): boolean {
  if (depth > EXEC_LIMITS.maxJsonDepth) return false
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.every((v) => isJsonData(v, depth + 1))
  if (isRec(value)) {
    if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return false
    return Object.values(value).every((v) => isJsonData(v, depth + 1))
  }
  return false
}

function jsonBytes(value: unknown): number {
  return utf8(JSON.stringify(value) ?? '')
}

/** A returned value too big to send back: workers report it as an error instead (the app would refuse it). */
export function exceedsValueLimit(value: unknown): boolean {
  return jsonBytes(value) > EXEC_LIMITS.maxValueBytes
}

export function parseExecuteOrCancel(value: unknown): ExecuteRequest | CancelRequest | null {
  if (!isRec(value) || value.protocolVersion !== PROTOCOL_VERSION) return null
  if (value.kind === 'cancel') {
    if (!hasOnly(value, ['kind', 'protocolVersion', 'runId']) || !isId(value.runId)) return null
    return { kind: 'cancel', protocolVersion: PROTOCOL_VERSION, runId: value.runId }
  }
  if (value.kind !== 'execute') return null
  if (!hasOnly(value, ['kind', 'protocolVersion', 'runId', 'language', 'source', 'entry', 'cases', 'limits', 'codecs', 'classEntry', 'script', 'csharp', 'java', 'sql'])) return null
  const { runId, language, source, entry, cases, limits, codecs, classEntry, script, csharp, java, sql } = value
  if (!isId(runId) || !isLanguage(language) || !isIdent(entry)) return null
  if (typeof source !== 'string' || utf8(source) > EXEC_LIMITS.maxSourceBytes) return null
  if (!Array.isArray(cases) || cases.length === 0 || cases.length > EXEC_LIMITS.maxCases) return null
  const ids = new Set<string>()
  for (const c of cases) {
    if (!isRec(c) || !hasOnly(c, ['caseId', 'args']) || !isId(c.caseId) || ids.has(c.caseId)) return null
    if (!Array.isArray(c.args) || !isJsonData(c.args)) return null
    ids.add(c.caseId)
  }
  if (jsonBytes(cases) > EXEC_LIMITS.maxArgsBytes) return null
  if (!isRec(limits) || !hasOnly(limits, ['executionMs', 'outputBytes', 'memoryBytes'])) return null
  if (!isCount(limits.executionMs, EXEC_LIMITS.maxExecutionMs) || limits.executionMs < 1) return null
  if (!isCount(limits.outputBytes, EXEC_LIMITS.maxStdoutBytes)) return null
  if (!isCount(limits.memoryBytes, EXEC_LIMITS.maxMemoryBytes) || limits.memoryBytes < 1024 * 1024) return null
  if (!isRec(codecs) || !hasOnly(codecs, ['params', 'returns'])) return null
  const params = codecs.params
  if (!Array.isArray(params) || params.length > 16 || !params.every((c) => CODECS.includes(c as WireCodec))) return null
  if (!CODECS.includes(codecs.returns as WireCodec)) return null
  if (!cases.every((c) => ((c as Rec).args as unknown[]).length === params.length)) return null
  let instance: ExecuteRequest['classEntry']
  if (classEntry !== undefined) {
    if (!isRec(classEntry) || !hasOnly(classEntry, ['voidMethods'])) return null
    const voids = classEntry.voidMethods
    if (!Array.isArray(voids) || voids.length > 64 || !voids.every(isIdent)) return null
    if (params.length !== 2) return null
    instance = { voidMethods: [...(voids as string[])] }
  }
  let code: ExecuteRequest['script']
  if (script !== undefined) {
    if (language !== 'javascript' || classEntry !== undefined || !isRec(script) || !hasOnly(script, ['disabled'])) return null
    const { disabled } = script
    if (!Array.isArray(disabled) || disabled.length > 16 || !disabled.every(isBuiltIn)) return null
    if (params.length !== 1 || !cases.every((c) => typeof ((c as Rec).args as unknown[])[0] === 'string')) return null
    code = { disabled: [...(disabled as string[])] }
  }
  let cs: ExecuteRequest['csharp']
  if (language === 'csharp') {
    if (!isRec(csharp) || !hasOnly(csharp, ['harness', 'lineOffset', 'efCore'])) return null
    if (typeof csharp.harness !== 'string' || utf8(csharp.harness) > EXEC_LIMITS.maxSourceBytes) return null
    if (!isCount(csharp.lineOffset, 1000)) return null
    if (csharp.efCore !== undefined && csharp.efCore !== true) return null
    cs = { harness: csharp.harness, lineOffset: csharp.lineOffset, ...(csharp.efCore ? { efCore: true as const } : {}) }
  } else if (csharp !== undefined) return null
  let jv: ExecuteRequest['java']
  if (language === 'java') {
    if (!isRec(java) || !hasOnly(java, ['harness']) || typeof java.harness !== 'string' || utf8(java.harness) > EXEC_LIMITS.maxSourceBytes) return null
    jv = { harness: java.harness }
  } else if (java !== undefined) return null
  let seed: ExecuteRequest['sql']
  if (language === 'sql') {
    seed = parseSqlSeed(sql) ?? undefined
    if (!seed || params.length !== 1) return null
  } else if (sql !== undefined) return null
  return {
    kind: 'execute',
    protocolVersion: PROTOCOL_VERSION,
    runId,
    language,
    source,
    entry,
    cases: cases.map((c) => ({ caseId: (c as Rec).caseId as string, args: (c as Rec).args as unknown[] })),
    limits: { executionMs: limits.executionMs, outputBytes: limits.outputBytes, memoryBytes: limits.memoryBytes },
    codecs: { params: params as WireCodec[], returns: codecs.returns as WireCodec },
    ...(instance ? { classEntry: instance } : {}),
    ...(code ? { script: code } : {}),
    ...(cs ? { csharp: cs } : {}),
    ...(jv ? { java: jv } : {}),
    ...(seed ? { sql: seed } : {}),
  }
}

export function parseWarm(value: unknown): WarmRequest | null {
  if (!isRec(value) || value.kind !== 'warm' || value.protocolVersion !== PROTOCOL_VERSION) return null
  if (!hasOnly(value, ['kind', 'protocolVersion', 'language', 'csharp']) || !isLanguage(value.language)) return null
  const { language, csharp } = value
  if (csharp === undefined) return { kind: 'warm', protocolVersion: PROTOCOL_VERSION, language }
  if (language !== 'csharp' || !isRec(csharp) || !hasOnly(csharp, ['harness', 'source', 'lineOffset', 'efCore'])) return null
  if (typeof csharp.harness !== 'string' || utf8(csharp.harness) > EXEC_LIMITS.maxSourceBytes) return null
  if (typeof csharp.source !== 'string' || utf8(csharp.source) > EXEC_LIMITS.maxSourceBytes) return null
  if (!isCount(csharp.lineOffset, 1000)) return null
  if (csharp.efCore !== undefined && csharp.efCore !== true) return null
  return {
    kind: 'warm',
    protocolVersion: PROTOCOL_VERSION,
    language,
    csharp: { harness: csharp.harness, source: csharp.source, lineOffset: csharp.lineOffset, ...(csharp.efCore ? { efCore: true as const } : {}) },
  }
}

const isName = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(v)

function parseSqlSeed(value: unknown): ExecuteRequest['sql'] | null {
  if (!isRec(value) || !hasOnly(value, ['schema', 'tables'])) return null
  if (typeof value.schema !== 'string' || utf8(value.schema) > EXEC_LIMITS.maxSourceBytes) return null
  const tables = value.tables
  if (!Array.isArray(tables) || tables.length === 0 || tables.length > 32) return null
  const parsed: SqlTableSeed[] = []
  for (const t of tables) {
    if (!isRec(t) || !hasOnly(t, ['table', 'key', 'columns']) || !isName(t.table) || !isName(t.key)) return null
    if (!Array.isArray(t.columns) || t.columns.length === 0 || t.columns.length > 64) return null
    const columns: SqlTableSeed['columns'] = []
    for (const c of t.columns) {
      if (!isRec(c) || !hasOnly(c, ['column', 'key']) || !isName(c.column) || !isName(c.key)) return null
      columns.push({ column: c.column, key: c.key })
    }
    parsed.push({ table: t.table, key: t.key, columns })
  }
  return { schema: value.schema, tables: parsed }
}

const OUTCOMES: CaseOutcomeKind[] = ['returned', 'threw', 'timeout', 'memory', 'not-run']
const FAILURES: RunFailure[] = ['busy', 'invalid-request', 'infrastructure', 'watchdog']

/** Validates messages coming back from the runner (or its worker). */
export function parseExecutionEvent(value: unknown): CaseResultMessage | RunStageMessage | CompileWarningsMessage | RunEndMessage | null {
  if (!isRec(value) || value.protocolVersion !== PROTOCOL_VERSION || !isId(value.runId)) return null
  const base = { protocolVersion: PROTOCOL_VERSION, runId: value.runId }
  switch (value.kind) {
    case 'runStage': {
      if (!hasOnly(value, ['kind', 'protocolVersion', 'runId', 'stage'])) return null
      const stage = value.stage
      if (stage !== 'java' && stage !== 'python' && stage !== 'runtime' && stage !== 'references' && stage !== 'ef-core' && stage !== 'compiling' && stage !== 'testing') return null
      return { kind: 'runStage', ...base, stage }
    }
    case 'runComplete':
    case 'cancelled':
      return hasOnly(value, ['kind', 'protocolVersion', 'runId']) ? { kind: value.kind, ...base } : null
    case 'compileWarnings':
    case 'compileFailed': {
      if (!hasOnly(value, ['kind', 'protocolVersion', 'runId', 'diagnostics'])) return null
      const list = value.diagnostics
      if (!Array.isArray(list) || list.length > 50) return null
      const diagnostics: CompileDiagnostic[] = []
      for (const d of list) {
        if (!isRec(d) || !hasOnly(d, ['line', 'column', 'message'])) return null
        if (!isCount(d.line, 1_000_000) || !isCount(d.column, 1_000_000)) return null
        if (typeof d.message !== 'string' || d.message.length > 2000) return null
        diagnostics.push({ line: d.line, column: d.column, message: d.message })
      }
      return { kind: value.kind, ...base, diagnostics }
    }
    case 'runFailed':
      if (!hasOnly(value, ['kind', 'protocolVersion', 'runId', 'reason'])) return null
      return FAILURES.includes(value.reason as RunFailure) ? { kind: 'runFailed', ...base, reason: value.reason as RunFailure } : null
    case 'caseResult': {
      if (!hasOnly(value, ['kind', 'protocolVersion', 'runId', 'caseId', 'outcome', 'value', 'error', 'stdout', 'durationMs', 'steps']))
        return null
      const { caseId, outcome, stdout, durationMs } = value
      if (!isId(caseId) || !OUTCOMES.includes(outcome as CaseOutcomeKind)) return null
      if (typeof stdout !== 'string' || utf8(stdout) > EXEC_LIMITS.maxStdoutBytes + 64) return null
      if (!isDuration(durationMs)) return null
      const message: CaseResultMessage = { kind: 'caseResult', ...base, caseId, outcome: outcome as CaseOutcomeKind, stdout, durationMs }
      if (outcome === 'returned') {
        if (!Object.hasOwn(value, 'value') || !isJsonData(value.value) || jsonBytes(value.value) > EXEC_LIMITS.maxValueBytes)
          return null
        message.value = value.value
      } else if (Object.hasOwn(value, 'value')) return null
      if (outcome === 'threw') {
        if (typeof value.error !== 'string' || value.error.length > EXEC_LIMITS.maxErrorChars + 1) return null
        message.error = value.error
      } else if (Object.hasOwn(value, 'error')) return null
      if (Object.hasOwn(value, 'steps')) {
        if (outcome !== 'returned' || !isCount(value.steps, MAX_STEPS)) return null
        message.steps = value.steps
      }
      return message
    }
    default:
      return null
  }
}
