/// <reference lib="webworker" />
/**
 * Java execution worker: loads teavm-javac (javac and TeaVM on WebAssembly GC) once,
 * then for each run compiles the learner's Solution.java with the generated Main.java,
 * turns the classes into a small WebAssembly module, and runs each case in a fresh
 * instance of it, so learner statics start clean. The frame keeps the worker warm
 * between runs that end normally and ends it on Stop, a timeout or a failure.
 */
import { EXEC_LIMITS, PROTOCOL_VERSION, type ExecuteRequest, type WarmRequest } from '@practice/contracts'

declare const self: DedicatedWorkerGlobalScope

type Diagnostic = { severity: string; fileName: string; lineNumber: number; columnNumber: number; message: string }
type Compiler = {
  setSdk(bytes: Int8Array): void
  setTeaVMClasslib(bytes: Int8Array): void
  onDiagnostic(listener: (d: Diagnostic) => void): void
  clearSourceFiles(): void
  clearOutputFiles(): void
  addSourceFile(name: string, text: string): void
  compile(): boolean
  generateWebAssembly(options: { outputName: string; mainClass: string }): boolean
  getWebAssemblyOutputFile(name: string): Int8Array
}
type Console = { putcharStdout(c: number): void; putcharStderr(c: number): void }
type Loader = {
  load(bytes: BufferSource, options?: { installImports?(imports: { teavmConsole: Console }): void }): Promise<{ exports: Record<string, unknown> }>
}

const base = new URL('/assets/java-0.1.0/', self.location.href)

async function boot() {
  const loader = (await import(/* @vite-ignore */ new URL(__JAVA_LOADER__, base).href)) as Loader
  const bytes = async (name: string) => new Int8Array(await (await fetch(new URL(name, base))).arrayBuffer())
  const [compilerWasm, sdk, classlib] = await Promise.all([fetch(new URL('compiler.wasm', base)).then((r) => r.arrayBuffer()), bytes('compile-classlib-teavm.bin'), bytes('runtime-classlib-teavm.bin')])
  const module = await loader.load(compilerWasm)
  const compiler = (module.exports.createCompiler as () => Compiler)()
  compiler.setSdk(sdk)
  compiler.setTeaVMClasslib(classlib)
  return { loader, compiler }
}

/** A trap in the WebAssembly (not a Java exception) as the Java error a learner would expect. */
const NEVER_RETURNS =
  "Java couldn't build this code. This happens when a method can never return, such as one that ends in a `while (true)` loop with no `return` or `break` inside."

function describeTrap(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (/call stack|stack overflow/i.test(message)) return 'StackOverflowError: your code went too many calls deep.'
  if (/null/i.test(message)) return 'NullPointerException'
  return message
}

let ready: ReturnType<typeof boot> | undefined
let booted = false
const start = () => (ready ??= boot().then((loaded) => {
  booted = true
  return loaded
}))

self.onmessage = async ({ data }: MessageEvent<ExecuteRequest | WarmRequest>) => {
  if (data.kind === 'warm') {
    // A failed load leaves the worker unusable: saying anything while idle makes the frame drop it.
    start().catch(() => self.postMessage({ kind: 'warmFailed' }))
    return
  }
  const { runId } = data
  const post = (message: object) => self.postMessage({ protocolVersion: PROTOCOL_VERSION, runId, ...message })
  let loaded
  try {
    if (!booted) post({ kind: 'runStage', stage: 'java' })
    loaded = await start()
  } catch (e) {
    console.info(`[java-worker] load failed: ${String(e)}`)
    return post({ kind: 'runFailed', reason: 'infrastructure' })
  }
  const { loader, compiler } = loaded
  post({ kind: 'runStage', stage: 'compiling' })
  const errors: Diagnostic[] = []
  compiler.onDiagnostic((d) => {
    if (d.severity === 'error') errors.push(d)
  })
  let module: Uint8Array<ArrayBuffer>
  try {
    compiler.clearSourceFiles()
    compiler.clearOutputFiles()
    compiler.addSourceFile('Solution.java', data.source)
    compiler.addSourceFile('Main.java', data.java!.harness)
    if (!compiler.compile()) {
      // An error in Main.java means the learner's class or method doesn't match the challenge: show it on their first line.
      return post({
        kind: 'compileFailed',
        diagnostics: errors.slice(0, 20).map((d) =>
          d.fileName === 'Solution.java'
            ? { line: Math.max(1, d.lineNumber), column: Math.max(1, d.columnNumber), message: d.message.slice(0, 2000) }
            : { line: 1, column: 1, message: `The tests can't call your code as the challenge describes it: ${d.message}`.slice(0, 2000) },
        ),
      })
    }
    if (!compiler.generateWebAssembly({ outputName: 'app', mainClass: 'Main' })) throw new Error('TeaVM could not generate WebAssembly')
    const out = compiler.getWebAssemblyOutputFile('app.wasm')
    module = new Uint8Array(out.buffer, out.byteOffset, out.length).slice()
    // TeaVM can emit invalid WebAssembly for a method that never returns, such as one that ends in `while (true) {}`.
    if (!WebAssembly.validate(module))
      return post({
        kind: 'compileFailed',
        diagnostics: [{ line: 1, column: 1, message: NEVER_RETURNS }],
      })
  } catch (e) {
    console.info(`[java-worker] compiler failed: ${String(e)}`)
    return post({ kind: 'runFailed', reason: 'infrastructure' })
  }

  post({ kind: 'runStage', stage: 'testing' })
  const token = crypto.randomUUID()
  for (const { caseId, args } of data.cases) {
    let stdout = ''
    let report = ''
    let line = ''
    const started = performance.now()
    let outcome: object
    try {
      const app = await loader.load(module, {
        installImports(imports) {
          imports.teavmConsole.putcharStdout = (c) => {
            if (stdout.length < data.limits.outputBytes) stdout += String.fromCharCode(c)
          }
          // Main's report is the stderr line that starts with the token; anything else the learner wrote is output.
          imports.teavmConsole.putcharStderr = (c) => {
            if (c !== 10) return void (line += String.fromCharCode(c))
            if (line.startsWith(token)) report = line.slice(token.length)
            else if (stdout.length < data.limits.outputBytes) stdout += line + '\n'
            line = ''
          }
        },
      })
      ;(app.exports.main as (args: string[]) => void)([JSON.stringify(args), token])
      outcome = report ? (JSON.parse(report) as object) : { outcome: 'threw', error: 'The program ended without a result.' }
    } catch (e) {
      outcome = { outcome: 'threw', error: describeTrap(e) }
    }
    const durationMs = Math.round((performance.now() - started) * 100) / 100
    const result = { kind: 'caseResult', caseId, stdout: stdout.slice(0, EXEC_LIMITS.maxStdoutBytes), durationMs, ...outcome }
    if ('value' in result && new TextEncoder().encode(JSON.stringify(result.value)).length > EXEC_LIMITS.maxValueBytes)
      post({ kind: 'caseResult', caseId, stdout: result.stdout, durationMs, outcome: 'threw', error: 'The result is larger than 1 MiB.' })
    else if ('error' in result) post({ ...result, error: String(result.error).slice(0, EXEC_LIMITS.maxErrorChars) })
    else post(result)
  }
  post({ kind: 'runComplete' })
}
