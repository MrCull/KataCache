export const groupBy = (items, keyOf) =>
  items.reduce((groups, item) => {
    ;(groups[keyOf(item)] ??= []).push(item)
    return groups
  }, Object.create(null))
