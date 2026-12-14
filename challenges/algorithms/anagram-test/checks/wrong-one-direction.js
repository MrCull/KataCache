// Plausible mistake: removes each letter of first from second, but never checks that
// second has nothing left over.
export function isAnagram(first, second) {
  const counts = {}
  for (const ch of second) counts[ch] = (counts[ch] ?? 0) + 1
  for (const ch of first) {
    if (!counts[ch]) return false
    counts[ch]--
  }
  return true
}
