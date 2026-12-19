// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { testRouter } from '../test/harness.ts'
import AboutView from './AboutView.vue'

describe('about', () => {
  it('says why the site exists, what it offers and where the source is', async () => {
    const w = mount(AboutView, { global: { plugins: [await testRouter('/about')] } })
    expect(w.get('h1').text()).toBe('About KataCache')
    expect(w.text()).toContain('paywall')
    expect(w.findAll('[data-testid=about-points] li')).toHaveLength(4)
    expect(w.get('a[href="https://github.com/MrCull/KataCache"]').text()).toBe('Source on GitHub')
  })
})
