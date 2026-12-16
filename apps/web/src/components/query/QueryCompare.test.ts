// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import QueryCompare from './QueryCompare.vue'

const rows = [{ customerId: 1, name: 'Ada', total: 10 }]
const props = { model: 'store-v1' as const, dto: 'CustomerSpend', expected: rows, actual: [] as unknown[], passed: false }

/** Gives every table this natural width and the comparison this much room. */
function layout(tableWidth: number, room: number) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return { width: this.tagName === 'TABLE' ? tableWidth : 0 } as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(room)
}

describe('query result comparison', () => {
  afterEach(() => vi.restoreAllMocks())

  it('puts Expected and Your result side by side when both fit', async () => {
    layout(200, 600)
    const w = mount(QueryCompare, { props })
    await flushPromises()
    expect(w.get('[data-testid=compare]').attributes('data-layout')).toBe('side-by-side')
  })

  it('stacks them when either would scroll sideways', async () => {
    layout(400, 600)
    const w = mount(QueryCompare, { props })
    await flushPromises()
    expect(w.get('[data-testid=compare]').attributes('data-layout')).toBe('stacked')
  })

  it('shows only your rows on a pass', () => {
    const w = mount(QueryCompare, { props: { ...props, actual: rows, passed: true } })
    expect(w.find('[data-testid=compare]').exists()).toBe(false)
    expect(w.get('[data-testid=matches-expected]').text()).toContain('matches expected')
  })
})
