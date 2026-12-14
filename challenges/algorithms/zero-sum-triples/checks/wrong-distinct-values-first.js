// Plausible mistake: removes repeated values up front, which loses triples like [-1,-1,2].
export function zeroSumTriples(numbers) {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b)
  const triples = []
  for (let i = 0; i < sorted.length - 2; i++) {
    let low = i + 1
    let high = sorted.length - 1
    while (low < high) {
      const sum = sorted[i] + sorted[low] + sorted[high]
      if (sum < 0) low++
      else if (sum > 0) high--
      else triples.push([sorted[i], sorted[low++], sorted[high--]])
    }
  }
  return triples
}
