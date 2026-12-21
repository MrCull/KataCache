import {
  PROTOCOL_VERSION,
  parseExecutionEvent,
  parseRunnerToApp,
  type CaseResultMessage,
  type CompileDiagnostic,
  type ExecuteRequest,
  type Pong,
  type RunEndMessage,
  type RunStageMessage,
  type RunnerToApp,
  type WarmRequest,
} from '@practice/contracts'

type RunListener = {
  onCase: (m: CaseResultMessage) => void
  onStage: ((stage: RunStageMessage['stage']) => void) | undefined
  onWarnings: ((warnings: CompileDiagnostic[]) => void) | undefined
  resolve: (end: RunEndMessage) => void
}

export type RunnerStatus =
  | { state: 'connecting' }
  | { state: 'ready'; runnerBuild: string }
  | { state: 'rejected'; supportedVersions: number[] }
  | { state: 'failed'; reason: 'timeout' | 'load-error' }

export type ConnectOptions = {
  origin: string
  /** Where to attach the hidden iframe. */
  host: HTMLElement
  timeoutMs?: number
  /** Override only for tests of the rejection path. */
  protocolVersion?: number
}

function newSessionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * One isolated runner frame plus its dedicated MessageChannel.
 * The frame is cross-site, sandboxed and granted no permissions.
 */
export class RunnerConnection {
  readonly frame: HTMLIFrameElement
  private port: MessagePort | null = null
  private seq = 0
  private pendingPings = new Map<number, (pong: Pong) => void>()
  private runs = new Map<string, RunListener>()
  /** Called once if the port closes or the frame is disposed mid-run. */
  disposed = false

  private constructor(frame: HTMLIFrameElement) {
    this.frame = frame
  }

  static async connect(opts: ConnectOptions): Promise<{ connection: RunnerConnection; status: RunnerStatus }> {
    const frame = document.createElement('iframe')
    frame.title = 'Code runner'
    frame.hidden = true
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin')
    frame.setAttribute('allow', '')
    frame.referrerPolicy = 'no-referrer'
    frame.src = new URL('/', opts.origin).href
    const connection = new RunnerConnection(frame)

    const loaded = new Promise<boolean>((resolve) => {
      frame.addEventListener('load', () => resolve(true), { once: true })
      frame.addEventListener('error', () => resolve(false), { once: true })
    })
    opts.host.appendChild(frame)

    const timeoutMs = opts.timeoutMs ?? 10_000
    const status: RunnerStatus = await withTimeout<RunnerStatus, RunnerStatus>(
      (async (): Promise<RunnerStatus> => {
        if (!(await loaded)) return { state: 'failed', reason: 'load-error' }
        return connection.handshake(opts.origin, opts.protocolVersion ?? PROTOCOL_VERSION)
      })(),
      timeoutMs,
      { state: 'failed', reason: 'timeout' },
    )
    if (status.state !== 'ready') connection.dispose()
    return { connection, status }
  }

  private handshake(origin: string, protocolVersion: number): Promise<RunnerStatus> {
    const target = this.frame.contentWindow
    if (!target) return Promise.resolve({ state: 'failed', reason: 'load-error' })
    const sessionId = newSessionId()
    const channel = new MessageChannel()
    return new Promise((resolve) => {
      channel.port1.onmessage = (event) => {
        const message = parseRunnerToApp(event.data)
        if (!message || !('sessionId' in message) || message.sessionId !== sessionId) return
        if (message.kind === 'ready') {
          this.port = channel.port1
          this.port.onmessage = (e) => this.onMessage(e)
          resolve({ state: 'ready', runnerBuild: message.runnerBuild })
        } else if (message.kind === 'reject') {
          channel.port1.close()
          resolve({ state: 'rejected', supportedVersions: message.supportedVersions })
        }
      }
      // Exact target origin: if the frame navigated elsewhere, the browser drops this.
      target.postMessage({ kind: 'hello', protocolVersion, sessionId }, origin, [channel.port2])
    })
  }

  private onMessage(event: MessageEvent) {
    const message: RunnerToApp | null = parseRunnerToApp(event.data)
    if (message?.kind === 'pong') {
      this.pendingPings.get(message.seq)?.(message)
      this.pendingPings.delete(message.seq)
      return
    }
    // Everything else is execution traffic. Untrusted: validate, and drop
    // anything for a run we are not waiting on (late replies after Stop).
    const exec = parseExecutionEvent(event.data)
    if (!exec) return
    const listener = this.runs.get(exec.runId)
    if (!listener) return
    if (exec.kind === 'runStage') listener.onStage?.(exec.stage)
    else if (exec.kind === 'compileWarnings') listener.onWarnings?.(exec.diagnostics)
    else if (exec.kind === 'caseResult') listener.onCase(exec)
    else {
      this.runs.delete(exec.runId)
      listener.resolve(exec)
    }
  }

  get ready(): boolean {
    return this.port !== null && !this.disposed
  }

  /** Starts a run. Resolves with the run's terminal message. */
  execute(request: Omit<ExecuteRequest, 'kind' | 'protocolVersion'>, onCase: (m: CaseResultMessage) => void, onStage?: RunListener['onStage'], onWarnings?: RunListener['onWarnings']) {
    return new Promise<RunEndMessage>((resolve) => {
      if (!this.port) {
        resolve({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
        return
      }
      this.runs.set(request.runId, { onCase, onStage, onWarnings, resolve })
      this.port.postMessage({ kind: 'execute', protocolVersion: PROTOCOL_VERSION, ...request } satisfies ExecuteRequest)
    })
  }

  /** Asks the runner to load a language's engine ahead of the first run. Fire and forget. */
  warm(request: Omit<WarmRequest, 'kind' | 'protocolVersion'>) {
    this.port?.postMessage({ kind: 'warm', protocolVersion: PROTOCOL_VERSION, ...request } satisfies WarmRequest)
  }

  cancel(runId: string) {
    this.port?.postMessage({ kind: 'cancel', protocolVersion: PROTOCOL_VERSION, runId })
  }

  /** Forget a run without waiting for the runner (used when the frame is unresponsive). */
  abandon(runId: string) {
    const listener = this.runs.get(runId)
    this.runs.delete(runId)
    listener?.resolve({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId, reason: 'watchdog' })
  }

  /** Round-trip latency in milliseconds, or null on timeout. */
  async ping(timeoutMs = 2_000): Promise<number | null> {
    if (!this.port) return null
    const seq = this.seq++
    const started = performance.now()
    const pong = new Promise<number>((resolve) => {
      this.pendingPings.set(seq, () => resolve(performance.now() - started))
    })
    this.port.postMessage({ kind: 'ping', protocolVersion: PROTOCOL_VERSION, seq })
    const result = await withTimeout(pong, timeoutMs, null)
    this.pendingPings.delete(seq)
    return result
  }

  dispose() {
    this.disposed = true
    for (const runId of [...this.runs.keys()]) this.abandon(runId)
    this.port?.close()
    this.port = null
    this.pendingPings.clear()
    this.frame.remove()
  }
}

function withTimeout<T, F>(promise: Promise<T>, ms: number, fallback: F): Promise<T | F> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      () => {
        clearTimeout(timer)
        resolve(fallback)
      },
    )
  })
}
