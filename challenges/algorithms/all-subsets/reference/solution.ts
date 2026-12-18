export function allSubsets(numbers: number[]): number[][] {
  const values = [...numbers].sort((a, b) => a - b)
  const subsets: number[][] = []
  const current: number[] = []
  const choose = (start: number, remaining: number): void => {
    if (remaining === 0) {
      subsets.push([...current])
      return
    }
    for (let i = start; i <= values.length - remaining; i++) {
      current.push(values[i])
      choose(i + 1, remaining - 1)
      current.pop()
    }
  }
  for (let size = 0; size <= values.length; size++) choose(0, size)
  return subsets
}
