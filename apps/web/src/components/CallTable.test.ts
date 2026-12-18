// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { CaseVerdict, ClassEntry } from '@practice/judge'
import CallTable from './CallTable.vue'
import ResultsPanel from './ResultsPanel.vue'

const entry: ClassEntry = {
  kind: 'class',
  name: 'LruCache',
  constructor: [{ name: 'capacity', type: 'int32' }],
  methods: [
    { name: 'get', parameters: [{ name: 'key', type: 'int32' }], returns: 'int32' },
    { name: 'put', parameters: [{ name: 'key', type: 'int32' }, { name: 'value', type: 'int32' }], returns: 'void' },
  ],
}
const args = [[2], [['put', 1, 10], ['get', 1], ['get', 2]]]
const expected = [null, 10, -1]

const rows = (w: ReturnType<typeof mount>) => w.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))

describe('call table', () => {
  it('lists the constructor and each call with what it should return', () => {
    const w = mount(CallTable, { props: { entry, args, expected } })
    expect(w.findAll('th').map((th) => th.text())).toEqual(['#', 'Call', 'Expected'])
    expect(rows(w)).toEqual([
      ['', 'new LruCache(2)', ''],
      ['1', 'put(1, 10)', ''],
      ['2', 'get(1)', '10'],
      ['3', 'get(2)', '-1'],
    ])
  })

  it('names methods as C# does', () => {
    const w = mount(CallTable, { props: { entry, args, expected, language: 'csharp' } })
    expect(rows(w).map((r) => r[1])).toEqual(['new LruCache(2)', 'Put(1, 10)', 'Get(1)', 'Get(2)'])
  })

  it('names methods and builds the object as Python does', () => {
    const w = mount(CallTable, { props: { entry, args, expected, language: 'python' } })
    expect(rows(w).map((r) => r[1])).toEqual(['LruCache(2)', 'put(1, 10)', 'get(1)', 'get(2)'])
  })

  it('shows your results and marks the call that went wrong', () => {
    const w = mount(CallTable, { props: { entry, args, expected, actual: [null, 10, 20], failedCall: 3 } })
    expect(rows(w).at(-1)).toEqual(['3', 'get(2)', '-1', '20'])
    expect(w.get('[data-testid=failed-call]').text()).toContain('get(2)')
  })

  it('shows where a call threw, and leaves the calls after it empty', () => {
    const w = mount(CallTable, { props: { entry, args, expected, actual: [null], failedCall: 2 } })
    expect(rows(w).slice(2)).toEqual([
      ['2', 'get(1)', '10', 'threw'],
      ['3', 'get(2)', '-1', ''],
    ])
    const ctor = mount(CallTable, { props: { entry, args, expected, actual: [], failedCall: 0 } })
    expect(rows(ctor)[0]).toEqual(['', 'new LruCache(2)', '', 'threw'])
  })

  it('shortens a long case to its start and the rows around the failure, until asked for all', async () => {
    const calls = Array.from({ length: 100 }, (_, i) => ['get', i])
    const w = mount(CallTable, { props: { entry, args: [[2], calls], expected: calls.map(() => -1), actual: calls.map((_, i) => (i === 59 ? 5 : -1)), failedCall: 60 } })
    const numbers = rows(w).map((r) => r[0])
    expect(numbers).toEqual(['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '', '55', '56', '57', '58', '59', '60', '61', ''])
    expect(rows(w)[11]![1]).toBe('⋯ 44 more calls')
    expect(rows(w).at(-1)![1]).toBe('⋯ 39 more calls')
    await w.get('[data-testid=show-all-calls]').trigger('click')
    expect(rows(w)).toHaveLength(101)
  })
})

describe('results for a class challenge', () => {
  it('shows each case as a table of calls, with the detail', () => {
    const c: CaseVerdict = {
      caseId: 'evicts',
      verdict: 'wrong-answer',
      args,
      expected,
      actual: [null, 10, 20],
      failedCall: 3,
      detail: 'Call 3, get(2): expected -1, got 20.',
      stdout: '',
      durationMs: 1,
    }
    const w = mount(ResultsPanel, {
      props: {
        state: { kind: 'complete', result: { passed: 0, total: 1, score: 0, cases: [c] } },
        parameters: [],
        classEntry: entry,
        stale: false,
        source: '',
        banned: [],
        examples: ['evicts'],
      },
    })
    expect(w.find('[data-testid=call-table]').exists()).toBe(true)
    expect(w.get('[data-testid=failed-call]').text()).toContain('20')
    expect(w.get('pre.detail').text()).toBe('Call 3, get(2): expected -1, got 20.')
  })
})
