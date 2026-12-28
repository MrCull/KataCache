import { ref, shallowRef } from 'vue'
import { STAGED_LANGUAGES, type RunStageMessage } from '@practice/contracts'
import { bannedMessage, findBannedType, typeCheckFor, type TypeCheck, type TypeReport, csharpHarness, javaHarness, csharpNeedsEfCore, csharpSolution, findBannedUse, judgeSuite, runShape, sqlSetup, type CaseReport, type SuiteResult, type TestCase } from '@practice/judge'
import type { ChallengePack } from '../content/catalogue.ts'
import type { Diagnostic } from '../editor/monaco.ts'
import { recordSubmission, type Attempt, type Completion, type Effort } from '../storage/db.ts'
import { newRunId, runner, startRun, warmRuntime, type RunHandle } from '../runner/session.ts'
import { UPGRADE_FOR_JAVA, supportsWasmGc } from '../runner/wasmGc.ts'
import { track } from '../analytics.ts'
import type { BestRun } from './yourWork.ts'

export type RunState =
  | { kind: 'idle' }
  | { kind: 'preparing' }
  /** `java`: the stage is Java's, so it is named for Java rather than C#. */
  | { kind: 'compiling'; stage?: Exclude<RunStageMessage['stage'], 'testing'>; java?: true }
  | { kind: 'running'; done: number; total: number }
  /** `unscored`: the untouched starter ran, so nothing was saved. */
  /** `warnings`: C# comparisons that compiled but probably don't do what was meant. */
  | { kind: 'complete'; result: SuiteResult; warnings?: Diagnostic[]; best?: number; completion?: Completion; unscored?: boolean }
  | { kind: 'compile-error'; diagnostics: Diagnostic[]; unscored?: boolean }
  | { kind: 'cancelled' }
  | { kind: 'failed'; message: string }

export type RunLanguage = 'javascript' | 'typescript' | 'csharp' | 'java' | 'python' | 'sql'

type Recorded = { best: number; completion: Completion | null }

export type Compiler = () => Promise<{ js: string | null; diagnostics: Diagnostic[] }>

const FAILURE_TEXT = {
  busy: 'The runner was still busy with an earlier run. Try again.',
  'invalid-request': 'The runner refused this request. Reload the page and try again.',
  infrastructure: 'Something went wrong running your code (not your fault). Try again; reload if it keeps happening.',
  watchdog: 'The runner took too long. Run the tests again to retry.',
} as const

