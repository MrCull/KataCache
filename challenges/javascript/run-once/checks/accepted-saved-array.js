export function once(fn) {
  const saved = []
  return function (...args) {
    if (saved.length === 0) saved.push(fn.apply(this, args))
    return saved[0]
  }
}
