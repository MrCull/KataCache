/**
 * Solve time is active time: the gaps between the learner's actions (opening
 * the challenge, edits, runs and submits), leaving out any pause longer than
 * IDLE_LIMIT_MS. See docs/decisions.md, 13 December 2026: completion stats.
 */
export const IDLE_LIMIT_MS = 5 * 60_000

export function activeClock(now: () => number = Date.now) {
  let last = now()
  let pending = 0
  return {
    /** The learner did something. */
    tick() {
      const t = now()
      const gap = t - last
      if (gap > 0 && gap <= IDLE_LIMIT_MS) pending += gap
      last = t
    },
    /** Active time since the last take. */
    take(): number {
      const ms = pending
      pending = 0
      return ms
    },
    /** Start counting afresh (on opening a challenge, or Reset). */
    restart() {
      last = now()
      pending = 0
    },
  }
}

/** "42 s", "4 min 12 s", "1 h 5 min". */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60)
  if (m < 60) return s % 60 ? `${m} min ${s % 60} s` : `${m} min`
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} h`
}
