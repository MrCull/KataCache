import { resolve } from 'node:path'
import { loadAll } from '../packages/content/src/load.ts'
import { javaHarness, judgeSuite, runShape, type CaseReport } from '@practice/judge'
import { PROTOCOL_VERSION, type ExecuteRequest, type RunEndMessage } from '@practice/contracts'
import { expect, test } from './fixtures.ts'
import { RUNNER } from './origins.ts'
import type { Page } from '@playwright/test'

// Run references through the deployed sandbox. Neither learner code nor
// reference code gets to execute in the Node process that runs CI.
async function connect(page: Page) {
  await page.goto('/challenges')
  return page.evaluateHandle(async ({ origin, protocolVersion }) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin')
    frame.src = origin
    const loaded = new Promise(resolve => frame.onload = resolve)
    document.body.appendChild(frame)
    await loaded
    const { port1, port2 } = new MessageChannel()
    const ready = new Promise(resolve => port1.onmessage = resolve)
    frame.contentWindow!.postMessage({ kind: 'hello', protocolVersion, sessionId: 'references' }, origin, [port2])
    await ready
    return port1
  }, { origin: RUNNER, protocolVersion: PROTOCOL_VERSION })
}

async function run(port: Awaited<ReturnType<typeof connect>>, request: ExecuteRequest) {
  return port.evaluate((channel, message) => new Promise<{ reports: CaseReport[]; end: RunEndMessage }>(resolve => {
    const reports: CaseReport[] = []
    channel.onmessage = ({ data }) => {
      if (data.kind === 'caseResult') reports.push(data)
      else if (data.kind !== 'runStage') resolve({ reports, end: data })
    }
    channel.postMessage(message)
  }), request)
}

const limits = { executionMs: 5000, outputBytes: 65536, memoryBytes: 64 * 1024 * 1024 }
const base = { kind: 'execute', protocolVersion: PROTOCOL_VERSION, limits } as const

test('every algorithm has a passing Python reference under the deployed CSP', async ({ page }) => {
  test.setTimeout(180000)
  const port = await connect(page)
  const { challenges } = await loadAll(resolve('challenges'))
  for (const { meta, cases, references } of challenges) {
    if (meta.track !== 'algorithms') continue
    expect(meta.languages, meta.id).toContain('python')
    const { reports, end } = await run(port, {
      ...base, ...runShape(meta), language: 'python', runId: meta.id, source: references.python!,
      cases: cases.map(c => ({ caseId: c.id, args: c.args })),
    })
    expect(end, meta.id).toMatchObject({ kind: 'runComplete' })
    const result = judgeSuite(meta, cases, reports)
    const first = result.cases.find(c => c.verdict !== 'passed')
    expect.soft(result.score, [meta.id, first?.caseId, first?.verdict, first?.detail].join(' ')).toBe(100)
  }
})

test('Python reports syntax, line numbers, output and timeouts, then restarts', async ({ page }) => {
  test.setTimeout(60000)
  const port = await connect(page)
  const check = (source: string) => run(port, {
    ...base, language: 'python', source, runId: 'probe', entry: 'solve', codecs: { params: [], returns: 'json' },
    limits: { ...limits, executionMs: 500 }, cases: [{ caseId: 'probe', args: [] }],
  })
  expect((await check('def solve()')).end).toMatchObject({ kind: 'compileFailed', diagnostics: [{ line: 1 }] })
  expect((await check('def solve():\n    print(42)\n    return 1/0')).reports[0]).toMatchObject({
    outcome: 'threw', stdout: '42\n', error: expect.stringContaining('Line 3'),
  })
  expect((await check('def solve():\n    while True: pass')).reports[0]?.outcome).toBe('timeout')
  expect((await check('def solve(): return 7')).reports[0]).toMatchObject({ outcome: 'returned', value: 7 })
})

