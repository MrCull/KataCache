import { ref, shallowRef } from 'vue'
import { bannedMessage, csharpHarness, csharpNeedsEfCore, csharpSolution, findBannedUse, judgeSuite, runShape, type CaseReport, type SuiteResult, type TestCase } from '@practice/judge'
import type { ChallengePack } from '../content/catalogue.ts'
import type { Diagnostic } from '../editor/monaco.ts'
import { recordSubmission, type Attempt, type Completion, type Effort } from '../storage/db.ts'
import { newRunId, runner, startRun, type RunHandle } from '../runner/session.ts'
import { track } from '../analytics.ts'

export type RunState =
  | { kind: 'idle' }
  | { kind: 'preparing' }
  /** `coldStart`: C# has to load in the runner first, shown as "Preparing C#…" until the first test result arrives. */
  | { kind: 'compiling'; coldStart?: boolean }
  | { kind: 'running'; done: number; total: number }
  /** `unscored`: the untouched starter ran, so nothing was saved. */
  | { kind: 'complete'; result: SuiteResult; best?: number; completion?: Completion; unscored?: boolean }
  | { kind: 'compile-error'; diagnostics: Diagnostic[]; unscored?: boolean }
  | { kind: 'cancelled' }
  | { kind: 'failed'; message: string }

export type RunLanguage = 'javascript' | 'typescript' | 'csharp'

type Recorded = { best: number; completion: Completion | null }

export type Compiler = () => Promise<{ js: string | null; diagnostics: Diagnostic[] }>

const FAILURE_TEXT = {
  busy: 'The runner was still busy with an earlier run. Try again.',
  'invalid-request': 'The runner refused this request. Reload the page and try again.',
  infrastructure: 'Something went wrong running your code (not your fault). Try again; reload if it keeps happening.',
  watchdog: 'The runner stopped responding, so it was restarted. Try again.',
} as const

/**
 * Whether the runner has C# loaded: true once a C# run ends normally. The runner
 * keeps its C# worker between such runs and drops it on Stop or a failure.
 */
let csharpLoaded = false

function newAttemptId(): string {
  return crypto.randomUUID()
}

/**
 * The run state machine: idle → preparing → compiling → running → complete,
 * with distinct terminal states for compile errors, Stop and infrastructure faults.
 * Every run tests every case and, once it finishes (complete or compile error), is
 * graded and saved as an attempt (docs/decisions/2026-12-14-one-run-button.md),
 * except a run of the untouched starter, which only shows its results.
 */
