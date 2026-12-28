import variant from '@jitl/quickjs-wasmfile-release-sync'
import { DEFAULT_LIMITS, loadQuickJS, runCase, type QuickJSWASMModule } from '@practice/js-exec'
import { runSqlCase } from '@practice/sql-exec'
import initSqlJs, { type SqlJsStatic } from 'sql.js'
import { CS_SIGNATURE_WIDTH, FUNCTION_STYLES, convertStyle, sqlSetup, declarationsFor, findBannedType, findBannedUse, hasFunctionStyle, judgeCase, judgeSuite, parseType, runShape, scalingMessage, scalingNote, starterFor, typeCheckFor, type CaseReport, type ScalingNote, type SuiteResult, type ValueType } from '@practice/judge'
import type { LoadedChallenge } from './load.ts'
import { checkTypes, compileTypeScript } from './typescript.ts'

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

/** Runs just the two scaling cases and returns the note they'd give, or null (no note, or a case failed). */
export async function scalingOf(challenge: LoadedChallenge, js: string): Promise<{ note: ScalingNote | null; failed: string[] }> {
  const { scaling } = challenge.meta
  if (!scaling) return { note: null, failed: [] }
  const module = await quickjs()
  const deadline = Date.now() + SUITE_MS
  const verdicts = [scaling.small.case, scaling.large.case].map((id) => {
    const tc = challenge.cases.find((c) => c.id === id)!
    const out = runCase(module, { ...runShape(challenge.meta), source: js, args: tc.args, limits: { ...DEFAULT_LIMITS, deadline } })
    return judgeCase(challenge.meta, tc, { caseId: tc.id, ...out } as CaseReport)
  })
  return { note: scalingNote(scaling, verdicts), failed: verdicts.filter((v) => v.verdict !== 'passed').map((v) => `${v.caseId} (${v.verdict})`) }
}

let sqlPromise: Promise<SqlJsStatic> | null = null
const sqlJs = () => (sqlPromise ??= initSqlJs())

/** Runs every case of a query lab on sql.js, the engine the browser runner uses for SQL. */
export async function runSqlSuite(challenge: LoadedChallenge, source: string): Promise<SuiteResult> {
  const { entry } = challenge.meta
  if (entry.kind !== 'query') throw new Error('SQL runs only on query labs')
  const SQL = await sqlJs()
  const setup = sqlSetup(entry.model)
  const reports: CaseReport[] = challenge.cases.map((tc) => ({ caseId: tc.id, stdout: '', durationMs: 0, ...runSqlCase(SQL, setup, tc.args[0], source) }))
  return judgeSuite(challenge.meta, challenge.cases, reports)
}

/** Checks a types challenge's cases against one solution, or says why it doesn't compile. */
export function runTypesSuite(challenge: LoadedChallenge, source: string): SuiteResult | string {
  const { entry } = challenge.meta
  if (entry.kind !== 'types') throw new Error('Only types challenges are checked this way')
  const banned = findBannedType(source, entry)
  if (banned) return banned.message
  const { js, diagnostics } = compileTypeScript(source)
  if (js === null) return diagnostics.join('; ')
  const reports = checkTypes(typeCheckFor(source, challenge.cases)).map((r) => ({ ...r, outcome: 'returned' as const, stdout: '', durationMs: 0 }))
  return judgeSuite(challenge.meta, challenge.cases, reports)
}

