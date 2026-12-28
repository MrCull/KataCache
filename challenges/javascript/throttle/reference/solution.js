export function throttle(fn, ms) {
  let lastRun = -Infinity
  return (...args) => {
    const now = Date.now()
    if (now - lastRun < ms) return
    lastRun = now
    fn(...args)
  }
}
