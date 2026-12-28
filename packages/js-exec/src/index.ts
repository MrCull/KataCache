/**
 * Runs one JavaScript test case inside a fresh QuickJS runtime.
 *
 * The same code runs in the browser runner's worker and in the Node content
 * checker, so reference solutions are verified on the engine learners use.
 *
 * Isolation: QuickJS has no host APIs unless we add them. We add only a
 * bounded `console` and, for script cases, timers on a pretend clock
 * (script.ts). There is no fetch, DOM, filesystem or module loader (imports fail). A fresh runtime per case means no state leaks
 * between cases.
 */
import {
  newQuickJSWASMModuleFromVariant,
  type QuickJSContext,
  type QuickJSHandle,
  type QuickJSSyncVariant,
  type QuickJSWASMModule,
} from 'quickjs-emscripten-core'
import { codecPrelude, type Codecs } from './codecs.ts'
import { SCRIPT_PRELUDE } from './script.ts'

export { MAX_NODES, codecPrelude, type Codec, type Codecs } from './codecs.ts'

export type { QuickJSWASMModule }

export function loadQuickJS(variant: QuickJSSyncVariant): Promise<QuickJSWASMModule> {
  return newQuickJSWASMModuleFromVariant(variant)
}

export type CaseLimits = {
  /** Absolute deadline, in `Date.now()` milliseconds. */
  deadline: number
  memoryBytes: number
  outputBytes: number
  stackBytes: number
}

export const DEFAULT_LIMITS = {
  memoryBytes: 64 * 1024 * 1024,
  outputBytes: 64 * 1024,
  stackBytes: 512 * 1024,
} as const

export type CaseRun = {
  source: string
  /** Name of the exported function to call. */
  entry: string
  args: unknown[]
  limits: CaseLimits
  /** How each argument and the result cross the boundary. Defaults to plain JSON. */
  codecs?: Codecs
  /**
   * Set when `entry` names a class (a design exercise): args are
   * `[constructorArgs, calls]`, and the case returns `{ results, error? }`
   * (see classes.ts in @practice/judge). Results of void methods are null.
   */
  classEntry?: { voidMethods: string[] }
  /** Set when the case's one argument is test code that uses `entry` (script.ts). `disabled` built-ins throw when called. */
  script?: { disabled: string[] }
}

export type CaseOutcome =
  /** `steps`: see STEP_SIZE. Counts only the call to the learner's code, not loading it or moving values across. */
  | { outcome: 'returned'; value: unknown; stdout: string; durationMs: number; steps: number }
  | { outcome: 'threw'; error: string; stdout: string; durationMs: number }
  | { outcome: 'timeout' | 'memory'; stdout: string; durationMs: number }

const MAX_ERROR_CHARS = 4000

/**
 * One step is one call of the engine's interrupt handler. QuickJS calls it
 * about every 10,000 loop iterations and function calls, so a step count is
 * the same on every device and every run (docs/decisions/2026-12-17-scaling-note.md).
 * Work done inside built-ins (`includes`, `slice`, spread) isn't counted:
 * a count can miss work, but never invents it.
 */
export const STEP_SIZE = 10_000

/**
 * Constructs the learner's class and makes each call in order, inside the VM.
 * A call that throws ends the case with the results so far. The engine's own
 * errors (timeout, memory, stack overflow) aren't the call's: they end the case
 * as they would a function's. Each result is copied as JSON when it's returned,
 * so later calls can't change it.
 */
const CLASS_DRIVER = `(Cls, args, voids) => {
  const fatal = (e) => e !== null && typeof e === 'object' && e.name === 'InternalError'
  const describe = (e) => {
    if (e === null || typeof e !== 'object') { let json; try { json = JSON.stringify(e) } catch {} return 'Thrown value: ' + (json ?? String(e)) }
    const text = String(e.name ?? 'Error') + ': ' + String(e.message ?? '')
    return typeof e.stack === 'string' && e.stack.trim() ? text + '\\n' + e.stack.trimEnd() : text
  }
  const results = []
  const fail = (call, e) => {
    if (fatal(e)) throw e
    const message = describe(e)
    return { results, error: { call, message: message.length > ${MAX_ERROR_CHARS} ? message.slice(0, ${MAX_ERROR_CHARS}) + '…' : message } }
  }
  let target
  try { target = new Cls(...args[0]) } catch (e) { return fail(0, e) }
  const calls = args[1]
  for (let i = 0; i < calls.length; i++) {
    const [name, ...rest] = calls[i]
    try {
      if (typeof target[name] !== 'function') throw new TypeError(Cls.name + ' has no method named ' + name + '.')
      const value = target[name](...rest)
      if (voids.includes(name)) { results.push(null); continue }
      if (value === undefined) throw new TypeError(name + ' returned undefined. Did you forget a return statement?')
      results.push(JSON.parse(JSON.stringify(value) ?? 'null'))
    } catch (e) { return fail(i + 1, e) }
  }
  return { results }
}`

