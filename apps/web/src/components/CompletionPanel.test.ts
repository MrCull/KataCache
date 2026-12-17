// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { entry, testRouter } from '../test/harness.ts'
import CompletionPanel from './CompletionPanel.vue'

const completion = { activeMs: 125_000, runs: 3, firstPass: true, personalBest: true, fastestMs: 125_000, repeat: false, hintUsed: true, solutionRevealed: false }

describe('solved panel', () => {
  it('offers the next challenge, the other languages and the reference', async () => {
    const router = await testRouter('/solve/pair-sum/javascript')
    const w = mount(CompletionPanel, {
      props: {
        completion,
        language: 'javascript',
        languageName: 'JavaScript',
        next: entry('tree-depth', 'Tree depth'),
        challengeId: 'pair-sum',
        otherLanguages: ['csharp', 'typescript'],
      },
      global: { plugins: [router] },
    })
    expect(w.text()).toContain('Challenge solved!')
    expect(w.get('[data-testid=tag-hint]').text()).toBe('Hint used')
    expect(w.find('[data-testid=tag-solution]').exists()).toBe(false)
    expect(w.get('[data-testid=solve-time]').text()).toBe('2 min 5 s')
    expect(w.get('[data-testid=next-challenge]').attributes('href')).toBe('/solve/tree-depth/javascript')
    expect(w.get('[data-testid=try-csharp]').text()).toBe('Try it in C#')
    expect(w.get('[data-testid=try-csharp]').attributes('href')).toBe('/solve/pair-sum/csharp')
    expect(w.get('[data-testid=try-typescript]').attributes('href')).toBe('/solve/pair-sum/typescript')

    await w.get('[data-testid=compare-reference]').trigger('click')
    expect(w.emitted('compare')).toHaveLength(1)
  })

  it("says Solved again, with the first solve's stats, when the code was already solved", async () => {
    const router = await testRouter('/solve/pair-sum/javascript')
    const w = mount(CompletionPanel, {
      props: { completion: { ...completion, repeat: true }, language: 'javascript', languageName: 'JavaScript', next: null, challengeId: 'pair-sum', otherLanguages: [] },
      global: { plugins: [router] },
    })
    expect(w.text()).toContain('Solved again')
    expect(w.text()).toContain('These are your stats from when you first solved it.')
  })

  it('continues a guided path at its next unsolved step, and says when the path is finished', async () => {
    const router = await testRouter('/solve/filter/csharp')
    const props = { completion, language: 'csharp', languageName: 'C#', next: entry('pair-sum', 'Pair sum'), challengeId: 'filter', otherLanguages: [] }
    const onPath = mount(CompletionPanel, {
      props: { ...props, path: { title: 'EF Core queries', next: entry('join', 'Paid order lines') } },
      global: { plugins: [router] },
    })
    expect(onPath.get('[data-testid=next-challenge]').text()).toBe('Continue EF Core queries: Paid order lines →')
    expect(onPath.get('[data-testid=next-challenge]').attributes('href')).toBe('/solve/join/csharp')

    const finished = mount(CompletionPanel, { props: { ...props, path: { title: 'EF Core queries', next: null } }, global: { plugins: [router] } })
    expect(finished.get('[data-testid=path-finished]').text()).toBe("You've finished every step of EF Core queries.")
    expect(finished.get('[data-testid=next-challenge]').text()).toBe('Back to challenges')
  })
})
