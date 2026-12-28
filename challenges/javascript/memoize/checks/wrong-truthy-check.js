export function memoize(fn) {
  const saved = {}
  return (...args) => {
    const key = JSON.stringify(args)
    return saved[key] || (saved[key] = fn(...args))
  }
}
