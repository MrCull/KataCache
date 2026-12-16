// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { CaseVerdict, ChallengeMeta } from '@practice/judge'
import { realChallenge } from '../test/harness.ts'
import ReportProblem from './ReportProblem.vue'
import { track } from '../analytics.ts'

vi.mock('../analytics.ts', () => ({ track: vi.fn() }))

let meta: ChallengeMeta
beforeAll(async () => {
  meta = (await realChallenge('algorithms', 'pair-sum')).pack.meta
})

const failing: CaseVerdict = { caseId: 'single', verdict: 'wrong-answer', args: [[3, 3], 6], expected: [0, 1], actual: [0, 0], stdout: '', durationMs: 1 }
const source = 'export function pairSum(numbers, target) { return [0, 0] }'

describe('report a problem', () => {
  afterEach(() => document.body.replaceChildren())

  it('opens a prefilled GitHub issue, with code only when the learner asks', async () => {
    const w = mount(ReportProblem, { props: { meta, language: 'javascript', failing, source }, attachTo: document.body })
    const dialog = w.get('[data-testid=report-dialog]').element as HTMLDialogElement
    expect(dialog.open).toBe(false)

    await w.get('[data-testid=report-problem]').trigger('click')
    expect(dialog.open).toBe(true)
    expect(dialog.textContent).toContain('the failing case, single')
    const href = () => new URL(w.get('[data-testid=report-open]').attributes('href')!)
    const body = () => href().searchParams.get('body')!
    expect(href().origin + href().pathname).toBe('https://github.com/MrCull/KataCache/issues/new')
    expect(body()).toContain('`pair-sum`, revision 1')
    expect(body()).toContain('Language: javascript')
    expect(body()).toContain('Failing case: `single` (wrong-answer)')
    expect(body()).not.toContain('export function pairSum')

    await w.get('[data-testid=report-include-code]').setValue(true)
    expect(body()).toContain('export function pairSum')

    await w.get('[data-testid=report-dialog] button').trigger('click')
    expect(dialog.open).toBe(false)
  })

  it('says when the last run had no failing case, and forgets the code box when reopened', async () => {
    const w = mount(ReportProblem, { props: { meta, language: 'javascript', failing: null, source }, attachTo: document.body })
    await w.get('[data-testid=report-problem]').trigger('click')
    expect(w.text()).toContain('no failing case (none in your last run)')
    await w.get('[data-testid=report-include-code]').setValue(true)
    await w.get('[data-testid=report-dialog] button').trigger('click')
    await w.get('[data-testid=report-problem]').trigger('click')
    expect((w.get('[data-testid=report-include-code]').element as HTMLInputElement).checked).toBe(false)
  })

  it('counts opening and sending a report, without the code itself', async () => {
    vi.mocked(track).mockClear()
    const w = mount(ReportProblem, { props: { meta, language: 'csharp', failing, source }, attachTo: document.body })
    await w.get('[data-testid=report-problem]').trigger('click')
    await w.get('[data-testid=report-include-code]').setValue(true)
    // Exercise the click handler without making the test navigate to GitHub.
    w.get('[data-testid=report-open]').element.addEventListener('click', (event) => event.preventDefault())
    await w.get('[data-testid=report-open]').trigger('click')
    expect(vi.mocked(track).mock.calls).toEqual([
      ['report_problem_open', { challenge_id: 'pair-sum', language: 'csharp' }],
      ['report_problem_sent', { challenge_id: 'pair-sum', language: 'csharp', include_code: true }],
    ])
    expect((w.get('[data-testid=report-dialog]').element as HTMLDialogElement).open).toBe(false)
  })
})
