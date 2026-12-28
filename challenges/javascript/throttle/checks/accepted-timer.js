export function throttle(fn, ms) {
  let resting = false
  return (...args) => {
    if (resting) return
    resting = true
    setTimeout(() => (resting = false), ms)
    fn(...args)
  }
}
