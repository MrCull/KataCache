export function once(fn) {
  let hasRun = false
  let result
  return (...args) => {
    if (!hasRun) {
      hasRun = true
      result = fn(...args)
    }
    return result
  }
}
