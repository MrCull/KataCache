/// <reference lib="webworker" />
/**
 * C# execution worker: loads .NET (WebAssembly) and Roslyn once, then for each
 * run compiles the harness and learner code into a fresh in-memory assembly and
 * runs each case. The frame keeps it warm between runs that end normally, and
 * terminates it on Stop, a timeout or a failure, which is the only way to stop
 * a .NET call that never returns.
 */
import { EXEC_LIMITS, PROTOCOL_VERSION, type CaseResultMessage, type ExecuteRequest, type RunEndMessage } from '@practice/contracts'

declare const self: DedicatedWorkerGlobalScope

type Exports = {
  CSharpRunner: {
    AddReference(image: Uint8Array): void
    Compile(harness: string, learner: string, lineOffset: number): string
    RunCase(argsJson: string): string
  }
}

const base = new URL('/dotnet/', self.location.origin)

let runtime: Promise<Exports> | null = null
let efCore: Promise<void> | null = null

async function addReferences(exports: Exports, list: string) {
  const names = (await (await fetch(new URL(`refs/${list}`, base))).json()) as string[]
  const images = await Promise.all(names.map(async (n) => new Uint8Array(await (await fetch(new URL(`refs/${n}`, base))).arrayBuffer())))
  for (const image of images) exports.CSharpRunner.AddReference(image)
}

async function loadRuntime(): Promise<Exports> {
  const { dotnet } = (await import(/* @vite-ignore */ new URL('_framework/dotnet.js', base).href)) as {
    dotnet: { create(): Promise<{ getAssemblyExports(name: string): Promise<Exports> }> }
  }
  const runtime = await dotnet.create()
  const exports = await runtime.getAssemblyExports('CSharpRunner.dll')
  await addReferences(exports, 'refs.json')
  return exports
}

self.onmessage = async (event: MessageEvent<ExecuteRequest>) => {
  // The frame validated this request before handing it over.
  const request = event.data
  const post = (m: CaseResultMessage | RunEndMessage) => self.postMessage(m)
  const fail = () => post({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
  let exports: Exports
  const t0 = performance.now()
  const stage = (what: string) => console.info(`[cs-worker] ${what} at ${Math.round(performance.now() - t0)} ms`)
  stage(runtime ? 'reusing the loaded .NET' : 'loading .NET and references')
  try {
    exports = await (runtime ??= loadRuntime())
    // EF Core's assemblies are in the runtime already; only query labs need their references to compile against.
    if (request.csharp!.efCore) await (efCore ??= addReferences(exports, 'efcore.json'))
  } catch (e) {
    console.info(`[cs-worker] load failed: ${String(e)}`)
    return fail()
  }
  stage('loaded; compiling')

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

  stage('compiled; running cases')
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
