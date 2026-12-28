export function throttle(fn, ms) {
  let last = -Infinity
  return (...args) => {
    if (Date.now() - last <= ms) return
    last = Date.now()
    fn(...args)
  }
}
