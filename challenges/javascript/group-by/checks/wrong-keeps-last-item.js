export function groupBy(items, keyOf) {
  const groups = {}
  for (const item of items) groups[keyOf(item)] = [item]
  return groups
}
