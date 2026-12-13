// Plausible mistake: starts the running maximum at 0, so all-negative arrays return 0.
export function biggestValue(numbers) {
  let biggest = 0
  for (const n of numbers) if (n > biggest) biggest = n
  return biggest
}
