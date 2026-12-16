// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { entry, serveCatalogue, testRouter } from '../test/harness.ts'
import App from '../App.vue'
import { setSetting } from '../storage/db.ts'
import { lastOpened, parseLastOpened, rememberOpened } from './lastOpened.ts'
import { shortcut } from './platform.ts'

async function mountApp(start = '/challenges') {
  const router = await testRouter(start)
  const wrapper = mount(App, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

/** Presses Ctrl+K and waits for the catalogue to load into the dialog. */
async function pressCtrlK(wrapper: ReturnType<typeof mount>) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
  await vi.waitFor(() => expect(wrapper.findAll('[role=option]').length).toBeGreaterThan(0))
}

describe('quick search', () => {
  beforeEach(() => {
    serveCatalogue([entry('pair-sum', 'Pair sum', { aliases: ['two sum'] }), entry('tree-depth', 'Tree depth', { languages: ['csharp'] })])
  })
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('opens on Ctrl+K from anywhere and jumps to a challenge with the keyboard', async () => {
    const { wrapper, router } = await mountApp()
    await pressCtrlK(wrapper)
    const dialog = wrapper.get('dialog')
    expect(dialog.element.open).toBe(true)

    const input = dialog.get('input')
    await input.setValue('tree')
    expect(dialog.get('[role=option] .language').text()).toBe('C# only')
    expect(dialog.findAll('[role=option] .title').map((o) => o.text())).toEqual(['Tree depth'])
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/solve/tree-depth/csharp')
    expect(dialog.element.open).toBe(false)
    wrapper.unmount()
  })

  it('prefers the open editor language and labels a cross-language jump before Enter', async () => {
    serveCatalogue([entry('lab', 'Lab', { languages: ['csharp'] }), entry('pair-sum', 'Pair sum', { languages: ['javascript', 'typescript'] })])
    const { wrapper, router } = await mountApp('/solve/pair-sum/typescript')
    await pressCtrlK(wrapper)
    expect(wrapper.findAll('[role=option] .language').map((e) => e.text())).toEqual(['TypeScript', 'C# only'])
    await wrapper.get('dialog input').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/solve/pair-sum/typescript')
    wrapper.unmount()
  })

  it('closes a populated search on the first Escape', async () => {
    const { wrapper } = await mountApp()
    await pressCtrlK(wrapper)
    const dialog = wrapper.get('dialog')
    const input = dialog.get('input')
    await input.setValue('pair')
    await input.trigger('keydown', { key: 'Escape' })
    expect(dialog.element.open).toBe(false)
    wrapper.unmount()
  })

  it('moves through results with the arrow keys', async () => {
    const { wrapper } = await mountApp()
    await pressCtrlK(wrapper)
    const input = wrapper.get('dialog input')
    const selected = () => wrapper.find('[role=option][aria-selected=true]').text()
    expect(selected()).toContain('Pair sum')
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(selected()).toContain('Tree depth')
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(selected()).toContain('Pair sum')
    wrapper.unmount()
  })
})

describe('top bar', () => {
  afterEach(async () => {
    lastOpened.value = null
    await setSetting('lastOpened', null)
  })

  it('shows no Continue link before any challenge is opened', async () => {
    serveCatalogue([])
    const { wrapper } = await mountApp()
    expect(wrapper.find('[data-testid=continue]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('links back to the last challenge opened, on the next visit too', async () => {
    serveCatalogue([entry('pair-sum', 'Pair sum')])
    await rememberOpened({ id: 'pair-sum', language: 'typescript', title: 'Pair sum' })
    lastOpened.value = null // a fresh visit: only storage remembers
    const { wrapper } = await mountApp()
    await vi.waitFor(() => expect(wrapper.find('[data-testid=continue]').exists()).toBe(true))
    const link = wrapper.get('[data-testid=continue]')
    expect(link.text()).toBe('Continue: Pair sum')
    expect(link.attributes('href')).toBe('/solve/pair-sum/typescript')
    wrapper.unmount()
  })
})

describe('saved Continue link', () => {
  it('accepts only a challenge id and a known language', () => {
    expect(parseLastOpened('pair-sum/csharp')).toEqual({ id: 'pair-sum', language: 'csharp' })
    expect(parseLastOpened('pair-sum/cobol')).toBeNull()
    expect(parseLastOpened('../x/csharp')).toBeNull()
    expect(parseLastOpened({ id: 'pair-sum' })).toBeNull()
  })
})

describe('shortcut labels', () => {
  it('match the keyboard', () => {
    expect(shortcut('K', true)).toBe('⌘K')
    expect(shortcut('K', false)).toBe('Ctrl+K')
  })
})
