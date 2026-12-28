import type { CaseResultMessage, CompileDiagnostic, ExecuteRequest, RunEndMessage, RunStageMessage, WarmRequest, WireCodec } from '@practice/contracts'
import { siteConfig } from '../config.ts'
import { RunnerConnection, type RunnerStatus } from './connection.ts'

/** Per-suite limits (from the brief). Timers start here, in the trusted parent. */
export const LIMITS = {
  executionMs: 5_000,
  efExecutionMs: 15_000,
  coldLoadMs: 30_000,
  cancelAckMs: 2_000,
  outputBytes: 64 * 1024,
  memoryBytes: 64 * 1024 * 1024,
} as const

let current: RunnerConnection | null = null
let connecting: Promise<RunnerConnection> | null = null

function host(): HTMLElement {
  let el = document.getElementById('runner-host')
  if (!el) {
    el = document.createElement('div')
    el.id = 'runner-host'
    el.hidden = true
    document.body.appendChild(el)
  }
  return el
}

export class RunnerUnavailable extends Error {
  readonly status: RunnerStatus
  constructor(status: RunnerStatus) {
    super(`Runner unavailable: ${status.state}`)
    this.status = status
  }
}

/** One shared runner frame for the app. Recreated if it was torn down. */
export function runner(): Promise<RunnerConnection> {
  if (current?.ready) return Promise.resolve(current)
  connecting ??= RunnerConnection.connect({ origin: siteConfig.runnerOrigin, host: host(), timeoutMs: LIMITS.coldLoadMs })
    .then(({ connection, status }) => {
      if (status.state !== 'ready') throw new RunnerUnavailable(status)
      current = connection
      return connection
    })
    .finally(() => {
      connecting = null
    })
  return connecting
}

/**
 * Loads a language's engine in the runner before the learner presses Run tests, so the first
 * run doesn't wait for the download (.NET and Python take seconds). Best effort: a failure
 * here only means the first run loads it, as before. Skipped when the browser asks to save data.
 */
export function warmRuntime(request: Omit<WarmRequest, 'kind' | 'protocolVersion'>) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return
  void runner().then((runner) => runner.warm(request), () => undefined)
}

function discard(connection: RunnerConnection) {
  connection.dispose()
  if (current === connection) current = null
}

export type RunHandle = {
  /** Resolves with how the run ended. Never rejects. */
  done: Promise<RunEndMessage>
  stop: () => void
}

let runCounter = 0
export function newRunId(): string {
  return `run-${Date.now().toString(36)}-${(runCounter++).toString(36)}`
}

/**
 * Sends a suite to the runner. The parent owns the deadline: if the runner
 * neither finishes nor acknowledges a cancel in time, the frame is destroyed
 * and rebuilt on the next run.
 */
export function startRun(
  connection: RunnerConnection,
  request: {
    runId: string
    language: ExecuteRequest['language']
    source: string
    entry: string
    cases: { caseId: string; args: unknown[] }[]
    codecs: { params: WireCodec[]; returns: WireCodec }
    /** Class-style challenges: the methods whose results are ignored. */
    classEntry?: NonNullable<ExecuteRequest['classEntry']>
    /** Challenges tested by code: the built-ins that are switched off. */
    script?: NonNullable<ExecuteRequest['script']>
    /** Java only: the generated Main.java. */
    java?: NonNullable<ExecuteRequest['java']>
    /** C# only: the generated harness, the wrapper's line offset, and whether it needs EF Core. */
    csharp?: NonNullable<ExecuteRequest['csharp']>
    /** SQL only: the query lab's model, to seed each case's database. */
    sql?: NonNullable<ExecuteRequest['sql']>
  },
  onCase: (m: CaseResultMessage) => void,
  onStage?: (stage: RunStageMessage['stage']) => void,
  onWarnings?: (warnings: CompileDiagnostic[]) => void,
): RunHandle {
  let stopping = false
  let ackTimer: number | undefined
  const stop = () => {
    if (stopping) return
    stopping = true
    connection.cancel(request.runId)
    ackTimer = window.setTimeout(() => {
      connection.abandon(request.runId)
      discard(connection)
    }, LIMITS.cancelAckMs)
  }
  // Distinguish a deadline from Stop, even if the worker acknowledges cancellation.
  let timedOut = false
  const timeout = () => {
    if (stopping) return
    timedOut = true
    stop()
  }
  const executionMs = request.csharp?.efCore ? LIMITS.efExecutionMs : LIMITS.executionMs
  const watchdog = window.setTimeout(timeout, executionMs + LIMITS.coldLoadMs)
  let suiteTimer: number | undefined
  const execution = connection.execute(
    {
      ...request,
      limits: { executionMs, outputBytes: LIMITS.outputBytes, memoryBytes: LIMITS.memoryBytes },
    },
    onCase,
    (stage) => {
      // C# reports when compilation finishes. A stuck first case cannot stop
      // the parent's clock, and repeat events cannot extend either deadline.
      if (stage === 'testing' && suiteTimer === undefined) suiteTimer = window.setTimeout(timeout, executionMs + (request.language === 'python' ? 1000 : 0))
      onStage?.(stage)
    },
    onWarnings,
  )
  const done = execution.then((end): RunEndMessage => {
    clearTimeout(watchdog)
    clearTimeout(suiteTimer)
    clearTimeout(ackTimer)
    if (timedOut && end.kind === 'cancelled') {
      return { kind: 'runFailed', protocolVersion: end.protocolVersion, runId: end.runId, reason: 'watchdog' }
    }
    return end
  })
  return { done, stop }
}
