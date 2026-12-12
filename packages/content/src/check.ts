import variant from '@jitl/quickjs-wasmfile-release-sync'
import { DEFAULT_LIMITS, loadQuickJS, runCase, type QuickJSWASMModule } from '@practice/js-exec'
import { codecsFor, declarationsFor, judgeSuite, starters, type CaseReport, type SuiteResult } from '@practice/judge'
import type { LoadedChallenge } from './load.ts'
import { compileTypeScript } from './typescript.ts'

export type CheckLine = { level: 'ok' | 'error' | 'skip'; message: string }

const SUITE_MS = 5_000

let quickjsPromise: Promise<QuickJSWASMModule> | null = null
const quickjs = () => (quickjsPromise ??= loadQuickJS(variant))

/** Runs every case on the same engine the browser runner uses. */
export async function runJsSuite(challenge: LoadedChallenge, js: string): Promise<SuiteResult> {
  let module = await quickjs()
  const deadline = Date.now() + SUITE_MS
  const reports: CaseReport[] = []
  for (const tc of challenge.cases) {
    if (Date.now() > deadline) {
      reports.push({ caseId: tc.id, outcome: 'not-run', stdout: '', durationMs: 0 })
      continue
    }
    const out = runCase(module, {
      codecs: codecsFor(challenge.meta),
      source: js,
      entry: challenge.meta.entry.name,
      args: tc.args,
      limits: { ...DEFAULT_LIMITS, deadline },
    })
    if (out.outcome !== 'returned') module = await loadQuickJS(variant) // see js-exec: abandoned runtimes
    reports.push({ caseId: tc.id, ...out } as CaseReport)
  }
  return judgeSuite(challenge.meta, challenge.cases, reports)
}

function describeFailures(result: SuiteResult): string {
  return result.cases
    .filter((c) => c.verdict !== 'passed')
    .slice(0, 3)
    .map(
      (c) =>
        `case "${c.caseId}": ${c.verdict}` +
        (c.actual !== undefined ? ` (expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(c.actual)})` : '') +
        (c.detail ? ` – ${c.detail.split('\n')[0]}` : ''),
    )
    .join('; ')
}

export async function checkChallenge(challenge: LoadedChallenge): Promise<CheckLine[]> {
  const lines: CheckLine[] = []
  const id = challenge.meta.id
  const pass = (label: string, result: SuiteResult) => {
    if (result.score === 100) lines.push({ level: 'ok', message: `${id}: ${label} passes ${result.passed}/${result.total}` })
    else lines.push({ level: 'error', message: `${id}: ${label} fails ${result.total - result.passed}/${result.total} – ${describeFailures(result)}` })
  }

  for (const language of challenge.meta.languages) {
    const source = challenge.references[language]!
    if (language === 'javascript') pass('JavaScript reference', await runJsSuite(challenge, source))
    else if (language === 'typescript') {
      const { js, diagnostics } = compileTypeScript(source, declarationsFor(challenge.meta))
      if (!js) lines.push({ level: 'error', message: `${id}: TypeScript reference does not compile – ${diagnostics.join('; ')}` })
      else pass('TypeScript reference', await runJsSuite(challenge, js))
    } else {
      lines.push({ level: 'skip', message: `${id}: C# reference not run (C# runtime checks arrive with the .NET pipeline)` })
    }
  }

  // Generated starters must compile but must not already solve the problem.
  const starter = starters(challenge.meta)
  const tsStarter = compileTypeScript(starter.typescript.replace('// Your code here', 'throw new Error("todo")'), declarationsFor(challenge.meta))
  if (!tsStarter.js) lines.push({ level: 'error', message: `${id}: generated TypeScript starter does not compile – ${tsStarter.diagnostics.join('; ')}` })
  const jsStarter = await runJsSuite(challenge, starter.javascript)
  if (jsStarter.score === 100) lines.push({ level: 'error', message: `${id}: the empty starter already passes every case` })

  // Each deliberately wrong solution must be caught by at least one case.
  for (const wrong of challenge.wrong) {
    const result = await runJsSuite(challenge, wrong.source)
    if (result.score === 100) lines.push({ level: 'error', message: `${id}: ${wrong.file} passes every case, so the tests miss that mistake` })
    else {
      const caught = result.cases.filter((c) => c.verdict !== 'passed').map((c) => c.caseId)
      lines.push({ level: 'ok', message: `${id}: ${wrong.file} is caught by ${caught.join(', ')}` })
    }
  }
  return lines
}
