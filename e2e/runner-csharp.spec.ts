/**
 * C# through the real runner: .NET (WebAssembly) + Roslyn in the runner's
 * worker. Needs the runner built with `npm run build:dotnet` first (CI does;
 * the agent workspace can't). CI sets REQUIRE_CSHARP=1 so a missing build fails.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { convertStyle, csharpHarness, csharpNeedsEfCore, csharpSolution, judgeSuite, runShape, type CaseReport } from '@practice/judge'
import { loadAll } from '../packages/content/src/load.ts'
import { RUNNER } from './origins.ts'
import { expect, test } from './fixtures.ts'

const built = existsSync('apps/runner/dist/dotnet/_framework/dotnet.js')
const { challenges } = await loadAll(resolve('challenges'))

test.describe('C# in the browser runner', () => {
  test.skip(!built && !process.env.REQUIRE_CSHARP, 'Runner built without .NET (run npm run build:dotnet with the .NET 11 SDK).')

  test('the build includes the C# runtime', () => {
    expect(built, 'apps/runner/dist/dotnet/_framework/dotnet.js').toBe(true)
  })

  const logs: string[] = []
  test.beforeEach(({ page }) => {
    logs.length = 0
    page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`))
    page.on('crash', () => logs.push('PAGE CRASHED'))
    page.on('framedetached', (f) => logs.push(`frame detached: ${f.url()}`))
  })
  test.afterEach(({ browserName: _browser }, info) => {
    if (info.status !== info.expectedStatus) console.log(`Browser log for "${info.title}":\n${logs.join('\n')}`)
  })

  async function connect(page: Page) {
    await page.goto('/')
    await page.evaluate(async (runnerUrl) => {
      const origin = new URL(runnerUrl).origin
      const frame = document.createElement('iframe')
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin')
      frame.src = runnerUrl
      const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }))
      document.body.appendChild(frame)
      await loaded
      const channel = new MessageChannel()
      const ready = new Promise((r) => (channel.port1.onmessage = r))
      frame.contentWindow!.postMessage({ kind: 'hello', protocolVersion: 1, sessionId: 'cs' }, origin, [channel.port2])
      await ready
      ;(window as unknown as { __run: (r: unknown) => Promise<unknown[]> }).__run = (request) =>
        new Promise((resolve) => {
          const events: unknown[] = []
          setTimeout(() => resolve([...events, { kind: 'no-answer-in-120s' }]), 120_000)
          channel.port1.onmessage = (e) => {
            events.push(e.data)
            if (['runComplete', 'cancelled', 'runFailed', 'compileFailed'].includes(e.data?.kind)) resolve(events)
          }
          channel.port1.postMessage(request)
        })
      ;(window as unknown as { __post: (m: unknown) => void }).__post = (message) => channel.port1.postMessage(message)
    }, `${RUNNER}/`)
  }

  const run = (page: Page, request: unknown) =>
    page.evaluate((r) => (window as unknown as { __run: (r: unknown) => Promise<unknown[]> }).__run(r), request) as Promise<
      ({ kind: string } & Record<string, unknown>)[]
    >

  function request(id: string, source: string, runId: string) {
    const challenge = challenges.find((c) => c.meta.id === id)!
    const wrapped = csharpSolution(source)
    const efCore = csharpNeedsEfCore(challenge.meta)
    return {
      challenge,
      message: {
        kind: 'execute',
        protocolVersion: 1,
        runId,
        language: 'csharp',
        source: wrapped.text,
        ...runShape(challenge.meta),
        cases: challenge.cases.map((c) => ({ caseId: c.id, args: c.args })),
        limits: { executionMs: efCore ? 15_000 : 5_000, outputBytes: 65536, memoryBytes: 64 * 1024 * 1024 },
        csharp: { harness: csharpHarness(challenge.meta), lineOffset: wrapped.lineOffset, ...(efCore ? { efCore: true } : {}) },
      },
    }
  }

  test('every C# reference scores 100', async ({ page }) => {
    test.setTimeout(5 * 60_000)
    await connect(page)
    const failures: string[] = []
    let n = 0
    for (const challenge of challenges) {
      if (!challenge.references.csharp) continue
      const { message } = request(challenge.meta.id, challenge.references.csharp, `cs-${n++}`)
      const events = await run(page, message)
      const end = events.at(-1)!
      if (end.kind !== 'runComplete') {
        failures.push(`${challenge.meta.id}: ${JSON.stringify(end).slice(0, 400)}`)
        continue
      }
      if (events.some((e) => e.kind === 'compileWarnings')) failures.push(`${challenge.meta.id}: warned about its own reference`)
      const reports = events.filter((e) => e.kind === 'caseResult') as unknown as CaseReport[]
      const result = judgeSuite(challenge.meta, challenge.cases, reports)
      if (result.score !== 100) {
        const first = result.cases.find((c) => c.verdict !== 'passed')
        failures.push(`${challenge.meta.id}: ${result.passed}/${result.total}, ${first?.caseId}: ${first?.verdict} ${first?.detail ?? ''}`)
      }
    }
    expect(failures).toEqual([])
    expect(n).toBeGreaterThan(0)
  })

  test('compile errors point at the learner’s own line', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    const source = 'public int[] PairSum(int[] numbers, int target)\n{\n    int total = "ten";\n    return new int[0];\n}'
    const events = await run(page, request('pair-sum', source, 'cs-error').message)
    const end = events.at(-1)!
    expect(end.kind).toBe('compileFailed')
    const diagnostics = end.diagnostics as { line: number; message: string }[]
    expect(diagnostics[0]).toMatchObject({ line: 3 })
    expect(diagnostics[0]!.message).toContain('CS0029')
  })

  test('warns about collections compared by reference, and nothing else', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    // Lines marked // warns must be the only ones reported.
    const source = `using System;
using System.Collections.Generic;
using System.Collections.Immutable;
using System.Linq;

class Bag { public static bool operator ==(Bag a, Bag b) => true; public static bool operator !=(Bag a, Bag b) => false; public override bool Equals(object o) => true; public override int GetHashCode() => 0; }

public int[] PairSum(int[] numbers, int target)
{
    List<char> a = ['a'], b = ['a'];
    int[]? none = null;
    HashSet<int> seen = [1], other = [1];
    List<int[]> nested = [], nested2 = [];
    var flags = new[] {
        a == b, // warns SequenceEqual
        numbers != none, // warns SequenceEqual
        a.Where(c => c > 'a') == b, // warns SequenceEqual
        seen == other, // warns SetEquals
        nested == nested2, // warns
        a == null, null != numbers, a == default, a is null,
        "x" == "y", a.Count == b.Count, a[0] == b[0],
        new ListNode(1) == new ListNode(1), (object)a == b, ReferenceEquals(a, b),
        new Bag() == new Bag(), numbers.ToImmutableArray() == numbers.ToImmutableArray(),
        a.SequenceEqual(b), seen.SetEquals(other),
    };
    return [];
}`
    const events = await run(page, request('pair-sum', source, 'cs-warnings').message)
    expect(events.at(-1)!.kind, JSON.stringify(events.at(-1))).toBe('runComplete')
    const found = events.find((e) => e.kind === 'compileWarnings')!.diagnostics as { line: number; message: string }[]
    const advice = (text: string) => /SequenceEqual|SetEquals/.exec(text)?.[0] ?? null
    const wanted = source.split('\n').flatMap((text, i) => (text.includes('// warns') ? [[i + 1, advice(text.split('// warns')[1]!)]] : []))
    expect(found.map((d) => [d.line, advice(d.message)])).toEqual(wanted)
    expect(found[0]!.message).toBe('== on List<char> checks whether both sides are the same object, not whether their contents match. To compare contents, use SequenceEqual (it needs using System.Linq).')
  })

  test('nothing is imported implicitly, and the learner’s usings compile with lines intact', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    const body = 'public int[] PairSum(int[] numbers, int target)\n{\n    var seen = new List<int>(numbers);\n    return seen.Where(n => n > target).ToArray();\n}'
    const missing = await run(page, request('pair-sum', body, 'cs-no-usings').message)
    expect(missing.at(-1)!.kind).toBe('compileFailed')
    expect((missing.at(-1)!.diagnostics as { line: number; message: string }[])[0]).toMatchObject({ line: 3, message: expect.stringContaining('CS0246') })

    const withUsings = `using System.Collections.Generic;\n// LINQ\nusing System.Linq; // Where\n\n${body.replace('ToArray()', 'ToArray() + 1')}`
    const error = await run(page, request('pair-sum', withUsings, 'cs-usings').message)
    expect(error.at(-1)!.kind).toBe('compileFailed')
    expect((error.at(-1)!.diagnostics as { line: number }[])[0]).toMatchObject({ line: 8 })
  })

  test('console output and exceptions are reported per case', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    const source =
      'using System;\n\npublic int[] PairSum(int[] numbers, int target)\n{\n    Console.WriteLine($"n={numbers.Length}");\n    if (numbers.Length == 0) throw new InvalidOperationException("empty");\n    return new int[0];\n}'
    const events = await run(page, request('pair-sum', source, 'cs-console').message)
    const results = events.filter((e) => e.kind === 'caseResult')
    expect(results.some((r) => String(r.stdout).includes('n='))).toBe(true)
    expect(results.some((r) => r.outcome === 'threw' && String(r.error).includes('InvalidOperationException: empty'))).toBe(true)
  })

  test('the C# worker stays warm between runs', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    const reference = challenges.find((c) => c.meta.id === 'pair-sum')!.references.csharp!
    for (const runId of ['cs-warm-1', 'cs-warm-2']) {
      const events = await run(page, request('pair-sum', reference, runId).message)
      expect(events.at(-1)!.kind).toBe('runComplete')
    }
    expect(logs.filter((l) => l.includes('[cs-worker] loading .NET'))).toHaveLength(1)
    expect(logs.filter((l) => l.includes('[cs-worker] reusing the loaded .NET'))).toHaveLength(1)
  })

  test('a warm request loads .NET before the first run, and a run that arrives mid-load joins it', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    const post = (message: unknown) => page.evaluate((m) => (window as unknown as { __post: (m: unknown) => void }).__post(m), message)
    const stages = (events: { kind: string; stage?: unknown }[]) => events.filter((e) => e.kind === 'runStage').map((e) => e.stage)
    const warm = (run: ReturnType<typeof request>['message']) =>
      post({ kind: 'warm', protocolVersion: 1, language: 'csharp', csharp: { ...run.csharp, source: run.source } })

    // Straight after the warm request: the run waits for the same load and shows its stages.
    const pairSum = request('pair-sum', challenges.find((c) => c.meta.id === 'pair-sum')!.references.csharp!, 'cs-join').message
    await warm(pairSum)
    const joined = await run(page, pairSum)
    expect(joined.at(-1)!.kind).toBe('runComplete')
    expect(stages(joined)).toEqual(['runtime', 'references', 'compiling', 'testing'])
    expect(logs.filter((l) => l.includes('[cs-worker] joining the .NET load'))).toHaveLength(1)

    // A query lab's warm request adds EF Core to the warm worker, so its first run only compiles.
    const lab = request('highest-spending-customers', challenges.find((c) => c.meta.id === 'highest-spending-customers')!.references.csharp!, 'cs-lab').message
    expect(lab.csharp.efCore).toBe(true)
    await warm(lab)
    await expect.poll(() => logs.filter((l) => l.includes('[cs-worker] .NET is warm')).length, { timeout: 120_000 }).toBe(2)
    const warmed = await run(page, lab)
    expect(warmed.at(-1)!.kind).toBe('runComplete')
    expect(stages(warmed)).toEqual(['compiling', 'testing'])
    expect(logs.filter((l) => l.includes('[cs-worker] loading .NET'))).toHaveLength(0)
  })

  test('an expression-bodied method (the "=> lambda" style) runs like a block-bodied one', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    const block = 'using System.Linq;\n\npublic bool HasDuplicate(int[] numbers)\n{\n    return numbers.Distinct().Count() != numbers.Length;\n}\n'
    const arrow = convertStyle(block, 'csharp', 'hasDuplicate', 'arrow')!
    expect(arrow).toContain('public bool HasDuplicate(int[] numbers) =>')
    const { challenge, message } = request('duplicate-detector', arrow, 'cs-arrow')
    const events = await run(page, message)
    expect(events.at(-1)!.kind).toBe('runComplete')
    const result = judgeSuite(challenge.meta, challenge.cases, events.filter((e) => e.kind === 'caseResult') as unknown as CaseReport[])
    expect(result.score).toBe(100)
  })

  test('EF Core runs a learner query against SQLite in the browser', async ({ page }) => {
    test.setTimeout(3 * 60_000)
    await connect(page)
    const harness = readFileSync('e2e/fixtures/efcore/harness.cs', 'utf8')
    const lab = async (body: string, runId: string) => {
      const wrapped = csharpSolution(`using System.Linq;\nusing Microsoft.EntityFrameworkCore;\n\npublic IQueryable<CustomerSpend> Solve(ShopContext db) =>\n${body};`)
      const events = await run(page, {
        kind: 'execute',
        protocolVersion: 1,
        runId,
        language: 'csharp',
        source: wrapped.text,
        entry: 'solve',
        cases: [{ caseId: 'a', args: [] }],
        limits: { executionMs: 30_000, outputBytes: 65536, memoryBytes: 64 * 1024 * 1024 },
        codecs: { params: [], returns: 'json' },
        csharp: { harness, lineOffset: wrapped.lineOffset, efCore: true },
      })
      expect(events.at(-1)!.kind, JSON.stringify(events.at(-1))).toBe('runComplete')
      const stages = events.filter((event) => event.kind === 'runStage').map((event) => event.stage)
      // Only a cold query run needs the runtime and both sets of libraries.
      expect(stages).toEqual(runId === 'ef-good'
        ? ['runtime', 'references', 'ef-core', 'compiling', 'testing']
        : ['compiling', 'testing'])
      return events.find((e) => e.kind === 'caseResult')!
    }

    // Translated to one SELECT, with the tie on 1,200 broken by customer ID.
    const good = await lab(
      'db.Orders.Where(o => o.Status == "Paid").GroupBy(o => o.CustomerId)' +
        '.Select(g => new CustomerSpend { CustomerId = g.Key, TotalPence = g.Sum(o => o.TotalPence) })' +
        '.OrderByDescending(x => x.TotalPence).ThenBy(x => x.CustomerId).Take(3)',
      'ef-good',
    )
    expect(good.outcome, String(good.error)).toBe('returned')
    const value = good.value as { rows: number[][]; provider: string; commands: string[] }
    expect(value.rows).toEqual([
      [1, 1200],
      [2, 1200],
    ])
    expect(value.provider).toBe('EntityQueryProvider')
    expect(value.commands).toHaveLength(1)
    expect(value.commands[0]).toMatch(/GROUP BY[\s\S]*LIMIT/)

    // Loading the table first gives the right rows, but the grader can see it.
    const early = await lab(
      'db.Orders.ToList().Where(o => o.Status == "Paid").GroupBy(o => o.CustomerId)' +
        '.Select(g => new CustomerSpend { CustomerId = g.Key, TotalPence = g.Sum(o => o.TotalPence) })' +
        '.OrderByDescending(x => x.TotalPence).ThenBy(x => x.CustomerId).Take(3).AsQueryable()',
      'ef-early',
    )
    expect((early.value as { provider: string }).provider).toBe('EnumerableQuery`1')

    // The connection is read-only once seeded.
    const write = await lab('db.Orders.ExecuteDelete() > 0 ? db.Customers.Select(c => new CustomerSpend()) : null!', 'ef-write')
    expect(write.outcome).toBe('threw')
    expect(String(write.error)).toContain('readonly database')
  })
})
