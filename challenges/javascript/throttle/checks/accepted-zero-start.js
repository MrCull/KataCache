export function throttle(fn, ms) {
  let last = 0
  return function (...args) {
    if (Date.now() - last >= ms) {
      last = Date.now()
      fn.apply(this, args)
    }
  }
}
