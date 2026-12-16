/**
 * Where "Back to challenges" goes: the catalogue as the learner left it, with
 * its search and filters in the URL, and how far down the list they were.
 * Kept in memory only: a reload or a new visit starts from the whole catalogue.
 */
import { ref } from 'vue'

export const catalogueLink = ref('/challenges')

let scrolled = { path: '/challenges', y: 0 }

/** The catalogue is showing `path`, scrolled to `y` if given. A new path starts at the top. */
export function rememberCatalogue(path: string, y?: number): void {
  catalogueLink.value = path
  if (path !== scrolled.path) scrolled = { path, y: y ?? 0 }
  else if (y !== undefined) scrolled.y = y
}

/** How far down `path` was scrolled when the learner left it, or 0. */
export function savedScroll(path: string): number {
  return path === scrolled.path ? scrolled.y : 0
}
