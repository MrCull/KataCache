export function debounce(fn, ms) {
  let last = 0
  return (...args) => {
    if (Date.now() - last < ms) return
    last = Date.now()
    fn(...args)
  }
}
