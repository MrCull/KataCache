import { resolve } from 'node:path'
import { loadAll } from '../packages/content/src/load.ts'
import { judgeSuite, runShape, type CaseReport } from '@practice/judge'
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
