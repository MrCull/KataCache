// Another correct approach: each number from 0 to 2^n - 1 picks a subset by its bits.
export function allSubsets(numbers) {
  const values = [...numbers].sort((a, b) => a - b)
  const subsets = []
  for (let mask = 0; mask < 1 << values.length; mask++) {
    subsets.push(values.filter((_, i) => mask & (1 << i)))
  }
  return subsets.sort((a, b) => {
    if (a.length !== b.length) return a.length - b.length
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]
    return 0
  })
}
