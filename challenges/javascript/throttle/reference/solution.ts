export function throttle<A extends unknown[]>(fn: (...args: A) => void, ms: number): ((...args: A) => void) {
  let lastRun = -Infinity
  return (...args) => {
    const now = Date.now()
    if (now - lastRun < ms) return
    lastRun = now
    fn(...args)
  }
}
