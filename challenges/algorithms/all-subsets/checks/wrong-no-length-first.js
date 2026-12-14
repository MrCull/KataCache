// Plausible mistake: orders subsets by their values only, so [2,5] comes before [5].
export function allSubsets(numbers) {
  const values = [...numbers].sort((a, b) => a - b)
  const subsets = []
  for (let mask = 0; mask < 1 << values.length; mask++) {
    subsets.push(values.filter((_, i) => mask & (1 << i)))
  }
  return subsets.sort((a, b) => {
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]
    return a.length - b.length
  })
}
