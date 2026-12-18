// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { IDBFactory } from 'fake-indexeddb'
import { describe, expect, it, vi } from 'vitest'
import { saveDraft } from '../storage/db.ts'
import { entry, serveCatalogue, submitForTest, testRouter } from '../test/harness.ts'
import ProgressView from './ProgressView.vue'

/** Picks this file in the hidden file input, as the learner would. */
async function choose(w: VueWrapper, file: File) {
  const input = w.get('[data-testid=import-file]')
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  await flushPromises()
}

const summary = (w: VueWrapper) => w.get('[data-testid=progress-summary]').text()
const message = (w: VueWrapper) => w.get('[data-testid=progress-message]').text()

describe('progress', () => {
  it('a learner exports their progress and imports it into a fresh browser', async () => {
    // This browser: one solve and its draft.
    vi.stubGlobal('indexedDB', new IDBFactory())
    await submitForTest('pair-sum', 'javascript', 100)
    await saveDraft({ challengeId: 'pair-sum', revision: 1, language: 'javascript', source: 'export function pairSum() {}', editedUtc: new Date().toISOString() })
    let blob: Blob | undefined
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: (b: Blob) => ((blob = b), 'blob:backup'), revokeObjectURL() {} }))
    serveCatalogue([entry('pair-sum', 'Pair sum')])
    const here = mount(ProgressView, { global: { plugins: [await testRouter('/progress')] } })
    await vi.waitFor(() => expect(summary(here)).toContain("You've solved 1 challenge, and you're on a 1-day streak."))
    await here.get('[data-testid=export-progress]').trigger('click')
    await vi.waitFor(() => expect(blob).toBeDefined())
    const backup = await blob!.text()
    expect(JSON.parse(backup)).toMatchObject({ format: 'practice-progress', schemaVersion: 1 })
    expect(message(here)).toContain('Backup downloaded')
    here.unmount()

    // Another browser, with nothing saved: a new device, or Safari after it cleared the site.
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.resetModules()
    const { default: FreshProgressView } = await import('./ProgressView.vue')
    const other = mount(FreshProgressView, { global: { plugins: [await testRouter('/progress')] } })
    await vi.waitFor(() => expect(summary(other)).toContain("You've solved 0 challenges."))
    await vi.waitFor(() => expect(other.find('[data-testid=no-work]').exists()).toBe(true))

    await choose(other, new File(['{"format":"other"}'], 'junk.json', { type: 'application/json' }))
    await vi.waitFor(() => expect(message(other)).toContain('damaged'))

    let asked = ''
    vi.stubGlobal('confirm', (m: string) => ((asked = m), true))
    const file = new File([backup], 'katacache-progress.json', { type: 'application/json' })
    await choose(other, file)
    await vi.waitFor(() => expect(asked).toContain('Import 1 new solved challenge, 1 saved draft, 1 past submission?'))
    await vi.waitFor(() => expect(message(other)).toBe('Imported 1 new solved challenge, 1 saved draft, 1 past submission.'))
    await vi.waitFor(() => expect(summary(other)).toContain("You've solved 1 challenge, and you're on a 1-day streak."))
    // The import shows up in the list, with a link back to the challenge.
    await vi.waitFor(() => expect(other.find('[data-testid=solved] a').exists()).toBe(true))

    // Importing the same file again changes nothing.
    await choose(other, file)
    await vi.waitFor(() => expect(message(other)).toContain('Nothing to import'))
    const { getDraft } = await import('../storage/db.ts')
    expect((await getDraft(['pair-sum', 1, 'javascript']))?.source).toBe('export function pairSum() {}')
  })
  it('puts challenges in progress and solved first, with links back to them', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.resetModules()
    const harness = await import('../test/harness.ts')
    await harness.submitForTest('pair-sum', 'javascript', 100)
    await harness.submitForTest('edit-distance', 'csharp', 40)
    await harness.submitForTest('pair-sum', 'csharp', 100)
    harness.serveCatalogue([harness.entry('pair-sum', 'Pair sum'), harness.entry('edit-distance', 'Edit distance')])
    const { default: View } = await import('./ProgressView.vue')
    const w = mount(View, { global: { plugins: [await harness.testRouter('/progress')] } })
    await vi.waitFor(() => expect(w.find('[data-testid=in-progress]').exists()).toBe(true))
    const row = (id: string) => w.get(`[data-testid=${id}] li`)
    expect(row('in-progress').text()).toBe('Edit distanceC#3 of 5 tests failing')
    expect(row('in-progress').get('a').attributes('href')).toBe('/solve/edit-distance/csharp')
    expect(w.findAll('[data-testid=solved] li').map((li) => li.text()).sort()).toEqual(['Pair sumC#Solved', 'Pair sumJavaScriptSolved'])
    // One challenge, solved in two languages: the summary names both counts.
    expect(summary(w)).toContain("You've solved 1 challenge (2 language solves)")
    // Backups come after, in their own smaller section.
    expect(w.html().indexOf('data-testid="solved"')).toBeLessThan(w.html().indexOf('Backup &amp; restore'))
    w.unmount()
  })
  it('with nothing run yet, offers to continue the challenge opened last', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.resetModules()
    const harness = await import('../test/harness.ts')
    harness.serveCatalogue([harness.entry('pair-sum', 'Pair sum')])
    const { rememberOpened } = await import('../shell/lastOpened.ts')
    await rememberOpened({ id: 'pair-sum', language: 'csharp', title: 'Pair sum' })
    const { default: View } = await import('./ProgressView.vue')
    const w = mount(View, { global: { plugins: [await harness.testRouter('/progress')] } })
    await vi.waitFor(() => expect(w.find('[data-testid=no-work-continue]').exists()).toBe(true))
    const link = w.get('[data-testid=no-work-continue]')
    expect(link.text()).toBe('Continue: Pair sum →')
    expect(link.attributes('href')).toBe('/solve/pair-sum/csharp')
    w.unmount()
  })
  it('lists edited code that has never run, so a draft is easy to find again', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.resetModules()
    const harness = await import('../test/harness.ts')
    const db = await import('../storage/db.ts')
    await db.saveDraft({ challengeId: 'biggest-value', revision: 1, language: 'javascript', source: 'export function biggest() { return 1 }', editedUtc: new Date().toISOString() })
    harness.serveCatalogue([harness.entry('biggest-value', 'Biggest value')])
    const { default: View } = await import('./ProgressView.vue')
    const w = mount(View, { global: { plugins: [await harness.testRouter('/progress')] } })
    await vi.waitFor(() => expect(w.find('[data-testid=in-progress]').exists()).toBe(true))
    expect(w.get('[data-testid=in-progress] li').text()).toBe('Biggest valueJavaScriptIn progress')
    w.unmount()
  })
  it('resets all progress after the learner confirms, so they start again as a brand new visitor', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    vi.resetModules()
    const harness = await import('../test/harness.ts')
    const db = await import('../storage/db.ts')
    await harness.submitForTest('pair-sum', 'javascript', 100)
    await db.saveDraft({ challengeId: 'pair-sum', revision: 1, language: 'javascript', source: 'export function pairSum() {}', editedUtc: new Date().toISOString() })
    await db.setSetting('preferredLanguage', 'csharp')
    localStorage.setItem('kc-theme', 'dark')
    harness.serveCatalogue([harness.entry('pair-sum', 'Pair sum')])
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    const { default: View } = await import('./ProgressView.vue')
    const w = mount(View, { global: { plugins: [await harness.testRouter('/progress')] } })
    await vi.waitFor(() => expect(summary(w)).toContain("You've solved 1 challenge"))

    // Saying no keeps everything.
    let asked = ''
    vi.stubGlobal('confirm', (m: string) => ((asked = m), false))
    await w.get('[data-testid=reset-progress]').trigger('click')
    await flushPromises()
    expect(asked).toContain("This can't be undone")
    expect((await db.allRecords()).progress).toHaveLength(1)
    expect(assign).not.toHaveBeenCalled()

    // Saying yes deletes everything on this device, theme included, and reloads the site.
    vi.stubGlobal('confirm', () => true)
    await w.get('[data-testid=reset-progress]').trigger('click')
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('/'))
    const records = await db.allRecords()
    expect(Object.values(records).every((list) => list.length === 0)).toBe(true)
    expect(localStorage.getItem('kc-theme')).toBeNull()
    w.unmount()
  })
})
