export function deepEqual(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]))
  if (Array.isArray(a) || Array.isArray(b)) return false
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const names = new Set([...Object.keys(a), ...Object.keys(b)])
    return [...names].every((k) => Object.hasOwn(a, k) && Object.hasOwn(b, k) && deepEqual(a[k], b[k]))
  }
  return a === b
}
