// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PlainEditor from './PlainEditor.vue'

describe('PlainEditor', () => {
  it('comments and uncomments the selected lines with Ctrl+/ in the language’s style', async () => {
    const w = mount(PlainEditor, { props: { value: 'def f(x):\n    return x\n', language: 'python', zoom: 100 } })
    const area = w.get('textarea').element
    area.setSelectionRange(0, 20)
    await w.get('textarea').trigger('keydown', { key: '/', ctrlKey: true })
    expect(w.emitted('change')!.at(-1)).toEqual(['# def f(x):\n#     return x\n'])
    await w.get('textarea').trigger('keydown', { key: '/', metaKey: true })
    expect(w.emitted('change')!.at(-1)).toEqual(['def f(x):\n    return x\n'])
  })

  it('lets the Comment button toggle the caret’s line', () => {
    const w = mount(PlainEditor, { props: { value: 'SELECT 1', language: 'sql', zoom: 100 } })
    w.get('textarea').element.setSelectionRange(3, 3)
    w.vm.toggleComment()
    expect(w.emitted('change')!.at(-1)).toEqual(['-- SELECT 1'])
  })
})