/** The whole check for a types challenge: its reference, starter and checks are all TypeScript. */
function checkTypesChallenge(challenge: LoadedChallenge): CheckLine[] {
  const { id } = challenge.meta
  const run = (file: string, source: string, kind: 'right' | 'wrong'): CheckLine => {
    const result = runTypesSuite(challenge, source)
    if (typeof result === 'string') return kind === 'wrong' ? { level: 'ok', message: `${id}: ${file} doesn't compile` } : { level: 'error', message: `${id}: ${file} does not compile – ${result}` }
    if (kind === 'wrong') {
      const caught = result.cases.filter((c) => c.verdict !== 'passed').map((c) => c.caseId)
      return caught.length ? { level: 'ok', message: `${id}: ${file} is caught by ${caught.join(', ')}` } : { level: 'error', message: `${id}: ${file} passes every case, so the tests miss that mistake` }
    }
    if (result.score === 100) return { level: 'ok', message: `${id}: ${file} passes ${result.passed}/${result.total}` }
    return { level: 'error', message: `${id}: ${file} fails ${result.total - result.passed}/${result.total} – ${describeFailures(result)}` }
  }
  const starter = starterFor(challenge.meta, 'typescript')
  return [
    run('TypeScript reference', challenge.references.typescript!, 'right'),
    // The starter must compile, so its first run shows tests rather than an error.
    ...(typeof runTypesSuite(challenge, starter) === 'string' ? [run('the starter', starter, 'right')] : [run('the starter', starter, 'wrong')]),
    ...challenge.acceptedTs.map((a) => run(a.file, a.source, 'right')),
    ...challenge.wrongTs.map((w) => run(w.file, w.source, 'wrong')),
  ]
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
  if (challenge.meta.entry.kind === 'types') return checkTypesChallenge(challenge)
  const lines: CheckLine[] = []
  const id = challenge.meta.id
  const pass = (label: string, result: SuiteResult) => {
    if (result.score === 100) lines.push({ level: 'ok', message: `${id}: ${label} passes ${result.passed}/${result.total}` })
    else lines.push({ level: 'error', message: `${id}: ${label} fails ${result.total - result.passed}/${result.total} – ${describeFailures(result)}` })
  }

  for (const language of challenge.meta.languages) {
    const source = challenge.references[language]!
    if (language === 'javascript') pass('JavaScript reference', await runJsSuite(challenge, source))
    else if (language === 'python') lines.push({ level: 'skip', message: `${id}: Python reference runs in the browser suite` })
    else if (language === 'java') lines.push({ level: 'skip', message: `${id}: Java reference runs in the browser suite` })
    else if (language === 'sql') pass('SQL reference', await runSqlSuite(challenge, source))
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
  // A query lab's C# starters, reference and checks/*.cs run in challenge:check:csharp. Its SQL ones run here.
  if (challenge.meta.entry.kind === 'query') {
    if (!challenge.meta.languages.includes('sql')) return lines
    const starter = await runSqlSuite(challenge, starterFor(challenge.meta, 'sql'))
    if (starter.cases.some((c) => c.verdict === 'error')) lines.push({ level: 'error', message: `${id}: the SQL starter does not run – ${describeFailures(starter)}` })
    if (starter.score === 100) lines.push({ level: 'error', message: `${id}: the SQL starter already passes every case` })
    for (const accepted of challenge.acceptedSql) {
      const result = await runSqlSuite(challenge, accepted.source)
      if (result.score === 100) lines.push({ level: 'ok', message: `${id}: ${accepted.file} passes ${result.passed}/${result.total}` })
      else lines.push({ level: 'error', message: `${id}: ${accepted.file} should pass but fails – ${describeFailures(result)}` })
    }
    for (const wrong of challenge.wrongSql) {
      const result = await runSqlSuite(challenge, wrong.source)
      if (result.score === 100) lines.push({ level: 'error', message: `${id}: ${wrong.file} passes every case, so the tests miss that mistake` })
      else lines.push({ level: 'ok', message: `${id}: ${wrong.file} is caught by ${result.cases.filter((c) => c.verdict !== 'passed').map((c) => c.caseId).join(', ')}` })
    }
    return lines
  }

  // Generated starters, in every style, must compile and run as written but must not already solve the problem.
  // A class has one starter, whatever the style.
  const styles = !hasFunctionStyle(challenge.meta) ? FUNCTION_STYLES.typescript.slice(0, 1) : FUNCTION_STYLES.typescript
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
    if (!source || !hasFunctionStyle(challenge.meta)) continue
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

  for (const [kind, checks] of [['accepted', challenge.acceptedTs], ['wrong', challenge.wrongTs]] as const) {
    for (const { file, source } of checks) {
      const { js, diagnostics } = compileTypeScript(source, declarationsFor(challenge.meta))
      if (!js) {
        lines.push({ level: 'error', message: `${id}: ${file} does not compile – ${diagnostics.join('; ')}` })
        continue
      }
      const result = await runJsSuite(challenge, js)
      if ((result.score === 100) === (kind === 'accepted')) lines.push({ level: 'ok', message: `${id}: ${file} ${kind === 'accepted' ? 'passes' : 'is caught'}` })
      else lines.push({ level: 'error', message: `${id}: ${file} should ${kind === 'accepted' ? 'pass but fails – ' + describeFailures(result) : 'fail but passes every case'}` })
    }
  }

  // Scaling: correct solutions must stay silent, and each slow-*.js must be flagged.
  if (challenge.meta.scaling) {
    const quiet: { file: string; js: string | null }[] = [
      { file: 'reference/solution.js', js: challenge.references.javascript ?? null },
      { file: 'reference/solution.ts', js: challenge.references.typescript ? compileTypeScript(challenge.references.typescript, declarationsFor(challenge.meta)).js : null },
      ...challenge.accepted.map((a) => ({ file: a.file, js: a.source })),
    ]
    for (const { file, js } of quiet) {
      if (!js) continue
      const { note } = await scalingOf(challenge, js)
      if (note) lines.push({ level: 'error', message: `${id}: ${file} gets the scaling note, but it meets the goal – ${scalingMessage(note)}` })
    }
    if (challenge.slow.length === 0) lines.push({ level: 'error', message: `${id}: has "scaling" but no checks/slow-*.js to show the note catches a slow solution` })
    for (const slow of challenge.slow) {
      const { note, failed } = await scalingOf(challenge, slow.source)
      if (failed.length) lines.push({ level: 'error', message: `${id}: ${slow.file} must pass the scaling cases, but fails ${failed.join(', ')}` })
      else if (!note) lines.push({ level: 'error', message: `${id}: ${slow.file} doesn't get the scaling note; make the scaling cases bigger or more adversarial` })
      else lines.push({ level: 'ok', message: `${id}: ${slow.file} gets the scaling note (work grew ${Math.round(note.workGrowth)}× for ${note.inputGrowth}× the input)` })
    }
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
