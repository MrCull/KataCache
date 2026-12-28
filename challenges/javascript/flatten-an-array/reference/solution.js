export function flatten(values) {
  const flat = []
  const visit = (list) => {
    for (const value of list) {
      if (Array.isArray(value)) visit(value)
      else flat.push(value)
    }
  }
  visit(values)
  return flat
}
