// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { entry, testRouter } from '../test/harness.ts'
import type { PathProgress } from '../content/paths.ts'
import PathCard from './PathCard.vue'

const path = {
  id: 'ef-core',
  title: 'EF Core queries',
  summary: 'Practise the queries you write at work.',
  language: 'csharp' as const,
  steps: [
    { skill: 'Filter and sort', challenge: 'filter' },
    { skill: 'Join', challenge: 'join' },
    { skill: 'Build a report', challenge: 'report' },
  ],
}
const steps = [entry('filter', 'Customers in London'), entry('join', 'Paid order lines'), entry('report', 'Customer spending report')]

function progress(solved: boolean[]): PathProgress {
  const s = steps.map((e, i) => ({ skill: path.steps[i]!.skill, entry: e, solved: solved[i]! }))
  return { path, steps: s, solved: solved.filter(Boolean).length, next: s.find((x) => !x.solved) ?? null }
}

async function mountCard(solved: boolean[]) {
  const router = await testRouter()
  return mount(PathCard, { props: { progress: progress(solved) }, global: { plugins: [router] } })
}

describe('guided path card', () => {
  it('lists each step with its skill and challenge, linked in the path language', async () => {
    const w = await mountCard([false, false, false])
    expect(w.get('h2').text()).toBe('EF Core queries')
    expect(w.text()).toContain('Guided path C#')
    expect(w.findAll('.step').map((s) => [s.get('.skill').text(), s.get('.title').text(), s.attributes('href')])).toEqual([
      ['Filter and sort', 'Customers in London', '/solve/filter/csharp'],
      ['Join', 'Paid order lines', '/solve/join/csharp'],
      ['Build a report', 'Customer spending report', '/solve/report/csharp'],
    ])
  })

  it('starts at step one', async () => {
    const w = await mountCard([false, false, false])
    const go = w.get('[data-testid=path-continue]')
    expect(go.text()).toBe('Start: Customers in London →')
    expect(go.attributes('href')).toBe('/solve/filter/csharp')
    expect(w.get('[data-testid=path-count]').text()).toBe('0 of 3 solved')
  })

  it('continues at the first unsolved step and ticks the solved ones', async () => {
    const w = await mountCard([true, false, true])
    expect(w.get('[data-testid=path-continue]').text()).toBe('Continue: Paid order lines →')
    expect(w.get('[data-testid=path-continue]').attributes('href')).toBe('/solve/join/csharp')
    expect(w.get('[data-testid=path-count]').text()).toBe('2 of 3 solved')
    expect(w.get('[data-testid=path-step-filter]').attributes('data-solved')).toBe('true')
    expect(w.get('[data-testid=path-step-filter]').text()).toContain('solved')
    expect(w.get('[data-testid=path-step-join]').attributes('data-next')).toBe('true')
  })

  it('offers the final challenge again once every step is solved', async () => {
    const w = await mountCard([true, true, true])
    expect(w.get('[data-testid=path-continue]').text()).toBe('Review the final challenge →')
    expect(w.get('[data-testid=path-continue]').attributes('href')).toBe('/solve/report/csharp')
    expect(w.get('[data-testid=path-count]').text()).toBe('3 of 3 solved')
  })
})
