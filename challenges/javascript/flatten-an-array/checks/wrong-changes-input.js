export function flatten(values) {
  for (let i = 0; i < values.length; ) {
    if (Array.isArray(values[i])) values.splice(i, 1, ...values[i])
    else i++
  }
  return values
}
