/**
 * The day streak (docs/decisions/2026-12-14-visual-design.md): consecutive
 * local days with at least one pass. Missing a day resets it to 0. It is only
 * a counter: it never affects scores or progress.
 */

/** The day before a YYYY-MM-DD date. Calendar arithmetic in UTC, so clock changes can't skip or repeat a day. */
function dayBefore(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10)
}

/**
 * Days in a row with a pass, ending today, or yesterday while today has no pass
 * yet (so a morning visit doesn't show 0 before you've had a chance to practise).
 */
export function streak(passDays: Iterable<string>, today: string): number {
  const days = new Set(passDays)
  let day = days.has(today) ? today : dayBefore(today)
  let count = 0
  while (days.has(day)) {
    count++
    day = dayBefore(day)
  }
  return count
}
