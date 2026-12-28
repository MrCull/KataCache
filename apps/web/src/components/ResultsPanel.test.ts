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
  it('lists examples first, opens the first failure and can hide passing cases', async () => {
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
    await w.get('input[type=checkbox]').setValue(true)
    expect(w.findAll('li').map((li) => li.attributes('data-testid'))).toEqual(['case-tie', 'case-duplicates'])
    await w.setProps({ state: { kind: 'cancelled' } })
    expect(w.find('input[type=checkbox]').exists()).toBe(false)
  })

  const props = { parameters: [], stale: false, source: '', banned: [], examples: ['basic'] }

  it('shows the current logging example and clears the previous run’s output', async () => {
    const cases = [{ ...verdict('basic', true), stdout: '<b>hello</b>\n' }, { ...verdict('other', false), stdout: 'x\n' }]
    const w = mount(ResultsPanel, {
      props: { ...props, language: 'csharp', state: { kind: 'complete', result: { passed: 1, total: 2, score: 50, cases } } },
    })
    expect(w.get('.console[open] summary').text()).toContain('Console.WriteLine($"total = {total}");')
    expect(w.get('.console pre').text()).toBe('<b>hello</b>')
    // A failed test's heading is marked red, and not by colour alone.
    const headings = w.findAll('.log-lines strong')
    expect(headings.map((h) => [h.text(), h.classes('failed')])).toEqual([['basic', false], ['✗ other (failed)', true]])
    expect(w.find('.console b').exists()).toBe(false)
    await w.setProps({ language: 'python', state: { kind: 'idle' } })
    expect(w.get('.console summary').text()).toContain('If stuck, log values like this: print("total =", total)')
    expect(w.find('.console pre').exists()).toBe(false)
    await w.setProps({ language: 'sql' })
    expect(w.get('.console').text()).toContain('SELECT')
  })

  it('says where a wrong answer differs, and lists C# warnings only beside a failure', async () => {
    const warnings = [{ line: 14, column: 9, message: '== on List<char> checks whether both sides are the same object.' }]
    const failed = { ...verdict('basic', false), detail: 'At index 1, expected 1 but got 2.' }
    const complete = (c: CaseVerdict, passed: number) => ({ kind: 'complete' as const, result: { passed, total: 1, score: passed * 100, cases: [c] }, warnings })
    const w = mount(ResultsPanel, { props: { ...props, language: 'csharp', state: complete(failed, 0) } })
    expect(w.get('[data-testid=difference]').text()).toBe('At index 1, expected 1 but got 2.')
    expect(w.get('[data-testid=compile-warnings]').text()).toContain('Line 14: == on List<char>')
    await w.get('[data-testid=compile-warnings] button').trigger('click')
    expect(w.emitted('reveal')).toEqual([[14, 9]])
    await w.setProps({ state: complete(verdict('basic', true), 1) })
    expect(w.find('[data-testid=compile-warnings]').exists()).toBe(false)
  })

  it('reports runtime milestones, progress and the actual test count', async () => {
    const w = mount(ResultsPanel, { props: { ...props, csharp: true, state: { kind: 'compiling', stage: 'runtime' }, elapsed: 4, progress: 80 } })
    expect(w.get('[role=status]').text()).toBe('Loading C# runtime…')
    expect(w.get('.timer').text()).toBe('80%')
    expect(w.get('.meter .fill').attributes('style')).toContain('width: 80%')
    await w.setProps({ state: { kind: 'compiling', stage: 'compiling' } })
    expect(w.get('[role=status]').text()).toBe('Compiling C#…')
    await w.setProps({ state: { kind: 'running', done: 1, total: 10 } })
    expect(w.get('[role=status]').text()).toBe('Running tests… 1 of 10')
    await w.setProps({ state: { kind: 'cancelled' }, progress: null })
    expect(w.find('.timer').exists()).toBe(false)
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

  it('shows one table on a passing query lab case, and View SQL opens the first failure at its SQL', async () => {
    const { pack } = await realChallenge('query-labs', 'highest-spending-customers')
    if (pack.meta.entry.kind !== 'query') throw new Error('Not a query lab')
    const [a, b] = pack.cases as [(typeof pack.cases)[0], (typeof pack.cases)[0]]
    const base = { stdout: '', durationMs: 1, sql: ['SELECT 1'] }
    const passed: CaseVerdict = { ...base, caseId: a.id, verdict: 'passed', args: a.args, expected: a.expected, actual: a.expected }
    const failed: CaseVerdict = { ...base, caseId: b.id, verdict: 'wrong-answer', args: b.args, expected: b.expected, actual: [], sql: ['SELECT 2'] }
    const w = mount(ResultsPanel, {
      attachTo: document.body,
      props: { ...props, query: pack.meta.entry, examples: [a.id, b.id], state: { kind: 'complete', result: { passed: 1, total: 2, score: 50, cases: [passed, failed] } } },
    })
    const pass = w.get(`[data-testid=case-${a.id}]`)
    expect(pass.get('[data-testid=matches-expected]').text()).toBe('✓ Your result matches expected')
    expect(pass.findAll('[data-testid=expected]')).toHaveLength(0)
    expect(pass.findAll('[data-testid=actual]')).toHaveLength(1)
    expect(w.get(`[data-testid=case-${b.id}]`).findAll('[data-testid=expected], [data-testid=actual]')).toHaveLength(2)

    // Each case has its own SQL link, beside it, even while the case is shut.
    expect(w.get(`[data-testid=sql-${a.id}]`).text()).toBe('SQL')
    const details = (id: string) => w.get(`[data-testid=case-${id}] > details`).element as HTMLDetailsElement
    await w.get(`[data-testid=sql-${a.id}]`).trigger('click')
    expect(details(a.id).open).toBe(true)

    details(b.id).open = false
    await w.get('[data-testid=view-sql]').trigger('click')
    expect(details(b.id).open).toBe(true)
    w.unmount()
  })

  it('shows the untouched starter results without a score', () => {
    const cases = [verdict('basic', false)]
    const w = mount(ResultsPanel, { props: { ...props, state: { kind: 'complete', result: { passed: 0, total: 1, score: 0, cases }, unscored: true } } })
    expect(w.get('[data-testid=run-summary]').text().replace(/\s+/g, ' ')).toBe('✗ Passed 0 of 1 tests')
    expect(w.get('[data-testid=starter-unscored]').text()).toBe("This is the starter code, so this run wasn't scored. Write your solution and run again.")
  })

  it('shows the scaling note only when the run has one', async () => {
    const cases = [verdict('basic', true)]
    const result = { passed: 1, total: 1, score: 100, cases }
    const w = mount(ResultsPanel, { props: { ...props, state: { kind: 'complete', result } } })
    expect(w.find('[data-testid=scaling-note]').exists()).toBe(false)
    const scaling = { goal: 'n' as const, inputGrowth: 8, workGrowth: 64, goalGrowth: 8, power: 2 }
    await w.setProps({ state: { kind: 'complete', result: { ...result, scaling } } })
    expect(w.get('[data-testid=scaling-note]').text().replace(/\s+/g, ' ')).toBe(
      "Scaling. Your solution's work grew about 64× when the input grew 8×, which is how n² grows. The goal is O(n), which allows about 8×. This note doesn't change your score.",
    )
  })

  it('shows the test itself when a challenge is tested by code', async () => {
    const c: CaseVerdict = { ...verdict('two-pauses', false), args: ['save(1)\nreturn log'], expected: [2], actual: ['‹undefined›'] }
    const w = mount(ResultsPanel, {
      props: { ...props, codeTest: 'script', parameters: [{ name: 'test', type: 'code' }], state: { kind: 'complete', result: { passed: 0, total: 1, score: 0, cases: [c] } } },
    })
    expect(w.get('[data-testid=test-code]').text()).toBe('save(1)\nreturn log')
    expect(w.get('[data-testid=actual]').text()).toBe('["‹undefined›"]')
    // A types case shows types as written, and null as what it means.
    const types = { ...c, args: ["MyPick<{ a: 1 }, 'b'>"], expected: null, actual: '{ b: unknown }', detail: 'This should be a compile error, but your type accepts it.' }
    await w.setProps({ codeTest: 'types', state: { kind: 'complete', result: { passed: 0, total: 1, score: 0, cases: [types] } } })
    expect(w.get('[data-testid=expected]').text()).toBe('a compile error')
    expect(w.get('[data-testid=actual]').text()).toBe('{ b: unknown }')
    expect(w.get('[data-testid=difference]').text()).toContain('your type accepts it')
  })
})
