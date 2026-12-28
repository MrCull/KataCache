export function once(fn) {
  let result
  return (...args) => (result = result || fn(...args))
}
