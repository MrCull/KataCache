// Plausible mistake: only compares with the next day.
export function daysUntilWarmer(temperatures) {
  return temperatures.map((t, day) => (day + 1 < temperatures.length && temperatures[day + 1] > t ? 1 : 0))
}
