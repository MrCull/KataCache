/// <reference lib="webworker" />
import { EXEC_LIMITS, PROTOCOL_VERSION, type ExecuteRequest, type WarmRequest } from '@practice/contracts'
import harness from './harness.py?raw'

declare const self: DedicatedWorkerGlobalScope

async function boot() {
  const indexURL = new URL('/assets/python-0.29.3/', self.location.href).href
  const { loadPyodide }: typeof import('pyodide') = await import(/* @vite-ignore */ indexURL + 'pyodide.js')
  const runtime = await loadPyodide({ indexURL })
  runtime.runPython(harness)
  return runtime
}

let ready: ReturnType<typeof boot> | undefined
let booted = false
const start = () => (ready ??= boot().then((runtime) => {
  booted = true
  return runtime
}))

self.onmessage = async ({ data }: MessageEvent<ExecuteRequest | WarmRequest>) => {
  if (data.kind === 'warm') {
    // A failed load leaves the worker unusable: saying anything while idle makes the frame drop it.
    start().catch(() => self.postMessage({ kind: 'warmFailed' }))
    return
  }
  const { runId, entry, codecs, classEntry, limits } = data
  const post = (message: object) => self.postMessage({ protocolVersion: PROTOCOL_VERSION, runId, ...message })
  try {
    if (!booted) post({ kind: 'runStage', stage: 'python' })
    const runtime = await start()
    runtime.globals.set('source_text', data.source)
    const syntax = runtime.runPython('prepare(source_text)')
    if (syntax) return post({ kind: 'compileFailed', diagnostics: [JSON.parse(syntax)] })
    post({ kind: 'runStage', stage: 'testing' })
    for (const { caseId, args } of data.cases) {
      const start = performance.now()
      runtime.globals.set('payload', JSON.stringify({ entry, codecs, classEntry, args, limit: limits.outputBytes }))
      const report = JSON.parse(runtime.runPython('run_case(payload)'))
      const base = { kind: 'caseResult', caseId, durationMs: Math.round(performance.now() - start) }
      if (report.outcome === 'returned' && new TextEncoder().encode(JSON.stringify(report.value)).length > EXEC_LIMITS.maxValueBytes)
        post({ ...base, outcome: 'threw', error: 'The result is larger than 1 MiB.', stdout: '' })
      else post({ ...report, ...base })
    }
    post({ kind: 'runComplete' })
  } catch {
    post({ kind: 'runFailed', reason: 'infrastructure' })
  }
}
