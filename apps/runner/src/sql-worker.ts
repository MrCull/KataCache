/// <reference lib="webworker" />
/**
 * SQL execution worker: one per run, terminated by the frame on Stop or a
 * timeout, which is the only way to stop a query that never finishes. sql.js
 * starts in tens of milliseconds, so there is nothing to keep warm. Each case
 * runs against a fresh, seeded, read-only database (see @practice/sql-exec).
 */
import initSqlJs from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url'
import { runSqlCase } from '@practice/sql-exec'
import { EXEC_LIMITS, PROTOCOL_VERSION, type CaseResultMessage, type ExecuteRequest, type RunEndMessage } from '@practice/contracts'

declare const self: DedicatedWorkerGlobalScope

self.onmessage = async (event: MessageEvent<ExecuteRequest>) => {
  // The frame validated this request before handing it over.
  const request = event.data
  const post = (m: CaseResultMessage | RunEndMessage) => self.postMessage(m)
  const fail = () => post({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
  let SQL
  try {
    SQL = await initSqlJs({ locateFile: () => wasmUrl })
  } catch {
    return fail()
  }
  // The suite deadline starts after the engine has loaded: downloads don't count.
  const deadline = Date.now() + request.limits.executionMs
  for (const testCase of request.cases) {
    const base = { kind: 'caseResult', protocolVersion: PROTOCOL_VERSION, runId: request.runId, caseId: testCase.caseId } as const
    if (Date.now() > deadline) {
      post({ ...base, outcome: 'not-run', stdout: '', durationMs: 0 })
      continue
    }
    const started = performance.now()
    let out
    try {
      out = runSqlCase(SQL, request.sql!, testCase.args[0], request.source)
    } catch {
      // Seeding failed: the dataset or model is ours, not the learner's.
      return fail()
    }
    const durationMs = Math.round((performance.now() - started) * 100) / 100
    if (out.outcome === 'threw') post({ ...base, outcome: 'threw', error: out.error.slice(0, EXEC_LIMITS.maxErrorChars), stdout: '', durationMs })
    else if (new TextEncoder().encode(JSON.stringify(out.value)).length > EXEC_LIMITS.maxValueBytes)
      post({ ...base, outcome: 'threw', error: 'The result is larger than 1 MiB.', stdout: '', durationMs })
    else post({ ...base, outcome: 'returned', value: out.value, stdout: '', durationMs })
  }
  post({ kind: 'runComplete', protocolVersion: PROTOCOL_VERSION, runId: request.runId })
}
