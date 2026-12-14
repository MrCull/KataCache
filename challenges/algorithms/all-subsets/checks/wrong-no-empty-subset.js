// Plausible mistake: only records subsets that hold at least one value.
export function allSubsets(numbers) {
  const values = [...numbers].sort((a, b) => a - b)
  const subsets = []
  const current = []
  const extend = (start, size) => {
    if (current.length === size) {
      subsets.push([...current])
      return
    }
    for (let i = start; i < values.length; i++) {
      current.push(values[i])
      extend(i + 1, size)
      current.pop()
    }
  }
  for (let size = 1; size <= values.length; size++) extend(0, size)
  return subsets
}
