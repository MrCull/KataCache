export function memoize(fn) {
  const saved = new Map()
  return (...args) => {
    const key = JSON.stringify(args)
    if (saved.get(key) === undefined) saved.set(key, fn(...args))
    return saved.get(key)
  }
}
