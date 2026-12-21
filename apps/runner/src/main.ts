import {
  PROTOCOL_VERSION,
  STAGED_LANGUAGES,
  originMatches,
  parseExecuteOrCancel,
  parseWarm,
  parseExecutionEvent,
  parseHello,
  parseAppToRunner,
  parseOriginList,
  type CaseResultMessage,
  type CompileWarningsMessage,
  type ExecLanguage,
  type ExecuteRequest,
  type RunEndMessage,
  type RunFailure,
  type RunStageMessage,
  type RunnerToApp,
  type WarmRequest,
} from '@practice/contracts'

const allowedParents = parseOriginList(__APP_ORIGINS__)
/** Extra time beyond the suite limit before the frame kills a silent worker. */
const WATCHDOG_GRACE_MS = 15_000

let port: MessagePort | null = null

type ActiveRun = {
  runId: string
  language: ExecLanguage
  worker: Worker
  seen: Set<string>
  expected: Set<string>
  testing?: boolean
  watchdog: number
}
let active: ActiveRun | null = null

/** How the frame looks after one language's execution worker. */
type Runtime = {
  spawn: () => Worker
  /**
   * `keep`: the worker loads its runtime once and stays warm between runs that end normally,
   * for up to `maxRuns` runs. Stop, a timeout or any failure ends it. `rewarm`: a warm request
   * reaches a kept worker again, because it carries what this challenge needs loaded.
   * Without `keep`, each run gets a fresh worker, and a warm request starts the next run's early.
   */
  keep?: { maxRuns: number; rewarm: boolean }
  /** Time to load the runtime on a cold start, added to the watchdog on top of the suite limit. */
  coldLoadMs: number
  /** The worker can't stop a case itself: at the suite limit, the frame times out the case still running. */
  frameTimesOutCases?: true
}

const RUNTIMES: Record<ExecLanguage, Runtime> = {
  javascript: {
    spawn: () => new Worker(new URL('./js-worker.ts', import.meta.url), { type: 'module', name: 'js-execution' }),
    coldLoadMs: 0,
  },
  sql: {
    spawn: () => new Worker(new URL('./sql-worker.ts', import.meta.url), { type: 'module', name: 'sql-execution' }),
    coldLoadMs: 0,
  },
  /**
   * Loading .NET + Roslyn takes seconds (up to 30 s in the brief). Each run compiles into a fresh
   * assembly, so learner statics start clean, but loaded assemblies are never unloaded, so the
   * worker is replaced after MAX_WARM_CS_RUNS rather than let them pile up.
   */
  csharp: {
    spawn: () => new Worker(new URL('./cs-worker.ts', import.meta.url), { type: 'module', name: 'cs-execution' }),
    keep: { maxRuns: 25, rewarm: true },
    coldLoadMs: 30_000,
  },
  /** Python and Java load their runtime once (docs/decisions/2026-12-18-java.md). */
  python: {
    spawn: () => new Worker(new URL('./python-worker.ts', import.meta.url), { type: 'module', name: 'python-execution' }),
    keep: { maxRuns: Infinity, rewarm: false },
    coldLoadMs: 30_000,
    frameTimesOutCases: true,
  },
  java: {
    spawn: () => new Worker(new URL('./java-worker.ts', import.meta.url), { type: 'module', name: 'java-execution' }),
    keep: { maxRuns: Infinity, rewarm: false },
    coldLoadMs: 30_000,
    frameTimesOutCases: true,
  },
}

/** Warm workers of the languages that keep theirs, and how many runs each has served. */
const kept = new Map<ExecLanguage, { worker: Worker; runs: number }>()
/** The next run's worker, for a language without `keep`, started early by a warm request. */
let spare: { language: ExecLanguage; worker: Worker } | null = null

/** Stop keeping a worker, if it's the one kept for its language. */
function forget(language: ExecLanguage, worker: Worker) {
  if (kept.get(language)?.worker === worker) kept.delete(language)
}

/** The kept worker for a language that keeps one, started if there isn't one yet. */
function keptWorker(language: ExecLanguage): { worker: Worker; runs: number } {
  let entry = kept.get(language)
  if (!entry) kept.set(language, (entry = { worker: RUNTIMES[language].spawn(), runs: 0 }))
  return entry
}

/** Forget a worker that is waiting for a run, wherever it is kept. */
function drop(worker: Worker) {
  for (const [language, entry] of kept) if (entry.worker === worker) kept.delete(language)
  if (worker === spare?.worker) spare = null
  worker.terminate()
}

/** Between runs a worker has nothing to say: anything it does say means its engine failed to load. */
function idle(worker: Worker) {
  worker.onmessage = () => drop(worker)
  worker.onerror = () => drop(worker)
}

/** Starts loading a language's engine before the first run. Never interrupts a run. */
function warm(request: WarmRequest) {
  if (active) return
  const { language } = request
  const { keep, spawn } = RUNTIMES[language]
  let worker: Worker
  if (keep) {
    // C# loads only what it lacks: EF Core for a query lab, and one warm-up compile.
    if (kept.has(language) && !keep.rewarm) return
    worker = keptWorker(language).worker
  } else {
    if (spare?.language === language) return
    if (spare) drop(spare.worker)
    spare = { language, worker: spawn() }
    worker = spare.worker
  }
  idle(worker)
  worker.postMessage(request)
}

function release(run: ActiveRun, normal: boolean) {
  const entry = kept.get(run.language)
  if (entry?.worker === run.worker) {
    if (normal && entry.runs < RUNTIMES[run.language].keep!.maxRuns) return idle(run.worker)
    kept.delete(run.language)
  }
  run.worker.terminate()
}

