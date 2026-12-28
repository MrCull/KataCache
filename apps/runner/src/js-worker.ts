/// <reference lib="webworker" />
/**
 * Disposable execution worker: one per run, terminated by the frame on Stop.
 * Runs each case in a fresh QuickJS runtime with a shared suite deadline.
 */
import baseVariant from '@jitl/quickjs-wasmfile-release-sync'
import wasmUrl from '@jitl/quickjs-wasmfile-release-sync/wasm?url'
import { newVariant } from 'quickjs-emscripten-core'
import { DEFAULT_LIMITS, loadQuickJS, runCase } from '@practice/js-exec'
import { PROTOCOL_VERSION, exceedsValueLimit, type CaseResultMessage, type ExecuteRequest, type RunEndMessage, type WarmRequest } from '@practice/contracts'

declare const self: DedicatedWorkerGlobalScope

const variant = newVariant(baseVariant, { wasmLocation: wasmUrl })

/** Loaded early when the frame warms this worker for the next run. */
let engine: ReturnType<typeof load> | undefined
const load = () => loadQuickJS(variant)

self.onmessage = async (event: MessageEvent<ExecuteRequest | WarmRequest>) => {
  // The frame validated this request before handing it over.
  if (event.data.kind === 'warm') {
    // A failed load leaves the worker unusable: saying anything while idle makes the frame drop it.
    void (engine ??= load()).catch(() => self.postMessage({ kind: 'warmFailed' }))
    return
  }
  const request = event.data
  const post = (m: CaseResultMessage | RunEndMessage) => self.postMessage(m)
  let quickjs
  try {
    quickjs = await (engine ?? load())
  } catch {
    post({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
    return
  }
  // The suite deadline starts after the engine has loaded: downloads don't count.
  const deadline = Date.now() + request.limits.executionMs
  for (const testCase of request.cases) {
    const base = { kind: 'caseResult', protocolVersion: PROTOCOL_VERSION, runId: request.runId, caseId: testCase.caseId } as const
    if (Date.now() > deadline) {
      post({ ...base, outcome: 'not-run', stdout: '', durationMs: 0 })
      continue
    }
    const out = runCase(quickjs, {
      source: request.source,
      entry: request.entry,
      args: testCase.args,
      codecs: request.codecs,
      ...(request.classEntry ? { classEntry: request.classEntry } : {}),
      ...(request.script ? { script: request.script } : {}),
      limits: {
        ...DEFAULT_LIMITS,
        deadline,
        memoryBytes: request.limits.memoryBytes,
        outputBytes: request.limits.outputBytes,
      },
    })
    // An abnormal ending may leave an engine instance we can't free: start the
    // next case on a fresh one so abandoned memory can be garbage-collected.
    if (out.outcome !== 'returned') {
      try {
        quickjs = await load()
      } catch {
        post({ kind: 'runFailed', protocolVersion: PROTOCOL_VERSION, runId: request.runId, reason: 'infrastructure' })
        return
      }
    }
    if (out.outcome === 'returned' && exceedsValueLimit(out.value)) {
      post({ ...base, outcome: 'threw', error: 'The return value is larger than 1 MiB.', stdout: out.stdout, durationMs: out.durationMs })
    } else post({ ...base, ...out })
  }
  post({ kind: 'runComplete', protocolVersion: PROTOCOL_VERSION, runId: request.runId })
}
