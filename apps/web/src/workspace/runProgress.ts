import type { RunState } from './useRun.ts'

/** Where the bar starts the moment Run is pressed. */
const START = 30
/** The bar never shows more than this before the results arrive, so it never claims to be done early. */
const CEILING = 99
/** How fast the bar closes the gap to the ceiling: after this long it's about two thirds of the way. */
const PACE_MS = 3000
/** Running tests is the last step: completed cases move the bar from here towards the ceiling. */
const TESTING = 90

/**
 * How far along a run looks, as a whole percentage, or null when nothing is running.
 *
 * A first C# run can spend many seconds loading .NET before it compiles, and we
 * can't measure how far along that is. A bar that crawls there reads as a long
 * wait, so this one jumps ahead and then eases towards 99%: about 50% after a
 * second, 74% after three, 94% after eight (docs/decisions/2026-12-17-run-progress.md).
 * It only ever grows during a run, and running tests can push it forward.
 */
export function runProgress(state: RunState, elapsedMs: number): number | null {
  if (state.kind !== 'preparing' && state.kind !== 'compiling' && state.kind !== 'running') return null
  const eased = CEILING - (CEILING - START) * Math.exp(-Math.max(0, elapsedMs) / PACE_MS)
  const tested = state.kind === 'running' && state.total > 0 ? TESTING + ((CEILING - TESTING) * state.done) / state.total : 0
  return Math.min(CEILING, Math.floor(Math.max(eased, tested)))
}
