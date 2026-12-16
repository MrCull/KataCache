/**
 * Light and dark themes. The site starts in light until the learner picks
 * one with the sun/moon button; then the choice is kept on this device.
 * See docs/decisions/2026-12-14-light-by-default.md.
 */
import { ref } from 'vue'

export type Theme = 'light' | 'dark'

export const THEME_KEY = 'kc-theme'

/** The theme on screen. Always set once `initTheme` has run. */
export const theme = ref<Theme>('light')

/** The learner's own choice, if they made one. The dropped high-contrast theme reads as dark. */
export function storedTheme(): Theme | null {
  let value: string | null
  try {
    value = localStorage.getItem(THEME_KEY)
  } catch {
    return null // storage blocked: start in light
  }
  if (value === 'light' || value === 'dark') return value
  if (value === 'high-contrast') return 'dark'
  return null
}

function apply(next: Theme) {
  theme.value = next
  document.documentElement.dataset.theme = next
}

/** Run once before the app mounts, so the first paint is in the right theme. */
export function initTheme() {
  apply(storedTheme() ?? 'light')
}

/**
 * Switches theme and remembers the choice. Where the browser supports view
 * transitions and motion isn't reduced, the new theme grows out in a circle
 * from `origin` (the button that was pressed).
 */
export function setTheme(next: Theme, origin?: { x: number; y: number }) {
  try {
    localStorage.setItem(THEME_KEY, next)
  } catch {
    // Storage blocked: the switch still works for this visit.
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!origin || calm || typeof document.startViewTransition !== 'function') {
    apply(next)
    return
  }
  const root = document.documentElement
  root.style.setProperty('--reveal-x', `${origin.x}px`)
  root.style.setProperty('--reveal-y', `${origin.y}px`)
  document.startViewTransition(() => apply(next))
}

/** Forgets the learner's theme choice, so the next visit starts in light again. */
export function forgetTheme() {
  try {
    localStorage.removeItem(THEME_KEY)
  } catch {
    // Storage blocked: nothing was kept.
  }
}
