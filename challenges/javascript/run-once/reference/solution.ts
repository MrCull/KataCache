export function once<A extends unknown[], R>(fn: (...args: A) => R): ((...args: A) => R) {
  let hasRun = false
  let result: R
  return (...args) => {
    if (!hasRun) {
      hasRun = true
      result = fn(...args)
    }
    return result
  }
}
