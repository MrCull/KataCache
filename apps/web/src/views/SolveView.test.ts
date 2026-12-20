// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { realChallenge, serveContent, testRouter } from '../test/harness.ts'
import type { GuidedPath } from '../content/paths.ts'

// The runner is a cross-origin sandbox: e2e covers it. Here it never answers.
vi.mock('../runner/session.ts', async (original) => ({
  ...(await original<typeof import('../runner/session.ts')>()),
  runner: () => new Promise(() => {}),
}))

const reference = readFileSync(resolve(process.cwd(), 'challenges/algorithms/pair-sum/reference/solution.ts'), 'utf8')

let content: Awaited<ReturnType<typeof realChallenge>>[]
beforeAll(async () => {
  content = [await realChallenge('algorithms', 'pair-sum')]
})

/** Pretends to be a phone (no fine pointer), so the solve page uses the plain editor. */
function phone() {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse') || q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
}

async function solve(id: string, language: string, pack?: (p: (typeof content)[0]['pack']) => void, paths: GuidedPath[] = []) {
  const served = content.map((c) => ({ entry: c.entry, pack: structuredClone(c.pack) }))
  served.forEach((c) => pack?.(c.pack))
  serveContent(served, paths)
  // A fresh app each time: it caches the catalogue and packs for the session.
  vi.resetModules()
  const { default: SolveView } = await import('./SolveView.vue')
  const router = await testRouter(`/solve/${id}/${language}`)
  const wrapper = mount(SolveView, { props: { id, language }, global: { plugins: [router] }, attachTo: document.body })
  await vi.waitFor(() => expect(wrapper.find('h1').exists()).toBe(true))
  await flushPromises()
  return wrapper
}

