/// <reference lib="webworker" />
/**
 * Python execution worker: loads Pyodide (CPython compiled to WebAssembly) once,
 * then for each run compiles the learner's solution.py and runs each case in
 * fresh globals (see @practice/py-exec). The frame keeps it warm between runs
 * that end normally, and terminates it on Stop, a timeout or a failure. A trace
 * function stops slow Python code at the deadline; a single long call into C
 * (such as `sum(range(10**12))`) is stopped by the frame's watchdog instead.
 */
import { loadPyodide } from 'pyodide'
import { PythonRunner } from '@practice/py-exec'
import { EXEC_LIMITS, PROTOCOL_VERSION, type CaseResultMessage, type ExecuteRequest, type RunEndMessage, type RunStageMessage } from '@practice/contracts'

declare const self: DedicatedWorkerGlobalScope

/** Served by the runner build from node_modules/pyodide (see vite.config.ts). */
const indexURL = new URL(`/pyodide/${__PYODIDE_VERSION__}/`, self.location.origin).href

let runner: PythonRunner | null = null

self.onmessage = async (event: MessageEvent<ExecuteRequest>) => {
  // The frame validated this request before handing it over.
  const request = event.data
  const post = (m: CaseResultMessage | RunStageMessage | RunEndMessage) => self.postMessage(m)
  const fail = () => post({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
  const stage = (stage: RunStageMessage['stage']) => post({ kind: 'runStage', protocolVersion: PROTOCOL_VERSION, runId: request.runId, stage })
  try {
    if (!runner) {
      stage('runtime')
      runner = PythonRunner.create(await loadPyodide({ indexURL, stdout: () => {}, stderr: () => {} }))
    }
  } catch (e) {
    console.info(`[py-worker] load failed: ${String(e)}`)
    return fail()
  }
  stage('compiling')
  let diagnostic
  try {
    diagnostic = runner.compile(request.source)
  } catch (e) {
    console.info(`[py-worker] compile failed: ${String(e)}`)
    return fail()
  }
  if (diagnostic) {
    post({ kind: 'compileFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, diagnostics: [{ ...diagnostic, message: diagnostic.message.slice(0, 2000) }] })
    return
  }

  stage('testing')
  // The suite deadline starts after loading and compiling: downloads don't count.
  const deadline = Date.now() + request.limits.executionMs
  for (const testCase of request.cases) {
    const base = { kind: 'caseResult', protocolVersion: PROTOCOL_VERSION, runId: request.runId, caseId: testCase.caseId } as const
    const left = deadline - Date.now()
    if (left <= 0) {
      post({ ...base, outcome: 'not-run', stdout: '', durationMs: 0 })
      continue
    }
    const started = performance.now()
    let out
    try {
      out = runner.run({ entry: request.entry, codecs: request.codecs, ...(request.classEntry ? { classEntry: request.classEntry } : {}), args: testCase.args }, left / 1000, request.limits.outputBytes)
    } catch (e) {
      // A fault in the interpreter itself, not a learner exception (which the prelude reports).
      console.info(`[py-worker] runtime failed: ${String(e)}`)
      return fail()
    }
    const durationMs = Math.round((performance.now() - started) * 100) / 100
    const stdout = out.stdout.slice(0, EXEC_LIMITS.maxStdoutBytes)
    if (out.outcome === 'threw') post({ ...base, outcome: 'threw', error: out.error.slice(0, EXEC_LIMITS.maxErrorChars), stdout, durationMs })
    else if (out.outcome !== 'returned') post({ ...base, outcome: out.outcome, stdout, durationMs })
    else if (new TextEncoder().encode(JSON.stringify(out.value)).length > EXEC_LIMITS.maxValueBytes)
      post({ ...base, outcome: 'threw', error: 'The return value is larger than 1 MiB.', stdout, durationMs })
    else post({ ...base, outcome: 'returned', value: out.value, stdout, durationMs })
  }
  post({ kind: 'runComplete', protocolVersion: PROTOCOL_VERSION, runId: request.runId })
}
