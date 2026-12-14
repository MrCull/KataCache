// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ThemeToggle from './ThemeToggle.vue'
import { initTheme, THEME_KEY } from '../theme.ts'

/** Pretends the system asks for `dark` (or not) before the theme starts. */
function system(dark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    (query: string) => ({ matches: query.includes('dark') && dark, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
  )
}

const root = () => document.documentElement.dataset.theme

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('starts in light, even when the system is dark, until the learner picks one', () => {
    system(true)
    initTheme()
    expect(root()).toBe('light')
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
  })

  it('switches theme from the button and remembers the choice', async () => {
    system(false)
    initTheme()
    const button = mount(ThemeToggle).get('button')
    expect(button.attributes('aria-label')).toBe('Switch to dark theme')

    await button.trigger('click')

    expect(root()).toBe('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    expect(button.attributes('aria-label')).toBe('Switch to light theme')
  })

  it('keeps the chosen theme over the system on the next visit', () => {
    localStorage.setItem(THEME_KEY, 'light')
    system(true)
    initTheme()
    expect(root()).toBe('light')
  })

  it('shows dark to a learner who had picked the old high-contrast theme', () => {
    localStorage.setItem(THEME_KEY, 'high-contrast')
    system(false)
    initTheme()
    expect(root()).toBe('dark')
  })
})
