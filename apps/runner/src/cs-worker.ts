/// <reference lib="webworker" />
/**
 * C# execution worker: loads .NET (WebAssembly) and Roslyn once, then for each
 * run compiles the harness and learner code into a fresh in-memory assembly and
 * runs each case. The frame keeps it warm between runs that end normally, and
 * terminates it on Stop, a timeout or a failure, which is the only way to stop
 * a .NET call that never returns.
 */
import { EXEC_LIMITS, PROTOCOL_VERSION, type CaseResultMessage, type CompileWarningsMessage, type ExecuteRequest, type RunEndMessage, type RunStageMessage, type WarmRequest } from '@practice/contracts'

declare const self: DedicatedWorkerGlobalScope

type Exports = {
  CSharpRunner: {
    AddReference(image: Uint8Array): void
    Compile(harness: string, learner: string, lineOffset: number): string
    RunCase(argsJson: string): string
  }
}

const base = new URL('/dotnet/', self.location.origin)

async function references(list: string) {
  const names = (await (await fetch(new URL(`refs/${list}`, base))).json()) as string[]
  return Promise.all(names.map(async (name) => {
    const response = await fetch(new URL(`refs/${name}`, base))
    if (!response.ok) throw new Error(`Failed to load ${name}`)
    return new Uint8Array(await response.arrayBuffer())
  }))
}

async function loadRuntime(): Promise<Exports> {
  const { dotnet } = (await import(/* @vite-ignore */ new URL('_framework/dotnet.js', base).href)) as {
    dotnet: { create(): Promise<{ getAssemblyExports(name: string): Promise<Exports> }> }
  }
  const runtime = await dotnet.create()
  return runtime.getAssemblyExports('CSharpRunner.dll')
}

/**
 * Loading is shared between a warm request (sent as the challenge opens) and the
 * first run, so a run that arrives mid-load waits for the same download. Stages
 * reach the app only while a run is listening; the latest one is replayed to a
 * run that joins late.
 */
let baseLoad: Promise<Exports> | null = null
let efCore: Promise<void> | null = null
let loaded = false
let efLoaded = false
let current: LoadStage | null = null
let listener: ((stage: LoadStage) => void) | null = null

type LoadStage = 'runtime' | 'references' | 'ef-core'

function report(stage: LoadStage) {
  current = stage
  listener?.(stage)
}

function loadBase(): Promise<Exports> {
  baseLoad ??= (async () => {
    report('runtime')
    const [exports, libraries] = await Promise.all([
      loadRuntime().then((loaded) => {
        report('references')
        return loaded
      }),
      references('refs.json'),
    ])
    for (const image of libraries) exports.CSharpRunner.AddReference(image)
    loaded = true
    return exports
  })()
  return baseLoad
}

/** EF Core's references register after the base libraries; their download overlaps. */
function loadEfCore(): Promise<void> {
  efCore ??= (async () => {
    const [exports, libraries] = await Promise.all([
      loadBase().then((loaded) => {
        report('ef-core')
        return loaded
      }),
      references('efcore.json'),
    ])
    for (const image of libraries) exports.CSharpRunner.AddReference(image)
    efLoaded = true
  })()
  return efCore
}

/**
 * Roslyn's first compile takes over a second longer than the next ones (its code is
 * still being JIT-compiled), so a warm-up compiles what the first run will: the
 * challenge's harness and the learner's code as it stood. That adds one assembly to
 * the worker, which never runs it.
 */
let primed = false

function primeCompiler(exports: Exports, code: NonNullable<WarmRequest['csharp']>) {
  if (primed) return
  primed = true
  exports.CSharpRunner.Compile(code.harness, code.source, code.lineOffset)
}

type Message = ExecuteRequest | WarmRequest

