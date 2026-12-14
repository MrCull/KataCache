// Plausible mistake: sort() with no comparator orders numbers as text.
export function missingValue(numbers) {
  const sorted = [...numbers].sort()
  for (let i = 0; i < sorted.length; i++) if (sorted[i] !== i) return i
  return sorted.length
}
