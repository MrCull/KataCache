// Plausible mistake: records the warmer day's position, not how many days later it is.
export function daysUntilWarmer(temperatures) {
  const waits = new Array(temperatures.length).fill(0)
  const waiting = []
  for (let day = 0; day < temperatures.length; day++) {
    while (waiting.length > 0 && temperatures[waiting[waiting.length - 1]] < temperatures[day]) {
      waits[waiting.pop()] = day
    }
    waiting.push(day)
  }
  return waits
}