self.onmessage = async (event: MessageEvent<Message>) => {
  // The frame validated this request before handing it over.
  if (event.data.kind === 'warm') {
    console.info('[cs-worker] warming .NET')
    // A failed load leaves the worker unusable: saying anything while idle makes the frame drop it.
    const code = event.data.csharp
    // A query lab's harness compiles only once EF Core's references are in.
    const loading = (code?.efCore ? loadEfCore().then(loadBase) : loadBase()).then((exports) => code && primeCompiler(exports, code))
    loading.then(() => console.info('[cs-worker] .NET is warm'), (e: unknown) => {
      console.info(`[cs-worker] warm-up failed: ${String(e)}`)
      self.postMessage({ kind: 'warmFailed' })
    })
    return
  }
  const request = event.data
  const post = (m: CaseResultMessage | RunStageMessage | CompileWarningsMessage | RunEndMessage) => self.postMessage(m)
  const fail = () => post({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
  const start = performance.now()
  const log = (what: string) => console.info(`[cs-worker] ${what} at ${Math.round(performance.now() - start)} ms`)
  const stage = (stage: RunStageMessage['stage']) => {
    log(stage)
    post({ kind: 'runStage', protocolVersion: PROTOCOL_VERSION, runId: request.runId, stage })
  }
  const needsEf = request.csharp!.efCore === true
  log(loaded ? 'reusing the loaded .NET' : baseLoad ? 'joining the .NET load' : 'loading .NET and references')
  let exports: Exports
  try {
    // Only one run at a time per worker. The frame drops a failed worker.
    listener = stage
    // Joining a warm-up that's still loading: show where it has got to.
    if (current && ((baseLoad && !loaded) || (needsEf && efCore && !efLoaded))) stage(current)
    if (needsEf) await loadEfCore()
    exports = await loadBase()
  } catch (e) {
    console.info(`[cs-worker] load failed: ${String(e)}`)
    return fail()
  } finally {
    listener = null
  }
  stage('compiling')
  primed = true

  let compiled: { ok: boolean; diagnostics: { line: number; column: number; message: string; inLearner: boolean }[] }
  try {
    compiled = JSON.parse(exports.CSharpRunner.Compile(request.csharp!.harness, request.source, request.csharp!.lineOffset))
  } catch (e) {
    console.info(`[cs-worker] compiler failed: ${String(e)}`)
    return fail()
  }
  const diagnostics = compiled.diagnostics.map(({ line, column, message }) => ({ line, column, message: message.slice(0, 2000) }))
  if (!compiled.ok) {
    // Errors in the generated harness are ours, not the learner's.
    if (compiled.diagnostics.some((d) => !d.inLearner)) return fail()
    post({ kind: 'compileFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, diagnostics })
    return
  }
  if (diagnostics.length) post({ kind: 'compileWarnings', protocolVersion: PROTOCOL_VERSION, runId: request.runId, diagnostics })

  stage('testing')
  // The suite deadline starts after loading and compiling: downloads don't count.
  const deadline = Date.now() + request.limits.executionMs
  for (const testCase of request.cases) {
    const base = { kind: 'caseResult', protocolVersion: PROTOCOL_VERSION, runId: request.runId, caseId: testCase.caseId } as const
    if (Date.now() > deadline) {
      post({ ...base, outcome: 'not-run', stdout: '', durationMs: 0 })
      continue
    }
    const started = performance.now()
    let out: { outcome: 'returned'; value: string; stdout: string } | { outcome: 'threw'; error: string; stdout: string }
    try {
      out = JSON.parse(exports.CSharpRunner.RunCase(JSON.stringify(testCase.args)))
    } catch (e) {
      // A fault in the runtime itself (not a learner exception, which RunCase reports).
      console.info(`[cs-worker] runtime failed: ${String(e)}`)
      return fail()
    }
    const durationMs = Math.round((performance.now() - started) * 100) / 100
    const stdout = out.stdout.slice(0, EXEC_LIMITS.maxStdoutBytes)
    if (out.outcome === 'threw') {
      post({ ...base, outcome: 'threw', error: out.error.slice(0, EXEC_LIMITS.maxErrorChars), stdout, durationMs })
    } else if (new TextEncoder().encode(out.value).length > EXEC_LIMITS.maxValueBytes) {
      post({ ...base, outcome: 'threw', error: 'The return value is larger than 1 MiB.', stdout, durationMs })
    } else {
      post({ ...base, outcome: 'returned', value: JSON.parse(out.value), stdout, durationMs })
    }
  }
  post({ kind: 'runComplete', protocolVersion: PROTOCOL_VERSION, runId: request.runId })
}
