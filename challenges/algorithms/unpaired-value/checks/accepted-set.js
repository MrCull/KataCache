// Another correct approach: a set of values seen an odd number of times.
export function unpairedValue(numbers) {
  const open = new Set()
  for (const n of numbers) {
    if (open.has(n)) open.delete(n)
    else open.add(n)
  }
  return open.values().next().value
}
