// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { testRouter } from '../test/harness.ts'
import SolvedDialog from './SolvedDialog.vue'

describe('solved dialog', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  async function open() {
    const router = await testRouter('/solve/pair-sum/javascript')
    return mount(SolvedDialog, {
      props: { panel: undefined, title: 'Pair sum', milestone: false },
      slots: { default: '<a href="/next" data-testid="next">Next</a>' },
      global: { plugins: [router] },
      attachTo: document.body,
    })
  }

  it('lets the fireworks go off before the card appears and takes focus', async () => {
    const w = await open()
    expect(w.get('dialog').element.open).toBe(true)
    expect(w.find('[data-testid=fireworks]').exists()).toBe(true)
    expect(w.get('[data-testid=solved-card]').classes()).toContain('waiting')

    await vi.advanceTimersByTimeAsync(1399)
    expect(w.get('[data-testid=solved-card]').classes()).toContain('waiting')

    await vi.advanceTimersByTimeAsync(1)
    expect(w.get('[data-testid=solved-card]').classes()).not.toContain('waiting')
    expect(document.activeElement).toBe(w.get('[data-testid=next]').element)
    w.unmount()
  })

  it('shows the card straight away when the reader asks for less motion', async () => {
    const real = window.matchMedia
    window.matchMedia = (query: string) => ({ ...real.call(window, query), matches: query.includes('reduce') })
    try {
      const w = await open()
      await vi.advanceTimersByTimeAsync(0)
      expect(w.get('[data-testid=solved-card]').classes()).not.toContain('waiting')
      w.unmount()
    } finally {
      window.matchMedia = real
    }
  })
})
