// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { serveCatalogue, submitForTest } from './test/harness.ts'
import App from './App.vue'
import { router } from './router.ts'
import { refreshStreak } from './shell/streak.ts'
import { persistence } from './storage/db.ts'

describe('app shell', () => {
  it('shows which build is running, and a not-found page for unknown addresses', async () => {
    serveCatalogue([])
    await router.push('/nope/at/all')
    const w = mount(App, { global: { plugins: [router] } })
    await vi.waitFor(() => expect(w.find('h1').exists()).toBe(true))
    expect(w.get('h1').text()).toBe('Page not found')
    expect(w.get('main a').attributes('href')).toBe('/')
    // "test" and the test build time: see vitest.config.ts.
    expect(w.get('[data-testid=build-version]').text()).toBe('test · 2026-01-01 00:00 UTC')
    // Diagnostics sit in the footer, out of the main nav.
    expect(w.get('nav[aria-label=Main]').text()).not.toContain('Diagnostics')
    expect(w.get('[data-testid=diagnostics-link]').attributes('href')).toBe('/diagnostics')
    expect(w.get('[data-testid=repo-link]').attributes('href')).toBe('https://github.com/MrCull/KataCache')
    w.unmount()
  })

  it('warns that saved work may go only once there is a solve to lose', async () => {
    serveCatalogue([])
    await router.push('/about')
    const w = mount(App, { global: { plugins: [router] } })
    persistence.value = 'refused'
    await submitForTest('pair-sum', 'javascript', 40)
    await refreshStreak()
    expect(w.find('[data-testid=storage-warning]').exists()).toBe(false)

    await submitForTest('pair-sum', 'javascript', 100)
    await refreshStreak()
    expect(w.get('[data-testid=storage-warning]').text()).toContain('Back it up')
    w.unmount()
  })
})
