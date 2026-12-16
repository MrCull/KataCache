// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { CaseVerdict } from '@practice/judge'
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

  it('says C# is loading on its first run, and only then', () => {
    const status = (coldStart: boolean) => mount(ResultsPanel, { props: { ...props, state: { kind: 'compiling', coldStart } } }).get('[role=status]').text()
    expect(status(true)).toBe('Loading C# for the first run… This takes a few seconds.')
    expect(status(false)).toBe('Checking your code…')
  })

  it('shows the untouched starter results without a score', () => {
    const cases = [verdict('basic', false)]
    const w = mount(ResultsPanel, { props: { ...props, state: { kind: 'complete', result: { passed: 0, total: 1, score: 0, cases }, unscored: true } } })
    expect(w.get('[data-testid=run-summary]').text().replace(/\s+/g, ' ')).toBe('✗ Passed 0 of 1 tests')
    expect(w.get('[data-testid=starter-unscored]').text()).toBe("This is the starter code, so this run wasn't scored. Write your solution and run again.")
  })
})
