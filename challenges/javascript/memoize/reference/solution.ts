export function memoize<A extends unknown[], R>(fn: (...args: A) => R): ((...args: A) => R) {
  const saved = new Map<string, R>()
  return (...args) => {
    const key = JSON.stringify(args)
    if (saved.has(key)) return saved.get(key)!
    const result = fn(...args)
    saved.set(key, result)
    return result
  }
}
