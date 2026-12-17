// Correct but O(n²): scans every later day for each day. The scaling note must flag it.
export function daysUntilWarmer(temperatures) {
  const waits = []
  for (let day = 0; day < temperatures.length; day++) {
    let wait = 0
    for (let later = day + 1; later < temperatures.length; later++) {
      if (temperatures[later] > temperatures[day]) {
        wait = later - day
        break
      }
    }
    waits.push(wait)
  }
  return waits
}
