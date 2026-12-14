import { ref, shallowRef } from 'vue'
import { bannedMessage, codecsFor, csharpHarness, csharpNeedsEfCore, csharpSolution, findBannedUse, judgeSuite, type CaseReport, type SuiteResult, type TestCase } from '@practice/judge'
import type { ChallengePack } from '../content/catalogue.ts'
import type { Diagnostic } from '../editor/monaco.ts'
import { recordSubmission, type Attempt, type Completion, type Effort } from '../storage/db.ts'
import { newRunId, runner, startRun, type RunHandle } from '../runner/session.ts'

export type RunMode = 'examples' | 'submit'

export type RunState =
  | { kind: 'idle' }
  | { kind: 'preparing'; mode: RunMode }
  | { kind: 'compiling'; mode: RunMode }
  | { kind: 'running'; mode: RunMode; done: number; total: number }
  | { kind: 'complete'; mode: RunMode; result: SuiteResult; best?: number; completion?: Completion }
  | { kind: 'compile-error'; mode: RunMode; diagnostics: Diagnostic[] }
  | { kind: 'cancelled'; mode: RunMode }
  | { kind: 'failed'; mode: RunMode; message: string }

export type RunLanguage = 'javascript' | 'typescript' | 'csharp'

type Recorded = { best: number; completion: Completion | null }

export type Compiler = () => Promise<{ js: string | null; diagnostics: Diagnostic[] }>

const FAILURE_TEXT = {
  busy: 'The runner was still busy with an earlier run. Try again.',
  'invalid-request': 'The runner refused this request. Reload the page and try again.',
  infrastructure: 'Something went wrong running your code (not your fault). Try again; reload if it keeps happening.',
  watchdog: 'The runner stopped responding, so it was restarted. Try again.',
} as const

function newAttemptId(): string {
  return crypto.randomUUID()
}

/**
 * The run state machine: idle → preparing → compiling → running → complete,
 * with distinct terminal states for compile errors, Stop and infrastructure faults.
 */
export function useRun() {
  const state = shallowRef<RunState>({ kind: 'idle' })
  /** Source that produced the visible results (to flag stale results). */
  const resultSource = ref<string | null>(null)
  let handle: RunHandle | null = null
  let stopped = false

  const busy = () => ['preparing', 'compiling', 'running'].includes(state.value.kind)

  async function run(opts: {
    mode: RunMode
    pack: ChallengePack
    packHash: string
    language: RunLanguage
    source: string
    compile: Compiler
    /** Effort since the last record, saved with a submission. */
    effort?: Effort
    onRecorded?: (best: number) => void
  }) {
    if (busy()) return
    const { mode, pack, source } = opts
    stopped = false
    resultSource.value = source
    const cases: TestCase[] = mode === 'examples' ? pack.cases.filter((c) => c.group === 'example') : pack.cases

    state.value = { kind: 'preparing', mode }
    let connection
    try {
      connection = await runner()
    } catch {
      state.value = { kind: 'failed', mode, message: 'The code runner could not start. Check your connection and try again.' }
      return
    }
    if (stopped) return void (state.value = { kind: 'cancelled', mode })

    const compileError = async (diagnostics: Diagnostic[]) => {
      state.value = { kind: 'compile-error', mode, diagnostics }
      if (mode === 'submit') await record(opts, { outcome: 'compile-error', score: 0, passed: 0, total: cases.length, cases: [] })
    }

    state.value = { kind: 'compiling', mode }
    // JS/TS are checked (and TS emitted) in the app first. C# compiles in the runner, with Roslyn.
    let program: Pick<Parameters<typeof startRun>[1], 'language' | 'source' | 'csharp'>
    if (opts.language === 'csharp') {
      const banned = findBannedUse(source, pack.meta.bannedNamespaces ?? [])
      if (banned) return compileError([{ line: banned.line, column: banned.column, message: bannedMessage(banned.namespace) }])
      const wrapped = csharpSolution(source)
      const efCore = csharpNeedsEfCore(pack.meta) ? { efCore: true as const } : {}
      program = { language: 'csharp', source: wrapped.text, csharp: { harness: csharpHarness(pack.meta), lineOffset: wrapped.lineOffset, ...efCore } }
    } else {
      const { js, diagnostics } = await opts.compile()
      if (stopped) return void (state.value = { kind: 'cancelled', mode })
      if (!js) return compileError(diagnostics)
      program = { language: 'javascript', source: js }
    }

    const reports: CaseReport[] = []
    if (opts.language !== 'csharp') state.value = { kind: 'running', mode, done: 0, total: cases.length }
    handle = startRun(
      connection,
      {
        runId: newRunId(),
        ...program,
        entry: pack.meta.entry.name,
        cases: cases.map((c) => ({ caseId: c.id, args: c.args })),
        codecs: codecsFor(pack.meta),
      },
      (m) => {
        const { caseId, outcome, stdout, durationMs } = m
        if (outcome === 'returned') reports.push({ caseId, outcome, value: m.value, stdout, durationMs })
        else if (outcome === 'threw') reports.push({ caseId, outcome, error: m.error ?? '', stdout, durationMs })
        else reports.push({ caseId, outcome, stdout, durationMs })
        state.value = { kind: 'running', mode, done: reports.length, total: cases.length }
      },
    )
    const end = await handle.done
    handle = null
    if (end.kind === 'cancelled' || stopped) {
      state.value = { kind: 'cancelled', mode }
      return
    }
    if (end.kind === 'compileFailed') return compileError(end.diagnostics)
    if (end.kind === 'runFailed' && end.reason !== 'watchdog') {
      state.value = { kind: 'failed', mode, message: FAILURE_TEXT[end.reason] }
      return
    }
    if (end.kind === 'runFailed') {
      state.value = { kind: 'failed', mode, message: FAILURE_TEXT.watchdog }
      return
    }
    // Grading happens here, in the trusted parent. Unreported cases count as not run (failed).
    const result = judgeSuite(pack.meta, cases, reports)
    let recorded: Recorded | undefined
    if (mode === 'submit') {
      recorded = await record(opts, {
        outcome: 'scored',
        score: result.score,
        passed: result.passed,
        total: result.total,
        cases: result.cases.map((c) => ({ caseId: c.caseId, verdict: c.verdict })),
      })
    }
    state.value = {
      kind: 'complete',
      mode,
      result,
      ...(recorded ? { best: recorded.best } : {}),
      ...(recorded?.completion ? { completion: recorded.completion } : {}),
    }
  }

  async function record(
    opts: { pack: ChallengePack; packHash: string; language: RunLanguage; source: string; effort?: Effort; onRecorded?: (best: number) => void },
    summary: Pick<Attempt, 'outcome' | 'score' | 'passed' | 'total' | 'cases'>,
  ): Promise<Recorded | undefined> {
    const attempt: Attempt = {
      attemptId: newAttemptId(),
      challengeId: opts.pack.meta.id,
      revision: opts.pack.meta.revision,
      language: opts.language,
      source: opts.source,
      packHash: opts.packHash,
      submittedUtc: new Date().toISOString(),
      pinned: false,
      ...summary,
    }
    try {
      const { progress, completion } = await recordSubmission(attempt, opts.effort)
      opts.onRecorded?.(progress.best)
      return { best: progress.best, completion }
    } catch {
      return undefined
    }
  }

  function stop() {
    if (!busy()) return
    stopped = true
    handle?.stop()
  }

  /** Forget the results, e.g. when the page moves to another challenge or language. */
  function clear() {
    stop()
    state.value = { kind: 'idle' }
    resultSource.value = null
  }

  return { state, resultSource, run, stop, clear, busy }
}
