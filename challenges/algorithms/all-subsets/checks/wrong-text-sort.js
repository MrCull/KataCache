// Plausible mistake: sort() with no comparator compares numbers as text.
export function allSubsets(numbers) {
  const values = [...numbers].sort()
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
  for (let size = 0; size <= values.length; size++) extend(0, size)
  return subsets
}
