// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { serveCatalogue } from './test/harness.ts'
import App from './App.vue'
import { router } from './router.ts'

describe('app shell', () => {
  it('shows which build is running, and a not-found page for unknown addresses', async () => {
    serveCatalogue([])
    await router.push('/nope/at/all')
    const w = mount(App, { global: { plugins: [router] } })
    await vi.waitFor(() => expect(w.find('h1').exists()).toBe(true))
    expect(w.get('h1').text()).toBe('Page not found')
    expect(w.get('main a').attributes('href')).toBe('/challenges')
    // "test" and the test build time: see vitest.config.ts.
    expect(w.get('[data-testid=build-version]').text()).toBe('test · 2026-01-01 00:00 UTC')
    // Diagnostics sit in the footer, out of the main nav.
    expect(w.get('nav[aria-label=Main]').text()).not.toContain('Diagnostics')
    expect(w.get('[data-testid=diagnostics-link]').attributes('href')).toBe('/diagnostics')
    expect(w.get('[data-testid=repo-link]').attributes('href')).toBe('https://github.com/MrCull/KataCache')
    w.unmount()
  })
})
