export function hasDuplicate(numbers: number[]): boolean {
  const seen = new Set<number>()
  for (const n of numbers) {
    if (seen.has(n)) return true
    seen.add(n)
  }
  return false
}
