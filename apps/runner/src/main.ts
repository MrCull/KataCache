import {
  PROTOCOL_VERSION,
  originMatches,
  parseExecuteOrCancel,
  parseWarm,
  parseExecutionEvent,
  parseHello,
  parseAppToRunner,
  parseOriginList,
  type CaseResultMessage,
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
  language: ExecuteRequest['language']
  worker: Worker
  seen: Set<string>
  expected: Set<string>
  testing?: boolean
  watchdog: number
}
let active: ActiveRun | null = null

/**
 * Loading .NET + Roslyn takes seconds, so the C# worker stays warm between runs that end
 * normally. Each run compiles into a fresh assembly, so learner statics start clean. Stop,
 * a timeout or any failure terminates it; so does reaching MAX_WARM_CS_RUNS, because loaded
 * assemblies are never unloaded and would otherwise pile up.
 */
const MAX_WARM_CS_RUNS = 25
/** Python and Java load their runtime once and stay warm until a run ends abnormally (docs/decisions/2026-12-18-java.md). */
let python: Worker | null = null
let java: Worker | null = null
let warmCs: { worker: Worker; runs: number } | null = null

/**
 * JavaScript and SQL get a fresh worker per run. A warm request starts the next run's
 * worker early, so the first run doesn't wait for its engine to download.
 */
let spare: { language: 'javascript' | 'sql'; worker: Worker } | null = null

function spawn(language: ExecuteRequest['language']): Worker {
  return language === 'python'
    ? new Worker(new URL('./python-worker.ts', import.meta.url), { type: 'module', name: 'python-execution' })
    : language === 'java'
    ? new Worker(new URL('./java-worker.ts', import.meta.url), { type: 'module', name: 'java-execution' })
    : language === 'csharp'
      ? new Worker(new URL('./cs-worker.ts', import.meta.url), { type: 'module', name: 'cs-execution' })
      : language === 'sql'
        ? new Worker(new URL('./sql-worker.ts', import.meta.url), { type: 'module', name: 'sql-execution' })
        : new Worker(new URL('./js-worker.ts', import.meta.url), { type: 'module', name: 'js-execution' })
}

/** Forget a worker that is waiting for a run, wherever it is kept. */
function drop(worker: Worker) {
  if (worker === python) python = null
  if (worker === java) java = null
  if (worker === warmCs?.worker) warmCs = null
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
  let worker: Worker
  if (language === 'python') {
    if (python) return
    worker = python = spawn('python')
  } else if (language === 'java') {
    if (java) return
    worker = java = spawn('java')
  } else if (language === 'csharp') {
    // The worker loads only what it lacks: EF Core for a query lab, and one warm-up compile.
    worker = (warmCs ??= { worker: spawn('csharp'), runs: 0 }).worker
  } else {
    if (spare?.language === language) return
    if (spare) drop(spare.worker)
    spare = { language, worker: spawn(language) }
    worker = spare.worker
  }
  idle(worker)
  worker.postMessage(request)
}

function release(run: ActiveRun, normal: boolean) {
  if (run.worker === python || run.worker === java) {
    if (normal) return idle(run.worker)
    if (run.worker === python) python = null
    else java = null
  }
  if (run.language === 'csharp' && warmCs?.worker === run.worker) {
    if (normal && warmCs.runs < MAX_WARM_CS_RUNS) return idle(run.worker)
    warmCs = null
  }
  run.worker.terminate()
}

function send(message: RunnerToApp | CaseResultMessage | RunStageMessage | RunEndMessage) {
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

/** C# compile errors end the run without executing anything. */
function endWithDiagnostics(message: Extract<RunEndMessage, { kind: 'compileFailed' }>) {
  if (!active || active.runId !== message.runId) return
  clearTimeout(active.watchdog)
  release(active, true)
  active = null
  send(message)
}

/** C# needs a cold .NET + Roslyn load (up to 30 s in the brief) on top of the suite limit. */
const COLD_LOAD_MS = { javascript: 0, csharp: 30_000, java: 30_000, python: 30_000, sql: 0 } as const

function csWorker(): Worker {
  warmCs ??= { worker: spawn('csharp'), runs: 0 }
  warmCs.runs++
  return warmCs.worker
}

function disposableWorker(language: 'javascript' | 'sql'): Worker {
  if (spare?.language !== language) return spawn(language)
  const { worker } = spare
  spare = null
  return worker
}

function startRun(request: ExecuteRequest) {
  const worker =
    request.language === 'python'
      ? (python ??= spawn('python'))
      : request.language === 'java'
        ? (java ??= spawn('java'))
        : request.language === 'csharp'
          ? csWorker()
          : disposableWorker(request.language)
  const run: ActiveRun = {
    runId: request.runId,
    language: request.language,
    worker,
    seen: new Set(),
    expected: new Set(request.cases.map((c) => c.caseId)),
    // Generous: covers engine download + suite limit. QuickJS normally stops itself first.
    watchdog: window.setTimeout(
      () => end(request.runId, 'runFailed', 'watchdog'),
      request.limits.executionMs + WATCHDOG_GRACE_MS + COLD_LOAD_MS[request.language],
    ),
  }
  active = run
  worker.onmessage = (event) => {
    if (active !== run) return
    const message = parseExecutionEvent(event.data)
    // The worker is ours, but it hosts untrusted code: validate everything.
    if (!message || message.runId !== run.runId) return end(run.runId, 'runFailed', 'infrastructure')
    if (message.kind === 'runStage') {
      // Python and Java can't stop a case themselves: at the suite limit, the case still running times out and the worker goes.
      if ((run.language === 'python' || run.language === 'java') && message.stage === 'testing' && !run.testing && !run.seen.size) {
        run.testing = true
        clearTimeout(run.watchdog)
        run.watchdog = window.setTimeout(() => {
          const next = request.cases.find(c => !run.seen.has(c.caseId))
          if (active !== run || !next) return
          send({ kind: 'caseResult', protocolVersion: PROTOCOL_VERSION, runId: run.runId,
            caseId: next.caseId, outcome: 'timeout', stdout: '', durationMs: request.limits.executionMs })
          if (run.worker === python) python = null
          else if (run.worker === java) java = null
          end(run.runId, 'runComplete')
        }, request.limits.executionMs)
      }
      if ((run.language === 'csharp' || run.language === 'python' || run.language === 'java') && !run.seen.size) send(message)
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
