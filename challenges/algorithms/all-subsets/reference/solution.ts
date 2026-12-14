export function allSubsets(numbers: number[]): number[][] {
  const values = [...numbers].sort((a, b) => a - b)
  const subsets: number[][] = []
  const current: number[] = []
  const choose = (i: number): void => {
    if (i === values.length) {
      subsets.push([...current])
      return
    }
    current.push(values[i])
    choose(i + 1)
    current.pop()
    choose(i + 1)
  }
  choose(0)
  return subsets.sort(compareSubsets)
}

function compareSubsets(a: number[], b: number[]): number {
  if (a.length !== b.length) return a.length - b.length
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}
