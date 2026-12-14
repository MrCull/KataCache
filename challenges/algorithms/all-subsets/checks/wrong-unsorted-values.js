// Plausible mistake: never sorts, so each subset keeps the input's order.
export function allSubsets(numbers) {
  const subsets = []
  const current = []
  const extend = (start, size) => {
    if (current.length === size) {
      subsets.push([...current])
      return
    }
    for (let i = start; i < numbers.length; i++) {
      current.push(numbers[i])
      extend(i + 1, size)
      current.pop()
    }
  }
  for (let size = 0; size <= numbers.length; size++) extend(0, size)
  return subsets
}
