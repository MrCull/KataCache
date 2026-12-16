/// <reference lib="webworker" />
/**
 * C# execution worker: loads .NET (WebAssembly) and Roslyn once, then for each
 * run compiles the harness and learner code into a fresh in-memory assembly and
 * runs each case. The frame keeps it warm between runs that end normally, and
 * terminates it on Stop, a timeout or a failure, which is the only way to stop
 * a .NET call that never returns.
 */
import { EXEC_LIMITS, PROTOCOL_VERSION, type CaseResultMessage, type ExecuteRequest, type RunEndMessage, type RunStageMessage } from '@practice/contracts'

declare const self: DedicatedWorkerGlobalScope

type Exports = {
  CSharpRunner: {
    AddReference(image: Uint8Array): void
    Compile(harness: string, learner: string, lineOffset: number): string
    RunCase(argsJson: string): string
  }
}

const base = new URL('/dotnet/', self.location.origin)

let runtime: Exports | null = null
let hasEfCore = false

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

self.onmessage = async (event: MessageEvent<ExecuteRequest>) => {
  // The frame validated this request before handing it over.
  const request = event.data
  const post = (m: CaseResultMessage | RunStageMessage | RunEndMessage) => self.postMessage(m)
  const fail = () => post({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
  const start = performance.now()
  const log = (what: string) => console.info(`[cs-worker] ${what} at ${Math.round(performance.now() - start)} ms`)
  const stage = (stage: RunStageMessage['stage']) => {
    log(stage)
    post({ kind: 'runStage', protocolVersion: PROTOCOL_VERSION, runId: request.runId, stage })
  }
  log(runtime ? 'reusing the loaded .NET' : 'loading .NET and references')
  let exports: Exports
  try {
    // Only one run at a time per worker. Overlap independent downloads, then
    // register the base libraries before EF. The frame drops a failed worker.
    const needsEf = request.csharp!.efCore && !hasEfCore
    if (!runtime) stage('runtime')
    else if (needsEf) stage('ef-core')
    const [loaded, libraries, efLibraries] = await Promise.all([
      runtime ?? loadRuntime().then((loaded) => {
        stage('references')
        return loaded
      }),
      runtime ? [] : references('refs.json'),
      needsEf ? references('efcore.json') : [],
    ])
    runtime = loaded
    exports = loaded
    for (const image of libraries) exports.CSharpRunner.AddReference(image)
    if (needsEf) {
      if (libraries.length) stage('ef-core')
      for (const image of efLibraries) exports.CSharpRunner.AddReference(image)
      hasEfCore = true
    }
  } catch (e) {
    console.info(`[cs-worker] load failed: ${String(e)}`)
    return fail()
  }
  stage('compiling')

  let compiled: { ok: boolean; diagnostics: { line: number; column: number; message: string; inLearner: boolean }[] }
  try {
    compiled = JSON.parse(exports.CSharpRunner.Compile(request.csharp!.harness, request.source, request.csharp!.lineOffset))
  } catch (e) {
    console.info(`[cs-worker] compiler failed: ${String(e)}`)
    return fail()
  }
  if (!compiled.ok) {
    // Errors in the generated harness are ours, not the learner's.
    if (compiled.diagnostics.some((d) => !d.inLearner)) return fail()
    post({
      kind: 'compileFailed',
      protocolVersion: PROTOCOL_VERSION,
      runId: request.runId,
      diagnostics: compiled.diagnostics.map(({ line, column, message }) => ({ line, column, message: message.slice(0, 2000) })),
    })
    return
  }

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
