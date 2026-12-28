export function memoize(fn) {
  const saved = new Map()
  return (...args) => {
    const key = args.join()
    if (!saved.has(key)) saved.set(key, fn(...args))
    return saved.get(key)
  }
}
