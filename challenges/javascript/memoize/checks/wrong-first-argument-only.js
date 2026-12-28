export function memoize(fn) {
  const saved = new Map()
  return (...args) => {
    if (!saved.has(args[0])) saved.set(args[0], fn(...args))
    return saved.get(args[0])
  }
}