test('every algorithm has a passing Java reference under the deployed CSP', async ({ page }) => {
  test.setTimeout(600000)
  const port = await connect(page)
  const { challenges } = await loadAll(resolve('challenges'))
  for (const { meta, cases, references } of challenges) {
    if (meta.track !== 'algorithms') continue
    expect(meta.languages, meta.id).toContain('java')
    const { reports, end } = await run(port, {
      ...base, ...runShape(meta), language: 'java', runId: meta.id, source: references.java!,
      java: { harness: javaHarness(meta) }, cases: cases.map(c => ({ caseId: c.id, args: c.args })),
    })
    expect.soft(end, meta.id + ' ' + JSON.stringify(end)).toMatchObject({ kind: 'runComplete' })
    if (end.kind !== 'runComplete') continue
    const result = judgeSuite(meta, cases, reports)
    const first = result.cases.find(c => c.verdict !== 'passed')
    expect.soft(result.score, [meta.id, first?.caseId, first?.verdict, first?.detail].join(' ')).toBe(100)
  }
})

test('Java reports compile errors, exceptions, output and timeouts, then restarts', async ({ page }) => {
  test.setTimeout(120000)
  const port = await connect(page)
  const { challenges } = await loadAll(resolve('challenges'))
  const { meta, cases } = challenges.find(c => c.meta.id === 'pair-sum')!
  const check = (body: string, executionMs = 5000) => run(port, {
    ...base, ...runShape(meta), language: 'java', runId: 'probe', java: { harness: javaHarness(meta) },
    source: 'import java.util.*;\n\nclass Solution {\n    public int[] pairSum(int[] numbers, int target) {\n' + body + '\n    }\n}',
    limits: { ...limits, executionMs }, cases: [{ caseId: cases[0]!.id, args: cases[0]!.args }],
  })
  expect((await check('        return new int[] {0, 1}')).end).toMatchObject({ kind: 'compileFailed', diagnostics: [{ line: 5 }] })
  expect((await check('        System.out.println(42);\n        throw new IllegalStateException("nope");')).reports[0]).toMatchObject({
    outcome: 'threw', stdout: '42\n', error: expect.stringContaining('IllegalStateException: nope'),
  })
  expect((await check('        while (true) {}')).end).toMatchObject({ kind: 'compileFailed', diagnostics: [{ message: expect.stringContaining('while (true)') }] })
  const spin = await check('        int i = 0;\n        while (numbers.length >= 0) i++;\n        return new int[] {i, 0};', 1000)
  expect(spin.reports[0]?.outcome, JSON.stringify(spin)).toBe('timeout')
  expect((await check('        return new int[] {0, 1};')).reports[0]).toMatchObject({ outcome: 'returned', value: [0, 1] })
})

test('a warm request loads Java before the first run, so the run only compiles and tests', async ({ page }) => {
  test.setTimeout(120000)
  const port = await connect(page)
  const { challenges } = await loadAll(resolve('challenges'))
  const { meta, cases, references } = challenges.find(c => c.meta.id === 'pair-sum')!
  await port.evaluate((channel, message) => channel.postMessage(message), { kind: 'warm', protocolVersion: PROTOCOL_VERSION, language: 'java' })
  // Give the compiler time to load before Run tests, as a learner reading the problem would.
  await page.waitForTimeout(20000)
  const stages = await port.evaluate((channel, message) => new Promise<unknown[]>(resolve => {
    const seen: unknown[] = []
    channel.onmessage = ({ data }) => {
      if (data.kind === 'runStage') seen.push(data.stage)
      else if (data.kind !== 'caseResult') resolve([...seen, data.kind])
    }
    channel.postMessage(message)
  }), {
    ...base, ...runShape(meta), language: 'java', runId: 'warm', source: references.java!,
    java: { harness: javaHarness(meta) }, cases: cases.map(c => ({ caseId: c.id, args: c.args })),
  } as ExecuteRequest)
  expect(stages).toEqual(['compiling', 'testing', 'runComplete'])
})
