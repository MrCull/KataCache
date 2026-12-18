export function isAnagram(first, second) {
  if (first.length !== second.length) return false
  const a = 'a'.charCodeAt(0)
  const counts = new Array(26).fill(0)
  for (let i = 0; i < first.length; i++) {
    counts[first.charCodeAt(i) - a]++
    counts[second.charCodeAt(i) - a]--
  }
  return counts.every((c) => c === 0)
}
