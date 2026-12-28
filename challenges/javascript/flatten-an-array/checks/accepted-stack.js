export function flatten(values) {
  const stack = [...values]
  const flat = []
  while (stack.length) {
    const value = stack.pop()
    if (Array.isArray(value)) stack.push(...value)
    else flat.push(value)
  }
  return flat.reverse()
}