const CONSOLE_PRELUDE = `
(() => {
  const write = globalThis.__hostWrite
  delete globalThis.__hostWrite
  const show = (value) => {
    if (typeof value === 'string') return value
    try { const json = JSON.stringify(value); return json === undefined ? String(value) : json } catch { return String(value) }
  }
  const line = (...values) => write(values.map(show).join(' '))
  globalThis.console = Object.freeze({ log: line, info: line, warn: line, error: line, debug: line })
})()
`

class Output {
  private chunks: string[] = []
  private bytes = 0
  private truncated = false
  private readonly limit: number
  constructor(limit: number) {
    this.limit = limit
  }
  write(text: string) {
    if (this.truncated) return
    const size = new TextEncoder().encode(text + '\n').length
    if (this.bytes + size > this.limit) {
      this.truncated = true
      this.chunks.push('… output truncated')
      return
    }
    this.bytes += size
    this.chunks.push(text)
  }
  toString() {
    return this.chunks.join('\n')
  }
}

function classify(error: unknown): 'timeout' | 'memory' | null {
  if (typeof error === 'object' && error !== null) {
    const { name, message } = error as { name?: unknown; message?: unknown }
    if (name === 'InternalError' && message === 'interrupted') return 'timeout'
    if (typeof message === 'string' && /out of memory/i.test(message)) return 'memory'
  }
  return null
}

function formatError(error: unknown): string {
  let text: string
  if (typeof error === 'object' && error !== null) {
    const { name, message, stack } = error as { name?: unknown; message?: unknown; stack?: unknown }
    text = `${String(name ?? 'Error')}: ${String(message ?? '')}`
    if (typeof stack === 'string' && stack.trim()) text += `\n${stack.trimEnd()}`
  } else text = `Thrown value: ${JSON.stringify(error) ?? String(error)}`
  return text.length > MAX_ERROR_CHARS ? text.slice(0, MAX_ERROR_CHARS) + '…' : text
}

