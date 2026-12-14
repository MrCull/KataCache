// Plausible mistake: sorts, then assumes the unpaired value sorts last.
export function unpairedValue(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  return sorted[sorted.length - 1]
}
