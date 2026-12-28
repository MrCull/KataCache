export function debounce(fn, ms) {
  let latest = 0
  return (...args) => {
    const mine = ++latest
    setTimeout(() => {
      if (mine === latest) fn(...args)
    }, ms)
  }
}
