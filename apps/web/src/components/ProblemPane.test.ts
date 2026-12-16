// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { ChallengePack } from '../content/catalogue.ts'
import { realChallenge } from '../test/harness.ts'
import ProblemPane from './ProblemPane.vue'

const pack = {
  format: 1,
  meta: {
    schemaVersion: 1,
    id: 'pair-sum',
    revision: 1,
    track: 'algorithms',
    title: 'Pair sum',
    summary: '',
    aliases: [],
    difficulty: 'easy',
    topics: ['arrays'],
    languages: ['javascript', 'csharp'],
    entry: { kind: 'function', name: 'pairSum', parameters: [{ name: 'numbers', type: 'int32[]' }], returns: 'int32[]' },
    comparison: { kind: 'exact' },
    provenance: { kind: 'original', licence: 'MIT' },
  },
  problem: '# Pair sum\n\nFind two positions.',
  hints: ['Try every pair.', 'Remember what you have seen.', 'Use a map.'],
  explanation: 'One pass with a map.',
  references: { javascript: 'export function pairSum() { return [] }' },
  cases: [{ id: 'ex1', group: 'example', args: [[1, 2]], expected: [0, 1] }],
  starters: { javascript: '', csharp: '', typescript: '' },
} as unknown as ChallengePack

function mountPane(solved = false, language: 'javascript' | 'csharp' = 'javascript') {
  return mount(ProblemPane, { props: { pack, language, solved } })
}
const visiblePanel = (w: ReturnType<typeof mountPane>) => w.findAll('[role=tabpanel]').find((p) => (p.element as HTMLElement).style.display !== 'none')!

describe('problem pane', () => {
  it('keeps an example on the question and opens the full query schema with one click', async () => {
    const { pack: lab } = await realChallenge('query-labs', 'customers-in-london')
    const w = mount(ProblemPane, { props: { pack: lab, language: 'csharp', solved: false } })
    expect(w.get('#ppanel-description').text()).toContain('Ada')
    expect(w.get('#ppanel-description').find('[data-testid=schema]').exists()).toBe(false)
    await w.get('#ptab-data').trigger('click')
    expect(w.get('#ptab-data').attributes('aria-selected')).toBe('true')
    expect(w.get('#ppanel-data [data-testid=schema]').text()).toContain('db.Customers')
    await w.get('#ptab-data').trigger('keydown', { key: 'ArrowRight' })
    expect(w.get('#ptab-hints').attributes('aria-selected')).toBe('true')
  })

  it('opens on the description, with the examples', () => {
    const w = mountPane()
    expect(w.findAll('[role=tab]').map((t) => t.text())).toEqual(['Description', 'Hints', 'Solutions'])
    expect(w.get('[role=tab][aria-selected=true]').text()).toBe('Description')
    expect(visiblePanel(w).text()).toContain('Find two positions.')
    expect(visiblePanel(w).text()).toContain('pairSum([1,2]) → [0,1]')
    expect(visiblePanel(w).text()).not.toContain('# Pair sum')
  })

  it('moves between tabs with the arrow keys', async () => {
    const w = mountPane()
    await w.get('[data-testid=ptab-description]').trigger('keydown', { key: 'ArrowLeft' })
    expect(w.get('[role=tab][aria-selected=true]').text()).toBe('Solutions')
  })

  it('reveals hints one at a time, says what a hint costs, and reports each one', async () => {
    const w = mountPane()
    await w.get('[data-testid=ptab-hints]').trigger('click')
    expect(visiblePanel(w).text()).toContain('"Hint used" tag')
    expect(visiblePanel(w).text()).toContain('never changes your score')

    await w.get('[data-testid=next-hint]').trigger('click')
    expect(w.findAll('[data-testid=hints] li').map((li) => li.text())).toEqual(['Try every pair.'])
    // Seen as "Hints 1/3"; heard as "Hints, 1 of 3 revealed".
    const tab = w.get('[data-testid=ptab-hints]')
    expect(tab.get('.count').text()).toBe('1/3')
    expect(tab.get('.count').attributes('aria-hidden')).toBe('true')
    expect(tab.get('.visually-hidden').text()).toBe(', 1 of 3 revealed')

    await w.get('[data-testid=next-hint]').trigger('click')
    await w.get('[data-testid=next-hint]').trigger('click')
    expect(w.findAll('[data-testid=hints] li')).toHaveLength(3)
    expect(w.find('[data-testid=next-hint]').exists()).toBe(false)
    expect(w.emitted('hint')).toHaveLength(3)
  })

  it('hides the solution behind "Are you sure?", and "Not yet" backs out', async () => {
    const w = mountPane()
    await w.get('[data-testid=ptab-solutions]').trigger('click')
    expect(w.find('[data-testid=reference]').exists()).toBe(false)

    await w.get('[data-testid=show-solution]').trigger('click')
    expect(visiblePanel(w).text()).toContain('Are you sure?')
    expect(visiblePanel(w).text()).toContain('"Solution revealed" tag')
    await w.findAll('button').find((b) => b.text() === 'Not yet')!.trigger('click')
    expect(w.find('[data-testid=show-solution]').exists()).toBe(true)
    expect(w.emitted('reveal')).toBeUndefined()

    await w.get('[data-testid=show-solution]').trigger('click')
    await w.get('[data-testid=reveal-solution]').trigger('click')
    expect(w.get('[data-testid=reference]').text()).toBe('export function pairSum() { return [] }')
    expect(visiblePanel(w).text()).toContain('One pass with a map.')
    expect(w.emitted('reveal')).toHaveLength(1)
  })

  it('tells a learner who has solved it that revealing adds no tag', async () => {
    const w = mountPane(true)
    await w.get('[data-testid=ptab-solutions]').trigger('click')
    await w.get('[data-testid=show-solution]').trigger('click')
    expect(visiblePanel(w).text()).toContain('adds no tag')
  })

  it('says when there is no reference in this language', async () => {
    const w = mountPane(false, 'csharp')
    ;(w.vm as unknown as { showSolution(): void }).showSolution()
    await w.vm.$nextTick()
    expect(visiblePanel(w).text()).toContain("There's no reference in C# yet.")
  })

  it('shows a class challenge\'s examples as tables of calls', () => {
    const entry = {
      kind: 'class',
      name: 'Counter',
      constructor: [],
      methods: [{ name: 'increment', parameters: [], returns: 'int32' }],
    }
    const cases = [{ id: 'ex1', group: 'example', args: [[], [['increment'], ['increment']]], expected: [1, 2] }]
    const classPack = { ...pack, meta: { ...pack.meta, entry }, cases } as unknown as ChallengePack
    const w = mount(ProblemPane, { props: { pack: classPack, language: 'csharp', solved: false } })
    expect(w.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))).toEqual([
      ['', 'new Counter()', ''],
      ['1', 'Increment()', '1'],
      ['2', 'Increment()', '2'],
    ])
  })
})