export function useRun() {
  const state = shallowRef<RunState>({ kind: 'idle' })
  /** Source that produced the visible results (to flag stale results). */
  const resultSource = ref<string | null>(null)
  /** Source of the last run that finished and was saved: running it again would only repeat the attempt. */
  const savedSource = ref<string | null>(null)
  let handle: RunHandle | null = null
  let stopped = false

  const busy = () => ['preparing', 'compiling', 'running'].includes(state.value.kind)

  async function run(opts: {
    pack: ChallengePack
    packHash: string
    language: RunLanguage
    source: string
    compile: Compiler
    /** Effort since the last record, saved with the attempt. */
    effort: Effort
    /** `scoredRun`: the run reached the tests (it wasn't a compile error). */
    onRecorded?: (best: number, scoredRun: boolean) => void
    /** False for the untouched starter: show its results, but save no attempt and don't block running it again. */
    scored?: boolean
  }) {
    if (busy()) return
    const { pack, source } = opts
    const scored = opts.scored ?? true
    const startedAt = performance.now()
    const about = { challenge_id: pack.meta.id, language: opts.language }
    const failed = (reason: string) => track('run_error', { ...about, reason })
    const cancelled = () => {
      if (opts.language === 'csharp') csharpLoaded = false
      track('run_stopped', about)
      state.value = { kind: 'cancelled' }
    }
    stopped = false
    resultSource.value = source
    const cases: TestCase[] = pack.cases

    state.value = { kind: 'preparing' }
    let connection
    try {
      connection = await runner()
    } catch {
      failed('runner_start')
      state.value = { kind: 'failed', message: 'The code runner could not start. Check your connection and try again.' }
      return
    }
    if (stopped) return cancelled()

    const compileError = async (diagnostics: Diagnostic[]) => {
      state.value = { kind: 'compile-error', diagnostics, ...(scored ? {} : { unscored: true }) }
      if (scored) {
        savedSource.value = source
        await record(opts, { outcome: 'compile-error', score: 0, passed: 0, total: cases.length, cases: [] })
      }
      track('run_tests', { ...about, outcome: 'compile_error', score: 0, passed: 0, total: cases.length, duration_ms: Math.round(performance.now() - startedAt), starter: !scored })
    }

    state.value = { kind: 'compiling', ...(opts.language === 'csharp' && !csharpLoaded ? { coldStart: true } : {}) }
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
      if (stopped) return cancelled()
      if (!js) return compileError(diagnostics)
      program = { language: 'javascript', source: js }
    }

    const reports: CaseReport[] = []
    if (opts.language !== 'csharp') state.value = { kind: 'running', done: 0, total: cases.length }
    handle = startRun(
      connection,
      {
        runId: newRunId(),
        ...program,
        ...runShape(pack.meta),
        cases: cases.map((c) => ({ caseId: c.id, args: c.args })),
      },
      (m) => {
        const { caseId, outcome, stdout, durationMs } = m
        if (outcome === 'returned') reports.push({ caseId, outcome, value: m.value, stdout, durationMs })
        else if (outcome === 'threw') reports.push({ caseId, outcome, error: m.error ?? '', stdout, durationMs })
        else reports.push({ caseId, outcome, stdout, durationMs })
        state.value = { kind: 'running', done: reports.length, total: cases.length }
      },
    )
    const end = await handle.done
    handle = null
    if (end.kind === 'cancelled' || stopped) return cancelled()
    if (opts.language === 'csharp') csharpLoaded = end.kind !== 'runFailed'
    if (end.kind === 'compileFailed') return compileError(end.diagnostics)
    if (end.kind === 'runFailed') failed(end.reason)
    if (end.kind === 'runFailed' && end.reason !== 'watchdog') {
      state.value = { kind: 'failed', message: FAILURE_TEXT[end.reason] }
      return
    }
    if (end.kind === 'runFailed') {
      state.value = { kind: 'failed', message: FAILURE_TEXT.watchdog }
      return
    }
    // Grading happens here, in the trusted parent. Unreported cases count as not run (failed).
    const result = judgeSuite(pack.meta, cases, reports)
    if (scored) savedSource.value = source
    const recorded = scored
      ? await record(opts, {
          outcome: 'scored',
          score: result.score,
          passed: result.passed,
          total: result.total,
          cases: result.cases.map((c) => ({ caseId: c.caseId, verdict: c.verdict })),
        })
      : undefined
    const solved = recorded?.completion
    track('run_tests', {
      ...about,
      duration_ms: Math.round(performance.now() - startedAt),
      outcome: result.score === 100 ? 'passed' : 'failed',
      score: result.score,
      passed: result.passed,
      total: result.total,
      starter: !scored,
    })
    if (solved && !solved.repeat) {
      track('challenge_solved', {
        ...about,
        active_seconds: Math.round(solved.activeMs / 1000),
        runs: solved.runs,
        first_pass: solved.firstPass,
        hint_used: solved.hintUsed,
        solution_revealed: solved.solutionRevealed,
      })
    }
    state.value = {
      kind: 'complete',
      result,
      ...(recorded ? { best: recorded.best } : {}),
      ...(recorded?.completion ? { completion: recorded.completion } : {}),
      ...(scored ? {} : { unscored: true }),
    }
  }

  async function record(
    opts: { pack: ChallengePack; packHash: string; language: RunLanguage; source: string; effort: Effort; onRecorded?: (best: number, scoredRun: boolean) => void },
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
      opts.onRecorded?.(progress.best, summary.outcome === 'scored')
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
    savedSource.value = null
  }

  return { state, resultSource, savedSource, run, stop, clear, busy }
}
