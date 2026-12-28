export function throttle(fn, ms) {
  let timer
  return (...args) => {
    timer ??= setTimeout(() => {
      timer = undefined
      fn(...args)
    }, ms)
  }
}