export function runCase(quickjs: QuickJSWASMModule, run: CaseRun): CaseOutcome {
  const started = performance.now()
  const elapsed = () => Math.round((performance.now() - started) * 100) / 100
  const output = new Output(run.limits.outputBytes)
  const runtime = quickjs.newRuntime()
  runtime.setMemoryLimit(run.limits.memoryBytes)
  runtime.setMaxStackSize(run.limits.stackBytes)
  let counting = false
  let steps = 0
  runtime.setInterruptHandler(() => {
    if (counting) steps++
    return Date.now() > run.limits.deadline
  })
  const ctx = runtime.newContext()
  const handles: QuickJSHandle[] = []
  const keep = (h: QuickJSHandle) => (handles.push(h), h)
  let clean = false

  const fail = (error: unknown): CaseOutcome => {
    const kind = Date.now() > run.limits.deadline ? 'timeout' : classify(error)
    if (kind) return { outcome: kind, stdout: output.toString(), durationMs: elapsed() }
    return { outcome: 'threw', error: formatError(error), stdout: output.toString(), durationMs: elapsed() }
  }

  try {
    const write = keep(
      ctx.newFunction('write', (text) => {
        output.write(ctx.getString(text))
      }),
    )
    ctx.setProp(ctx.global, '__hostWrite', write)
    ctx.unwrapResult(ctx.evalCode(CONSOLE_PRELUDE, 'console.js')).dispose()
    // Helper classes must exist before the learner's module is evaluated.
    const codecs: Codecs = run.codecs ?? { params: run.args.map(() => 'json'), returns: 'json' }
    const codec = keep(ctx.unwrapResult(ctx.evalCode(codecPrelude(codecs), 'codecs.js')))

    let script: { run: QuickJSHandle; tick: QuickJSHandle; codec: QuickJSHandle } | null = null
    if (run.script) {
      const setup = keep(ctx.unwrapResult(ctx.evalCode(SCRIPT_PRELUDE, 'script.js')))
      const disabled = keep(ctx.unwrapResult(ctx.evalCode(JSON.stringify(run.script.disabled), 'disabled.js')))
      const made = keep(ctx.unwrapResult(ctx.callFunction(setup, ctx.undefined, disabled)))
      script = { run: keep(ctx.getProp(made, 'run')), tick: keep(ctx.getProp(made, 'tick')), codec: made }
    }

    const loaded = ctx.evalCode(run.source, 'solution.js', { type: 'module' })
    if (loaded.error) return fail(dumpAndDispose(ctx, loaded.error))
    const namespace = keep(loaded.value)
    const fn = keep(ctx.getProp(namespace, run.entry))
    if (ctx.typeof(fn) !== 'function') {
      return {
        outcome: 'threw',
        error: run.classEntry
          ? `Your code must export a class named ${run.entry}, e.g. "export class ${run.entry} { … }".`
          : `Your code must export a function named ${run.entry}, e.g. "export function ${run.entry}(...)".`,
        stdout: output.toString(),
        durationMs: elapsed(),
      }
    }

    const argsJson = keep(ctx.newString(JSON.stringify(run.args)))
    const decodeArgs = keep(ctx.getProp(codec, 'decodeArgs'))
    const args = keep(ctx.unwrapResult(ctx.callFunction(decodeArgs, ctx.undefined, argsJson)))
    let called
    counting = true
    if (script) {
      const name = keep(ctx.newString(run.entry))
      const code = keep(ctx.getProp(args, 0))
      called = ctx.callFunction(script.run, ctx.undefined, name, fn, code)
    } else if (run.classEntry) {
      const driver = keep(ctx.unwrapResult(ctx.evalCode(CLASS_DRIVER, 'calls.js')))
      const voids = keep(ctx.unwrapResult(ctx.evalCode(JSON.stringify(run.classEntry.voidMethods), 'voids.js')))
      called = ctx.callFunction(driver, ctx.undefined, fn, args, voids)
    } else {
      const spread = keep(ctx.unwrapResult(ctx.evalCode('(fn, args) => fn(...args)', 'call.js')))
      called = ctx.callFunction(spread, ctx.undefined, fn, args)
    }
    if (called.error) return fail(dumpAndDispose(ctx, called.error))
    let result = keep(called.value)

    // Async solutions: pump the job queue until the promise settles or time runs out.
    let state = ctx.getPromiseState(result)
    while (state.type === 'pending') {
      if (Date.now() > run.limits.deadline) return { outcome: 'timeout', stdout: output.toString(), durationMs: elapsed() }
      const jobs = runtime.executePendingJobs()
      if (jobs.error) return fail(dumpAndDispose(ctx, jobs.error))
      if (jobs.value === 0) {
        state = ctx.getPromiseState(result)
        if (state.type === 'pending') {
          // Nothing left to do now, so move the pretend clock on to the next timer, as an event loop would.
          if (script) {
            const ticked = ctx.callFunction(script.tick, ctx.undefined)
            if (ticked.error) return fail(dumpAndDispose(ctx, ticked.error))
            const fired = ctx.dump(ticked.value) as boolean
            ticked.value.dispose()
            if (fired) continue
            return { outcome: 'threw', error: 'The test never finished: it was still waiting for a promise, and no timers were left to run.', stdout: output.toString(), durationMs: elapsed() }
          }
          return { outcome: 'threw', error: 'The returned promise never settled.', stdout: output.toString(), durationMs: elapsed() }
        }
        break
      }
      state = ctx.getPromiseState(result)
    }
    if (state.type === 'rejected') return fail(dumpAndDispose(ctx, state.error))
    if (state.type === 'fulfilled' && state.value !== result) result = keep(state.value)
    counting = false

    // Serialise inside the VM so the host never walks guest objects.
    const serialise = keep(
      ctx.unwrapResult(
        ctx.evalCode('(codec, v) => JSON.stringify({ v: v === undefined ? "__undefined__" : codec.encode(v) })', 'out.js'),
      ),
    )
    const json = ctx.callFunction(serialise, ctx.undefined, script?.codec ?? codec, result)
    if (json.error) return fail(dumpAndDispose(ctx, json.error))
    const text = ctx.getString(json.value)
    json.value.dispose()
    const value = (JSON.parse(text) as { v?: unknown }).v
    if (value === '__undefined__') {
      return { outcome: 'threw', error: `${run.entry} returned undefined. Did you forget a return statement?`, stdout: output.toString(), durationMs: elapsed() }
    }
    clean = true
    return { outcome: 'returned', value, stdout: output.toString(), durationMs: elapsed(), steps }
  } catch (error) {
    return fail(error)
  } finally {
    for (const h of handles.reverse()) if (h.alive) h.dispose()
    // After a stack overflow, interrupt or OOM, QuickJS can leave objects on
    // its GC list and JS_FreeRuntime then aborts the whole WASM module. Only
    // tear down runtimes that finished normally; the browser discards the
    // per-run worker (and with it any abandoned runtime) when the run ends.
    if (clean) {
      ctx.dispose()
      runtime.dispose()
    }
  }
}

function dumpAndDispose(ctx: QuickJSContext, handle: QuickJSHandle): unknown {
  try {
    return ctx.dump(handle)
  } finally {
    handle.dispose()
  }
}