function send(message: RunnerToApp | CaseResultMessage | RunStageMessage | CompileWarningsMessage | RunEndMessage) {
  port?.postMessage(message)
}

function end(runId: string, message: 'runComplete' | 'cancelled' | 'runFailed', reason?: RunFailure) {
  if (!active || active.runId !== runId) return
  clearTimeout(active.watchdog)
  release(active, message === 'runComplete')
  active = null
  if (message === 'runFailed') send({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId, reason: reason! })
  else send({ kind: message, protocolVersion: PROTOCOL_VERSION, runId })
}

/** Compile errors end the run without executing anything. */
function endWithDiagnostics(message: Extract<RunEndMessage, { kind: 'compileFailed' }>) {
  if (!active || active.runId !== message.runId) return
  clearTimeout(active.watchdog)
  release(active, true)
  active = null
  send(message)
}

function workerFor(language: ExecLanguage): Worker {
  if (RUNTIMES[language].keep) {
    const entry = keptWorker(language)
    entry.runs++
    return entry.worker
  }
  if (spare?.language !== language) return RUNTIMES[language].spawn()
  const { worker } = spare
  spare = null
  return worker
}

function startRun(request: ExecuteRequest) {
  const runtime = RUNTIMES[request.language]
  const worker = workerFor(request.language)
  const run: ActiveRun = {
    runId: request.runId,
    language: request.language,
    worker,
    seen: new Set(),
    expected: new Set(request.cases.map((c) => c.caseId)),
    // Generous: covers engine download + suite limit. Workers normally stop themselves first.
    watchdog: window.setTimeout(
      () => end(request.runId, 'runFailed', 'watchdog'),
      request.limits.executionMs + WATCHDOG_GRACE_MS + runtime.coldLoadMs,
    ),
  }
  active = run
  worker.onmessage = (event) => {
    if (active !== run) return
    const message = parseExecutionEvent(event.data)
    // The worker is ours, but it hosts untrusted code: validate everything.
    if (!message || message.runId !== run.runId) return end(run.runId, 'runFailed', 'infrastructure')
    if (message.kind === 'runStage') {
      if (runtime.frameTimesOutCases && message.stage === 'testing' && !run.testing && !run.seen.size) {
        run.testing = true
        clearTimeout(run.watchdog)
        run.watchdog = window.setTimeout(() => {
          const next = request.cases.find(c => !run.seen.has(c.caseId))
          if (active !== run || !next) return
          send({ kind: 'caseResult', protocolVersion: PROTOCOL_VERSION, runId: run.runId,
            caseId: next.caseId, outcome: 'timeout', stdout: '', durationMs: request.limits.executionMs })
          // The case is still running in the worker, so it can't be kept.
          forget(run.language, run.worker)
          end(run.runId, 'runComplete')
        }, request.limits.executionMs)
      }
      if (STAGED_LANGUAGES.includes(run.language) && !run.seen.size) send(message)
    } else if (message.kind === 'compileWarnings') {
      if (!run.seen.size) send(message)
    } else if (message.kind === 'caseResult') {
      if (!run.expected.has(message.caseId) || run.seen.has(message.caseId)) return end(run.runId, 'runFailed', 'infrastructure')
      run.seen.add(message.caseId)
      send(message)
    } else if (message.kind === 'runComplete') {
      end(run.runId, run.seen.size === run.expected.size ? 'runComplete' : 'runFailed', 'infrastructure')
    } else if (message.kind === 'runFailed') {
      end(run.runId, 'runFailed', message.reason)
    } else if (message.kind === 'compileFailed') {
      endWithDiagnostics(message)
    } else {
      end(run.runId, 'runFailed', 'infrastructure')
    }
  }
  worker.onerror = () => end(run.runId, 'runFailed', 'infrastructure')
  worker.postMessage(request)
}

function onPortMessage(event: MessageEvent) {
  const ping = parseAppToRunner(event.data)
  if (ping) {
    send({ kind: 'pong', protocolVersion: PROTOCOL_VERSION, seq: ping.seq })
    return
  }
  const warmUp = parseWarm(event.data)
  if (warmUp) return warm(warmUp)
  const request = parseExecuteOrCancel(event.data)
  if (!request) {
    const runId = (event.data as { runId?: unknown } | null)?.runId
    if (typeof runId === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(runId))
      send({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId, reason: 'invalid-request' })
    return
  }
  if (request.kind === 'cancel') {
    // Stop = terminate the worker. Pending output is dropped with it.
    if (active?.runId === request.runId) end(request.runId, 'cancelled')
    return
  }
  if (active) {
    send({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'busy' })
    return
  }
  startRun(request)
}

function onWindowMessage(event: MessageEvent) {
  // Only one handshake per page load; later window messages are ignored.
  if (port) return
  // Must be framed, and the message must come from our direct parent...
  if (window.parent === window || event.source !== window.parent) return
  // ...which must be an allowed app origin.
  if (!originMatches(event.origin, allowedParents)) return
  const hello = parseHello(event.data)
  const transferred = event.ports[0]
  if (!hello || !transferred || event.ports.length !== 1) return

  if (hello.protocolVersion !== PROTOCOL_VERSION) {
    transferred.postMessage({
      kind: 'reject',
      sessionId: hello.sessionId,
      reason: 'protocol-mismatch',
      supportedVersions: [PROTOCOL_VERSION],
    } satisfies RunnerToApp)
    transferred.close()
    return
  }

  port = transferred
  port.onmessage = onPortMessage
  window.removeEventListener('message', onWindowMessage)
  send({
    kind: 'ready',
    protocolVersion: PROTOCOL_VERSION,
    sessionId: hello.sessionId,
    runnerBuild: __RUNNER_BUILD__,
  })
}

window.addEventListener('message', onWindowMessage)
