export function flatten(values) {
  return values.reduce((flat, value) => flat.concat(Array.isArray(value) ? flatten(value) : [value]), [])
}
