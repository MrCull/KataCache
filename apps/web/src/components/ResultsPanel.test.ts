// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { CaseVerdict } from '@practice/judge'
import { realChallenge } from '../test/harness.ts'
import ResultsPanel from './ResultsPanel.vue'

const verdict = (caseId: string, passed: boolean): CaseVerdict => ({
  caseId,
  verdict: passed ? 'passed' : 'wrong-answer',
  args: [[1, 2], 3],
  expected: [0, 1],
  actual: passed ? [0, 1] : [],
  stdout: '',
  durationMs: 1,
})

describe('results', () => {
  it('lists the examples apart from the other tests, scores every run and opens the first failure', () => {
    // The pack lists a hidden case first: the examples still come first.
    const cases = [verdict('duplicates', false), verdict('basic', true), verdict('tie', false)]
    const w = mount(ResultsPanel, {
      props: {
        state: { kind: 'complete', result: { passed: 1, total: 3, score: 33, cases }, best: 50 },
        parameters: [
          { name: 'nums', type: 'int[]' },
          { name: 'target', type: 'int' },
        ],
        stale: false,
        source: '',
        banned: [],
        examples: ['basic', 'tie'],
      },
    })
    expect(w.get('[data-testid=run-summary]').text().replace(/\s+/g, ' ')).toBe('✗ Passed 1 of 3 tests · Score 33 · Your best 50')
    expect(w.findAll('h3').map((h) => h.text())).toEqual(['Examples', 'More tests'])
    expect(w.findAll('li').map((li) => li.attributes('data-testid'))).toEqual(['case-basic', 'case-tie', 'case-duplicates'])
    expect(w.findAll('details').map((d) => d.attributes('open') !== undefined)).toEqual([false, true, false])
  })

  const props = { parameters: [], stale: false, source: '', banned: [], examples: ['basic'] }

  it('says C# is being prepared on its first run, and only then, without promising how long', () => {
    const status = (coldStart: boolean) => mount(ResultsPanel, { props: { ...props, state: { kind: 'compiling', coldStart } } }).get('[role=status]').text()
    expect(status(true)).toBe('Preparing C#…')
    expect(status(false)).toBe('Checking your code…')
  })

  it('leads a failed query lab case with why and the two results, then the SQL, with the dataset closed', async () => {
    const { pack } = await realChallenge('query-labs', 'highest-spending-customers')
    if (pack.meta.entry.kind !== 'query') throw new Error('Not a query lab')
    const tc = pack.cases[0]!
    const failed: CaseVerdict = {
      caseId: tc.id,
      verdict: 'wrong-answer',
      args: tc.args,
      expected: tc.expected,
      actual: [],
      sql: ['SELECT "c"."Id" FROM "Customers" AS "c"'],
      detail: 'Result: the rows differ from the expected rows.',
      stdout: '',
      durationMs: 1,
    }
    const w = mount(ResultsPanel, {
      props: { ...props, query: pack.meta.entry, examples: [tc.id], state: { kind: 'complete', result: { passed: 0, total: 1, score: 0, cases: [failed] } } },
    })
    const html = w.get(`[data-testid=case-${tc.id}]`).html()
    const order = ['class="detail why"', 'data-testid="expected"', 'data-testid="actual"', 'data-testid="sql"', 'data-testid="dataset"'].map((m) => html.indexOf(m))
    expect(order.every((at) => at >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(w.get('[data-testid=sql] pre').text()).toBe('SELECT "c"."Id" FROM "Customers" AS "c"')
    expect(w.get('[data-testid=sql]').attributes('open')).toBeDefined()
    expect(w.get('[data-testid=dataset]').attributes('open')).toBeUndefined()
  })

  it('shows the untouched starter results without a score', () => {
    const cases = [verdict('basic', false)]
    const w = mount(ResultsPanel, { props: { ...props, state: { kind: 'complete', result: { passed: 0, total: 1, score: 0, cases }, unscored: true } } })
    expect(w.get('[data-testid=run-summary]').text().replace(/\s+/g, ' ')).toBe('✗ Passed 0 of 1 tests')
    expect(w.get('[data-testid=starter-unscored]').text()).toBe("This is the starter code, so this run wasn't scored. Write your solution and run again.")
  })
})
