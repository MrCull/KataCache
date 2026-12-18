import {
  PROTOCOL_VERSION,
  originMatches,
  parseExecuteOrCancel,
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
  watchdog: number
}
let active: ActiveRun | null = null

/**
 * Loading .NET + Roslyn, or Pyodide, takes seconds, so those workers stay warm between
 * runs that end normally. Each C# run compiles into a fresh assembly and each Python case
 * runs in fresh globals, so learner state starts clean. Stop, a timeout or any failure
 * terminates the worker; so does reaching MAX_WARM_RUNS, because .NET never unloads an
 * assembly, and a learner's Python can leave changes to shared modules behind.
 */
const MAX_WARM_RUNS = 25
type WarmLanguage = 'csharp' | 'python'
const warm: Partial<Record<WarmLanguage, { worker: Worker; runs: number }>> = {}
const isWarm = (language: ExecuteRequest['language']): language is WarmLanguage => language === 'csharp' || language === 'python'

function release(run: ActiveRun, normal: boolean) {
  const kept = isWarm(run.language) ? warm[run.language] : undefined
  if (kept?.worker === run.worker) {
    if (normal && kept.runs < MAX_WARM_RUNS) {
      run.worker.onmessage = null
      run.worker.onerror = null
      return
    }
    delete warm[run.language as WarmLanguage]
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

/** C# and Python compile errors end the run without executing anything. */
function endWithDiagnostics(message: Extract<RunEndMessage, { kind: 'compileFailed' }>) {
  if (!active || active.runId !== message.runId) return
  clearTimeout(active.watchdog)
  release(active, true)
  active = null
  send(message)
}

/** C# and Python need a cold runtime load (up to 30 s in the brief) on top of the suite limit. */
const COLD_LOAD_MS = { javascript: 0, csharp: 30_000, sql: 0, python: 30_000 } as const

/** Vite bundles a worker only from a literal `new Worker(new URL(...))`, so each is spelled out. */
function newWorker(language: ExecuteRequest['language']): Worker {
  switch (language) {
    case 'csharp':
      return new Worker(new URL('./cs-worker.ts', import.meta.url), { type: 'module', name: 'cs-execution' })
    case 'python':
      return new Worker(new URL('./py-worker.ts', import.meta.url), { type: 'module', name: 'py-execution' })
    case 'sql':
      return new Worker(new URL('./sql-worker.ts', import.meta.url), { type: 'module', name: 'sql-execution' })
    case 'javascript':
      return new Worker(new URL('./js-worker.ts', import.meta.url), { type: 'module', name: 'js-execution' })
  }
}

function workerFor(language: ExecuteRequest['language']): Worker {
  if (!isWarm(language)) return newWorker(language)
  const kept = (warm[language] ??= { worker: newWorker(language), runs: 0 })
  kept.runs++
  return kept.worker
}

function startRun(request: ExecuteRequest) {
  const worker = workerFor(request.language)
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
      if (isWarm(run.language) && !run.seen.size) send(message)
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