describe('solve page', () => {
  afterEach(() => document.body.replaceChildren())

  it('offers the languages a challenge has when the URL names another', async () => {
    phone()
    const w = await solve('pair-sum', 'cobol')
    expect(w.get('[role=alert]').text()).toContain('isn\'t available in “cobol”')
    expect(w.findAll('.lang-link').map((a) => [a.text(), a.attributes('href')])).toEqual([
      ['JavaScript', '/solve/pair-sum/javascript'],
      ['TypeScript', '/solve/pair-sum/typescript'],
      ['Python', '/solve/pair-sum/python'],
      ['C#', '/solve/pair-sum/csharp'],
      ['Java', '/solve/pair-sum/java'],
    ])
  })

  it('saves a pending edit under the original language when switching immediately', async () => {
    phone()
    const w = await solve('pair-sum', 'javascript')
    const editor = () => w.get('[data-testid=plain-editor]').element as HTMLTextAreaElement
    const code = 'export function pairSum() { return [7, 8] }'
    await w.get('[data-testid=plain-editor]').setValue(code)
    await w.setProps({ language: 'typescript' })
    await vi.waitFor(() => expect(editor().value).toContain('numbers: number[]'))
    await w.setProps({ language: 'javascript' })
    await vi.waitFor(() => expect(editor().value).toBe(code))
    w.unmount()
    const { deleteDraft } = await import('../storage/db.ts')
    await deleteDraft(['pair-sum', content[0]!.pack.meta.revision, 'javascript'])
  })

  it('on a phone, Add using writes the using into the plain editor', async () => {
    phone()
    const w = await solve('pair-sum', 'csharp')
    const editor = () => (w.get('[data-testid=plain-editor]').element as HTMLTextAreaElement).value
    await vi.waitFor(() => expect(editor()).toMatch(/^using System;\n\npublic int\[\] PairSum/))
    await w.get('[data-testid=add-using-System\\.Collections\\.Generic]').trigger('click')
    expect(editor()).toMatch(/^using System;\nusing System\.Collections\.Generic;\n\npublic int\[\] PairSum/)
  })

  it('states a banned namespace up front in C#, greys it out in the menu, and says nothing in JavaScript', async () => {
    phone()
    const ban = (p: (typeof content)[0]['pack']) => (p.meta.bannedNamespaces = ['System.Linq'])
    const cs = await solve('pair-sum', 'csharp', ban)
    expect(cs.get('[data-testid=rules]').text()).toContain("you can't use System.Linq in this challenge")
    const linq = cs.get('[data-testid=add-using-System\\.Linq]')
    expect(linq.attributes('disabled')).toBeDefined()
    expect(linq.text()).toContain('Not allowed in this challenge')
    cs.unmount()

    const js = await solve('pair-sum', 'javascript', ban)
    expect(js.find('[data-testid=rules]').exists()).toBe(false)
  })

  it('the function style toggle swaps an untouched starter, converts working code, and asks before replacing code it cannot convert', async () => {
    phone()
    const w = await solve('pair-sum', 'typescript')
    const editor = w.get('[data-testid=plain-editor]')
    const code = () => (editor.element as HTMLTextAreaElement).value
    const pressed = (style: string) => w.get(`[data-testid=function-style-${style}]`).attributes('aria-pressed')
    await vi.waitFor(() => expect(code()).toContain('export function pairSum'))
    expect(pressed('standard')).toBe('true')

    // An untouched starter swaps for the other starter, and Reset remembers the choice.
    await w.get('[data-testid=function-style-arrow]').trigger('click')
    expect(code()).toContain('export const pairSum = (numbers: number[], target: number): number[] => {')
    expect(pressed('arrow')).toBe('true')
    vi.stubGlobal('confirm', () => true)
    await w.findAll('button').find((b) => b.text() === 'Reset')!.trigger('click')
    await vi.waitFor(() => expect(code()).toContain('export const pairSum = ('))

    // A working solution converts in place.
    await editor.setValue(reference)
    expect(pressed('standard')).toBe('true')
    await w.get('[data-testid=function-style-arrow]').trigger('click')
    expect(code()).toContain('export const pairSum = (numbers: number[], target: number): number[] => {')
    expect(code()).toContain('const next = new Map<number, number>()')

    // Code that can't be converted safely is only replaced if the learner agrees.
    await editor.setValue('export const pairSum = (numbers: number[], target: number): number[] => [numbers.length, target]\n')
    let asked = ''
    vi.stubGlobal('confirm', (m: string) => ((asked = m), false))
    await w.get('[data-testid=function-style-standard]').trigger('click')
    expect(asked).toContain('can’t be converted')
    expect(code()).toContain('=> [numbers.length, target]')
  })

  it('says which step of a guided path a challenge is, only in the path language', async () => {
    phone()
    const path: GuidedPath = {
      id: 'basics',
      title: 'Basics',
      summary: 'Two steps.',
      language: 'javascript',
      steps: [
        { skill: 'Missing', challenge: 'not-in-this-catalogue' },
        { skill: 'Look up', challenge: 'pair-sum' },
      ],
    }
    const js = await solve('pair-sum', 'javascript', undefined, [path])
    expect(js.get('[data-testid=path-step]').text()).toBe('Basics: step 1 of 1')
    js.unmount()
    const cs = await solve('pair-sum', 'csharp', undefined, [path])
    expect(cs.find('[data-testid=path-step]').exists()).toBe(false)
    expect(cs.get('[data-testid=level-progress] .level-meter').attributes('title')).toBe('0 of 1 Easy challenges solved in C#')
  })

  it('reopening a solved challenge summarises the last run and offers the next steps', async () => {
    phone()
    const { recordSubmission, saveDraft } = await import('../storage/db.ts')
    const solution = 'export function pairSum(numbers, target) { return [0, 1] }\n'
    const attempt = {
      attemptId: 'solved', challengeId: 'pair-sum', revision: content[0]!.pack.meta.revision, language: 'javascript' as const, source: solution,
      packHash: 'h', outcome: 'scored' as const, score: 100, passed: 2, total: 2, submittedUtc: new Date().toISOString(), pinned: false,
      cases: [{ caseId: 'example-1', verdict: 'passed' }, { caseId: 'example-2', verdict: 'passed' }],
    }
    await recordSubmission(attempt)
    await saveDraft({ challengeId: 'pair-sum', revision: attempt.revision, language: 'javascript', source: solution, editedUtc: attempt.submittedUtc })

    const w = await solve('pair-sum', 'javascript')
    await vi.waitFor(() => expect(w.find('[data-testid=last-run]').exists()).toBe(true))
    expect(w.get('[data-testid=last-run-summary]').text()).toBe('✓ Solved · Last run 2/2 passed')
    expect(w.find('[data-testid=last-run-changed]').exists()).toBe(false)
    expect(w.get('[data-testid=last-run]').text()).toContain('example-1')
    expect(w.find('[data-testid=compare-reference]').exists()).toBe(true)
    expect(w.get('[data-testid=best-score]').text()).toBe('✓ Solved')
    expect(w.get('[data-testid=level-progress] .level-meter').attributes('title')).toBe('1 of 1 Easy challenges solved in JavaScript')
    expect(w.get('[data-testid=level-progress]').attributes('href')).toBe('/?difficulty=easy')

    await w.get('[data-testid=plain-editor]').setValue('export function pairSum() { return [] }\n')
    expect(w.get('[data-testid=last-run-changed]').text()).toBe('Code changed since your last run.')
    w.unmount()
  })

  it('offers Skip for now while another challenge at the level is unsolved, and not once this one is solved', async () => {
    phone()
    // Pair sum is solved by an earlier test: two more at its level are not.
    const pair = content[0]!
    const twin = (id: string, title: string) => ({ entry: { ...pair.entry, id, title, revision: 1, pack: `${id}.json` }, pack: { ...pair.pack, meta: { ...pair.pack.meta, id, title, revision: 1 } } })
    content.push(twin('twin-a', 'Twin A'), twin('twin-b', 'Twin B'))
    try {
      const w = await solve('twin-a', 'javascript')
      const skip = w.get('[data-testid=skip-challenge]')
      expect(skip.text()).toBe('Skip for now')
      expect(skip.attributes('href')).toBe('/solve/twin-b/javascript')
      expect(skip.attributes('title')).toBe('Try Twin B first. This one comes back before the level ends.')
      w.unmount()

      const { submitForTest } = await import('../test/harness.ts')
      await submitForTest('twin-a', 'javascript', 100)
      const solved = await solve('twin-a', 'javascript')
      expect(solved.find('[data-testid=skip-challenge]').exists()).toBe(false)
      solved.unmount()

      const last = await solve('twin-b', 'javascript')
      expect(last.find('[data-testid=skip-challenge]').exists()).toBe(false)
    } finally {
      content.splice(1)
    }
  })

  it('shows no Best when every run so far stopped at a compile error', async () => {
    phone()
    const { recordSubmission } = await import('../storage/db.ts')
    await recordSubmission({
      attemptId: 'broken', challengeId: 'pair-sum', revision: content[0]!.pack.meta.revision, language: 'typescript', source: 'nope(',
      packHash: 'h', outcome: 'compile-error', score: 0, passed: 0, total: 2, cases: [], submittedUtc: new Date().toISOString(), pinned: false,
    })
    const w = await solve('pair-sum', 'typescript')
    await vi.waitFor(() => expect(w.find('[data-testid=last-run]').exists()).toBe(true))
    expect(w.find('[data-testid=best-score]').exists()).toBe(false)
    expect(w.get('[data-testid=last-run-summary]').text()).toBe("Your last run didn't compile")
    expect(w.find('[data-testid=compare-reference]').exists()).toBe(false)
  })

  it('says how many tests the best run still fails, and adds it to the last run only when it beats it', async () => {
    phone()
    // After the compile-error test, which ran TypeScript too: a later scored run still sets the best.
    const { recordSubmission } = await import('../storage/db.ts')
    const run = (attemptId: string, passed: number, submittedUtc: string) => ({
      attemptId, challengeId: 'pair-sum', revision: content[0]!.pack.meta.revision, language: 'typescript' as const, source: attemptId,
      packHash: 'h', outcome: 'scored' as const, score: passed * 50, passed, total: 2, cases: [], submittedUtc, pinned: false,
    })
    await recordSubmission(run('half', 1, new Date(Date.now() + 1000).toISOString()))
    let w = await solve('pair-sum', 'typescript')
    await vi.waitFor(() => expect(w.find('[data-testid=last-run]').exists()).toBe(true))
    expect(w.get('[data-testid=best-score]').text()).toBe('1 of 2 tests failing')
    expect(w.get('[data-testid=best-score]').attributes('title')).toBe('Your best run passed 1 of 2 tests')
    expect(w.get('[data-testid=last-run-summary]').text()).toBe('Last run 1/2 passed')
    w.unmount()

    await recordSubmission(run('worse', 0, new Date(Date.now() + 2000).toISOString()))
    w = await solve('pair-sum', 'typescript')
    await vi.waitFor(() => expect(w.find('[data-testid=last-run]').exists()).toBe(true))
    expect(w.get('[data-testid=last-run-summary]').text()).toBe('Last run 0/2 passed · best run 1 of 2 tests failing')
    w.unmount()
  })
})
