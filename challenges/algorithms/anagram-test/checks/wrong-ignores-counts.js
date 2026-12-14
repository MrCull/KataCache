// Plausible mistake: checks that both strings use the same set of letters, not how many of each.
export function isAnagram(first, second) {
  const a = new Set(first)
  const b = new Set(second)
  return a.size === b.size && [...a].every((ch) => b.has(ch))
}
