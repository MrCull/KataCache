// Plausible mistake: sorts and looks for a gap, but never considers that n itself is missing.
export function missingValue(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  for (let i = 0; i < sorted.length; i++) if (sorted[i] !== i) return i
  return 0
}
