// Another correct approach: walk backwards, jumping along already-known waits.
export function daysUntilWarmer(temperatures) {
  const n = temperatures.length
  const waits = new Array(n).fill(0)
  for (let day = n - 2; day >= 0; day--) {
    let next = day + 1
    while (next < n && temperatures[next] <= temperatures[day]) {
      if (waits[next] === 0) {
        next = n
        break
      }
      next += waits[next]
    }
    if (next < n) waits[day] = next - day
  }
  return waits
}
