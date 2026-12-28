export function groupBy(items, keyOf) {
  const groups = {}
  for (const item of items) {
    const key = keyOf(item)
    if (!groups[key]) groups[key] = []
    groups[key].push(item)
  }
  return groups
}
