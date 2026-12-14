// Plausible mistake: pops on <= so an equal reading counts as warmer.
export function daysUntilWarmer(temperatures) {
  const waits = new Array(temperatures.length).fill(0)
  const waiting = []
  for (let day = 0; day < temperatures.length; day++) {
    while (waiting.length > 0 && temperatures[waiting[waiting.length - 1]] <= temperatures[day]) {
      const earlier = waiting.pop()
      waits[earlier] = day - earlier
    }
    waiting.push(day)
  }
  return waits
}
