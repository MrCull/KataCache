// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SplitHandle from './SplitHandle.vue'

function pane(height: number) {
  const el = document.createElement('div')
  el.getBoundingClientRect = () => ({ height }) as DOMRect
  return el
}

function handle(value: number, panes: [HTMLElement, HTMLElement] = [pane(300), pane(200)]) {
  return mount(SplitHandle, { props: { modelValue: value, label: 'Resize', panes: () => panes } })
}

describe('SplitHandle', () => {
  it('is a focusable separator that reports the first pane’s share', () => {
    const w = handle(0.6)
    const el = w.get('[role=separator]')
    expect(el.attributes()).toMatchObject({ tabindex: '0', 'aria-valuenow': '60', 'aria-label': 'Resize' })
  })

  it('moves with the arrow keys and stops at the limits', async () => {
    const w = handle(0.6)
    await w.trigger('keydown', { key: 'ArrowDown' })
    await w.trigger('keydown', { key: 'End' })
    await w.trigger('keydown', { key: 'Home' })
    expect(w.emitted('update:modelValue')!.map(([v]) => (v as number).toFixed(2))).toEqual(['0.65', '0.85', '0.15'])
    expect(w.emitted('commit')).toHaveLength(3)
  })

  it('uses horizontal movement and left/right keys for a vertical divider', async () => {
    const [left, right] = [pane(300), pane(300)] as const
    left.getBoundingClientRect = () => ({ width: 400 }) as DOMRect
    right.getBoundingClientRect = () => ({ width: 600 }) as DOMRect
    const w = handle(0.4, [left, right])
    await w.setProps({ vertical: true })
    expect(w.attributes('aria-orientation')).toBe('vertical')
    await w.trigger('keydown', { key: 'ArrowUp' })
    await w.trigger('keydown', { key: 'ArrowRight' })
    const el = w.element as HTMLElement
    el.setPointerCapture = () => {}
    await w.trigger('pointerdown', { button: 0, clientX: 400, pointerId: 1 })
    await w.trigger('pointermove', { clientX: 500, pointerId: 1 })
    await w.trigger('pointerup', { pointerId: 1 })
    expect(w.emitted('update:modelValue')).toEqual([[0.45], [0.5]])
  })

  it('shares the height out by where the pointer is dragged', async () => {
    const w = handle(0.6)
    const el = w.element as HTMLElement
    el.setPointerCapture = () => {}
    await w.trigger('pointerdown', { button: 0, clientY: 400, pointerId: 1 })
    await w.trigger('pointermove', { clientY: 350, pointerId: 1 })
    await w.trigger('pointermove', { clientY: 0, pointerId: 1 })
    await w.trigger('pointerup', { pointerId: 1 })
    expect(w.emitted('update:modelValue')!.map(([v]) => v)).toEqual([0.5, 0.15])
    expect(w.emitted('commit')).toHaveLength(1)
  })
})
