// Plausible mistake: low starts at i, so the fixed value can be used again as the second value.
export function zeroSumTriples(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  const triples = []
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] === sorted[i - 1]) continue
    let low = i
    let high = sorted.length - 1
    while (low < high) {
      const sum = sorted[i] + sorted[low] + sorted[high]
      if (sum < 0) low++
      else if (sum > 0) high--
      else {
        triples.push([sorted[i], sorted[low], sorted[high]])
        const matched = sorted[low]
        while (low < high && sorted[low] === matched) low++
        high--
      }
    }
  }
  return triples
}