/** Starts loading what a run of this challenge needs, before Run tests (see `warmRuntime`). */
export function warmUp(pack: ChallengePack, language: RunLanguage, source: string) {
  // Without WebAssembly GC, Java can't load: a run says it's time to upgrade instead.
  if (language === 'java' && !supportsWasmGc()) return
  // Types are checked in the page, not the runner.
  if (pack.meta.entry.kind === 'types') return
  if (language !== 'csharp') return warmRuntime({ language: language === 'typescript' ? 'javascript' : language })
  const wrapped = csharpSolution(source)
  const efCore = csharpNeedsEfCore(pack.meta) ? { efCore: true as const } : {}
  warmRuntime({ language, csharp: { harness: csharpHarness(pack.meta), source: wrapped.text, lineOffset: wrapped.lineOffset, ...efCore } })
}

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
  let generation = 0

  const busy = () => ['preparing', 'compiling', 'running'].includes(state.value.kind)

  async function run(opts: {
    pack: ChallengePack
    packHash: string
    language: RunLanguage
    source: string
    compile: Compiler
    /** Types challenges run in the TypeScript checker rather than the runner. */
    checkTypes?: (check: TypeCheck) => Promise<{ caseId: string; value: TypeReport }[]>
    /** Effort since the last record, saved with the attempt. */
    effort: Effort
    /** `scoredRun`: the run reached the tests (it wasn't a compile error). `newBest`: this run's counts, when it set or matched the best. */
    onRecorded?: (best: number, scoredRun: boolean, newBest: BestRun | null) => void
    /** False for the untouched starter: show its results, but save no attempt and don't block running it again. */
    scored?: boolean
    /** Replay shows real results without recording attempts or changing progress. */
    replay?: boolean
  }) {
    if (busy()) return
    const { pack, source } = opts
    const scored = opts.scored ?? true
    const startedAt = performance.now()
    const about = { challenge_id: pack.meta.id, language: opts.language }
    const failed = (reason: string) => track('run_error', { ...about, reason })
    const cancelled = () => track('run_stopped', about)
    // A late compiler response or Stop acknowledgement belongs to the old run.
    const runGeneration = ++generation
    const current = () => runGeneration === generation
    resultSource.value = source
    const cases: TestCase[] = pack.cases

    state.value = { kind: 'preparing' }
    const { entry } = pack.meta
    let connection: Awaited<ReturnType<typeof runner>> | null = null
    try {
      if (entry.kind !== 'types') connection = await runner()
    } catch {
      if (!current()) return cancelled()
      failed('runner_start')
      state.value = { kind: 'failed', message: 'The code runner could not start. Check your connection and try again.' }
      return
    }
    if (!current()) return cancelled()

    const compileError = async (diagnostics: Diagnostic[]) => {
      state.value = { kind: 'compile-error', diagnostics, ...(scored ? {} : { unscored: true }) }
      if (scored && !opts.replay) {
        savedSource.value = source
        await record(opts, { outcome: 'compile-error', score: 0, passed: 0, total: cases.length, cases: [] })
      }
      track('run_tests', { ...about, outcome: 'compile_error', score: 0, passed: 0, total: cases.length, duration_ms: Math.round(performance.now() - startedAt), starter: !scored })
    }

    state.value = { kind: 'compiling' }
    // JS/TS are checked (and TS emitted) in the app first. C# compiles in the runner, with Roslyn.
    // SQL goes as written, with the lab's model to seed each case's database.
    let program: Pick<Parameters<typeof startRun>[1], 'language' | 'source' | 'csharp' | 'java' | 'sql'>
    if (opts.language === 'python') {
      program = { language: 'python', source }
    } else if (opts.language === 'java') {
      if (!supportsWasmGc()) {
        failed('unsupported_browser')
        state.value = { kind: 'failed', message: UPGRADE_FOR_JAVA }
        return
      }
      // Java compiles in the runner too, with teavm-javac, beside a generated Main.java that runs each case.
      program = { language: 'java', source, java: { harness: javaHarness(pack.meta) } }
    } else if (opts.language === 'sql') {
      if (pack.meta.entry.kind !== 'query') throw new Error('SQL runs only on query labs')
      program = { language: 'sql', source, sql: sqlSetup(pack.meta.entry.model) }
    } else if (opts.language === 'csharp') {
      const banned = findBannedUse(source, pack.meta.bannedNamespaces ?? [])
      if (banned) return compileError([{ line: banned.line, column: banned.column, message: bannedMessage(banned.namespace) }])
      const wrapped = csharpSolution(source)
      const efCore = csharpNeedsEfCore(pack.meta) ? { efCore: true as const } : {}
      program = { language: 'csharp', source: wrapped.text, csharp: { harness: csharpHarness(pack.meta), lineOffset: wrapped.lineOffset, ...efCore } }
    } else {
      const banned = entry.kind === 'types' ? findBannedType(source, entry) : null
      if (banned) return compileError([banned])
      let compiled
      try {
        compiled = await opts.compile()
      } catch {
        if (!current()) return cancelled()
        failed('compiler')
        state.value = { kind: 'failed', message: 'The editor could not check your code. Try running it again.' }
        return
      }
      const { js, diagnostics } = compiled
      if (!current()) return cancelled()
      if (!js) return compileError(diagnostics)
      program = { language: 'javascript', source: js }
    }

    const reports: CaseReport[] = []
    let warnings: Diagnostic[] = []
    if (!connection) {
      try {
        if (!opts.checkTypes) throw new Error('No type checker')
        reports.push(...(await opts.checkTypes(typeCheckFor(source, cases))).map((r) => ({ ...r, outcome: 'returned' as const, stdout: '', durationMs: 0 })))
      } catch {
        if (!current()) return cancelled()
        failed('compiler')
        state.value = { kind: 'failed', message: 'The editor could not check your types. Try running it again.' }
        return
      }
      if (!current()) return cancelled()
      return finish()
    }
    // Languages without load stages start testing at once.
    if (!STAGED_LANGUAGES.includes(program.language)) state.value = { kind: 'running', done: 0, total: cases.length }
    handle = startRun(
      connection,
      {
        runId: newRunId(),
        ...program,
        ...runShape(pack.meta),
        cases: cases.map((c) => ({ caseId: c.id, args: c.args })),
      },
      (m) => {
        if (!current()) return
        const { caseId, outcome, stdout, durationMs } = m
        if (outcome === 'returned') reports.push({ caseId, outcome, value: m.value, stdout, durationMs, ...(m.steps === undefined ? {} : { steps: m.steps }) })
        else if (outcome === 'threw') reports.push({ caseId, outcome, error: m.error ?? '', stdout, durationMs })
        else reports.push({ caseId, outcome, stdout, durationMs })
        state.value = { kind: 'running', done: reports.length, total: cases.length }
      },
      (stage) => {
        if (!current() || reports.length) return
        state.value = stage === 'testing'
          ? { kind: 'running', done: 0, total: cases.length }
          : { kind: 'compiling', stage, ...(opts.language === 'java' ? { java: true as const } : {}) }
      },
      (found) => (warnings = found),
    )
    const end = await handle.done
    if (!current()) return cancelled()
    handle = null
    if (end.kind === 'cancelled') {
      state.value = { kind: 'cancelled' }
      return cancelled()
    }
    if (end.kind === 'compileFailed') return compileError(end.diagnostics)
    if (end.kind === 'runFailed') {
      failed(end.reason)
      state.value = { kind: 'failed', message: FAILURE_TEXT[end.reason] }
      return
    }
    return finish()

    async function finish() {
      // Grading happens here, in the trusted parent. Unreported cases count as not run (failed).
      const result = judgeSuite(pack.meta, cases, reports)
      if (scored) savedSource.value = source
      const recorded = scored && !opts.replay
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
      if (!current()) return
      state.value = {
        kind: 'complete',
        result,
        ...(warnings.length ? { warnings } : {}),
        ...(recorded ? { best: recorded.best } : {}),
        ...(recorded?.completion ? { completion: recorded.completion } : {}),
        ...(opts.replay && result.score === 100 ? { completion: {
          activeMs: 0, runs: 1, firstPass: true, personalBest: false, fastestMs: 0,
          repeat: false, hintUsed: false, solutionRevealed: false,
        } } : {}),
        ...(scored ? {} : { unscored: true }),
      }
    }
  }

  async function record(
    opts: { pack: ChallengePack; packHash: string; language: RunLanguage; source: string; effort: Effort; onRecorded?: (best: number, scoredRun: boolean, newBest: BestRun | null) => void },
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
      // Matching the best counts too: after a compile error set best 0, a run scoring 0 is what the label describes.
      const newBest = progress.best === attempt.score ? { passed: attempt.passed, total: attempt.total } : null
      opts.onRecorded?.(progress.best, summary.outcome === 'scored', newBest)
      return { best: progress.best, completion }
    } catch {
      return undefined
    }
  }

  function stop() {
    if (!busy()) return
    generation++
    handle?.stop()
    handle = null
    state.value = { kind: 'cancelled' }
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
