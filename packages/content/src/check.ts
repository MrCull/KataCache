import variant from '@jitl/quickjs-wasmfile-release-sync'
import { DEFAULT_LIMITS, loadQuickJS, runCase, type QuickJSWASMModule } from '@practice/js-exec'
import { CS_SIGNATURE_WIDTH, FUNCTION_STYLES, convertStyle, declarationsFor, findBannedUse, judgeSuite, parseType, runShape, starterFor, type CaseReport, type SuiteResult, type ValueType } from '@practice/judge'
import type { LoadedChallenge } from './load.ts'
import { compileTypeScript } from './typescript.ts'

export type CheckLine = { level: 'ok' | 'error' | 'skip'; message: string }

const SUITE_MS = 5_000

/**
 * The browser runner allows roughly 2,000 nested calls (QuickJS on WASM is
 * limited by the host's stack). Keep list lengths and tree depths at or below
 * this budget so a natural recursive solution passes. See docs/authoring.md.
 */
export const RECURSION_BUDGET = 1_000

/** Depth of a level-order tree encoding (0 for []). */
export function levelOrderDepth(values: unknown[]): number {
  if (values.length === 0) return 0
  let depth = 0
  let level = [0] // indices of this level's nodes
  let next = 1 // next unread array index
  while (level.length > 0) {
    depth++
    const children: number[] = []
    for (let n = 0; n < level.length; n++) {
      for (let side = 0; side < 2; side++, next++) {
        if (next < values.length && values[next] !== null) children.push(next)
      }
    }
    level = children
  }
  return depth
}

/** Lists longer, or trees deeper, than the recursion budget, as "case: path is N deep". */
export function overBudget(challenge: LoadedChallenge): string[] {
  const out: string[] = []
  const { entry } = challenge.meta
  if (entry.kind !== 'function') return out
  const types = entry.parameters.map((p) => parseType(p.type) as ValueType)
  const returns = parseType(entry.returns) as ValueType
  const measure = (type: ValueType, value: unknown) =>
    type.kind === 'list' ? (value as unknown[]).length : type.kind === 'tree' ? levelOrderDepth(value as unknown[]) : 0
  for (const tc of challenge.cases) {
    types.forEach((t, i) => {
      const n = measure(t, tc.args[i])
      if (n > RECURSION_BUDGET) out.push(`${tc.id}: argument ${entry.parameters[i]!.name} is ${n} deep`)
    })
    const n = measure(returns, tc.expected)
    if (n > RECURSION_BUDGET) out.push(`${tc.id}: expected result is ${n} deep`)
  }
  return out
}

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
      ...runShape(challenge.meta),
      source: js,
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
      const banned = findBannedUse(source, challenge.meta.bannedNamespaces ?? [])
      if (banned) lines.push({ level: 'error', message: `${id}: C# reference uses ${banned.namespace} (line ${banned.line}), which this challenge bans` })
      lines.push({ level: 'skip', message: `${id}: C# reference runs in challenge:check:csharp (needs the .NET SDK)` })
    }
  }
  // C# starters fit the editor's default width, so nothing a learner starts from is clipped.
  if (challenge.meta.languages.includes('csharp')) {
    for (const { style, label } of FUNCTION_STYLES.csharp) {
      const starter = starterFor(challenge.meta, 'csharp', style).split('\n')
      const at = starter.findIndex((l) => l.length > CS_SIGNATURE_WIDTH)
      if (at >= 0)
        lines.push({ level: 'error', message: `${id}: line ${at + 1} of the C# ${label} starter is ${starter[at]!.length} characters, over ${CS_SIGNATURE_WIDTH}, so the editor clips it` })
    }
  }
  // Query labs are C# only: their starters, references and checks/*.cs all run in challenge:check:csharp.
  if (challenge.meta.entry.kind === 'query') return lines

  // Generated starters, in every style, must compile and run as written but must not already solve the problem.
  // A class has one starter, whatever the style.
  const styles = challenge.meta.entry.kind === 'class' ? FUNCTION_STYLES.typescript.slice(0, 1) : FUNCTION_STYLES.typescript
  for (const { style, label: name } of styles) {
    const label = style === 'standard' ? '' : ` ${name}`
    const ts = starterFor(challenge.meta, 'typescript', style)
    const tsStarter = compileTypeScript(ts, declarationsFor(challenge.meta))
    if (!tsStarter.js) lines.push({ level: 'error', message: `${id}: generated TypeScript${label} starter does not compile – ${tsStarter.diagnostics.join('; ')}` })
    const jsStarter = await runJsSuite(challenge, starterFor(challenge.meta, 'javascript', style))
    if (jsStarter.score === 100) lines.push({ level: 'error', message: `${id}: the empty${label} starter already passes every case` })
  }

  // The style toggle's conversion keeps the references working as arrow functions.
  for (const language of ['javascript', 'typescript'] as const) {
    const source = challenge.references[language]
    if (!source || challenge.meta.entry.kind === 'class') continue
    const arrow = convertStyle(source, language, challenge.meta.entry.name, 'arrow')
    if (arrow === null) continue
    const js = language === 'typescript' ? compileTypeScript(arrow, declarationsFor(challenge.meta)).js : arrow
    const result = js ? await runJsSuite(challenge, js) : null
    if (result?.score !== 100) lines.push({ level: 'error', message: `${id}: the ${language} reference fails once converted to an arrow function` })
  }

  for (const problem of overBudget(challenge))
    lines.push({ level: 'error', message: `${id}: ${problem}; keep lists and trees within ${RECURSION_BUDGET} levels so recursive solutions pass` })

  // Each alternative correct solution must pass too (e.g. the natural recursive one).
  for (const accepted of challenge.accepted) {
    const result = await runJsSuite(challenge, accepted.source)
    if (result.score === 100) lines.push({ level: 'ok', message: `${id}: ${accepted.file} passes ${result.passed}/${result.total}` })
    else lines.push({ level: 'error', message: `${id}: ${accepted.file} should pass but fails – ${describeFailures(result)}` })
  }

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
