// Include or skip each value, then sort the finished subsets.
export function allSubsets(numbers) {
  const values = [...numbers].sort((a, b) => a - b)
  const subsets = []
  const current = []
  const choose = (i) => {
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

function compareSubsets(a, b) {
  if (a.length !== b.length) return a.length - b.length
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}
