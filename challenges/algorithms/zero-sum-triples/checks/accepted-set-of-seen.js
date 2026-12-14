// Another correct approach: for each fixed value, a set of values seen so far finds the third,
// and a set of found triples removes repeats.
export function zeroSumTriples(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  const found = new Map()
  for (let i = 0; i < sorted.length; i++) {
    const seen = new Set()
    for (let j = i + 1; j < sorted.length; j++) {
      const need = -sorted[i] - sorted[j]
      if (seen.has(need)) {
        const triple = [sorted[i], need, sorted[j]]
        found.set(triple.join(','), triple)
      }
      seen.add(sorted[j])
    }
  }
  return [...found.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
}
