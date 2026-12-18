/**
 * Runs every algorithm challenge's Java reference on JavaScriptCore, Safari's engine,
 * with the patched loader the runner serves (scripts/java-runtime.ts), and judges the
 * results with the shared judge. CI's e2e tests run in Chromium only, and Java once
 * failed on every iPhone because Safari's WebAssembly differs from V8's.
 *
 * Needs `jsc` (Ubuntu: `apt-get install libjavascriptcoregtk-bin`).
 * Usage: node scripts/java-safari-check.ts
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { loadAll } from '../packages/content/src/load.ts'
import { javaHarness, judgeSuite, type CaseReport } from '../packages/judge/src/index.ts'
import { javaFiles } from './java-runtime.ts'

const repo = resolve(import.meta.dirname, '..')
const which = spawnSync('jsc', ['-e', 'print(1)'], { encoding: 'utf8' })
if (which.status !== 0) {
  console.error('jsc (JavaScriptCore) is not installed. On Ubuntu: sudo apt-get install libjavascriptcoregtk-bin')
  process.exit(1)
}

const dir = mkdtempSync(join(tmpdir(), 'java-safari-'))
try {
  for (const [name, bytes] of javaFiles(join(repo, 'apps/runner'))) writeFileSync(join(dir, name), bytes)
  const { challenges } = await loadAll(join(repo, 'challenges'))
  const java = challenges.filter((c) => c.meta.track === 'algorithms' && c.meta.languages.includes('java'))
  const jobs = java.map((c) => ({ id: c.meta.id, solution: c.references.java!, harness: javaHarness(c.meta), cases: c.cases.map((k) => ({ caseId: k.id, args: k.args })) }))
  writeFileSync(join(dir, 'jobs.json'), JSON.stringify(jobs))
  // The same steps as apps/runner/src/java-worker.ts: compile, generate, validate, then a fresh instance per case.
  writeFileSync(join(dir, 'run.mjs'), `
import { load } from './loader.js'
const bin = (f) => new Int8Array(readFile(f, 'binary').buffer)
const compiler = (await load(readFile('compiler.wasm', 'binary'))).exports.createCompiler()
compiler.setSdk(bin('compile-classlib-teavm.bin'))
compiler.setTeaVMClasslib(bin('runtime-classlib-teavm.bin'))
let errors = []
compiler.onDiagnostic((d) => { if (d.severity === 'error') errors.push(d.fileName + ':' + d.lineNumber + ' ' + d.message) })
for (const job of JSON.parse(readFile('jobs.json'))) {
  const result = { id: job.id, reports: [] }
  try {
    errors = []
    compiler.clearSourceFiles()
    compiler.clearOutputFiles()
    compiler.addSourceFile('Solution.java', job.solution)
    compiler.addSourceFile('Main.java', job.harness)
    if (!compiler.compile()) throw new Error('compile failed: ' + errors.join('; '))
    if (!compiler.generateWebAssembly({ outputName: 'app', mainClass: 'Main' })) throw new Error('TeaVM could not generate WebAssembly')
    const out = compiler.getWebAssemblyOutputFile('app.wasm')
    const module = new Uint8Array(out.buffer, out.byteOffset, out.length).slice()
    if (!WebAssembly.validate(module)) throw new Error('invalid WebAssembly')
    for (const { caseId, args } of job.cases) {
      let line = ''
      let report = ''
      try {
        const app = await load(module, { installImports(i) {
          i.teavmConsole.putcharStdout = () => {}
          i.teavmConsole.putcharStderr = (c) => { if (c !== 10) line += String.fromCharCode(c); else { if (line.startsWith('TOKEN')) report = line.slice(5); line = '' } }
        } })
        app.exports.main([JSON.stringify(args), 'TOKEN'])
        result.reports.push({ caseId, stdout: '', durationMs: 0, ...(report ? JSON.parse(report) : { outcome: 'threw', error: 'no result' }) })
      } catch (e) {
        result.reports.push({ caseId, stdout: '', durationMs: 0, outcome: 'threw', error: String(e) })
      }
    }
  } catch (e) {
    result.error = String(e)
  }
  print('RESULT ' + JSON.stringify(result))
}
`)
  const run = spawnSync('jsc', ['-m', 'run.mjs'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60_000 })
  const results = run.stdout.split('\n').filter((l) => l.startsWith('RESULT ')).map((l) => JSON.parse(l.slice(7)) as { id: string; error?: string; reports: CaseReport[] })
  let failures = 0
  for (const c of java) {
    const r = results.find((x) => x.id === c.meta.id)
    const verdict = !r ? 'did not run' : r.error ?? (() => {
      const suite = judgeSuite(c.meta, c.cases, r.reports)
      const first = suite.cases.find((k) => k.verdict !== 'passed')
      return suite.score === 100 ? null : `${suite.score}%: ${first?.caseId} ${first?.verdict} ${first?.detail ?? ''}`
    })()
    if (verdict) failures++
    console.log(`${verdict ? '✗' : '✓'} ${c.meta.id}${verdict ? `: ${verdict}` : ''}`)
  }
  if (run.status !== 0 || results.length !== java.length)
    console.error(`jsc exited with ${run.status ?? run.signal}:`, (run.stderr + run.stdout.split('\n').filter((l) => !l.startsWith('RESULT ')).join('\n')).slice(-2000))
  console.log(`\n${java.length} Java reference(s) run on JavaScriptCore, ${failures} failure(s).`)
  if (failures || results.length !== java.length) process.exitCode = 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
