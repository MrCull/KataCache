export function throttle(fn, ms) {
  let last = -Infinity
  return (...args) => {
    const gap = Date.now() - last
    last = Date.now()
    if (gap >= ms) fn(...args)
  }
}
