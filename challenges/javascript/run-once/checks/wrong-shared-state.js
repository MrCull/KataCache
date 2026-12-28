let hasRun = false
let result
export const once = (fn) => (...args) => {
  if (!hasRun) {
    hasRun = true
    result = fn(...args)
  }
  return result
}
