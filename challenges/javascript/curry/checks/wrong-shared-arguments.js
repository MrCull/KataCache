export function curry(fn) {
  const args = []
  return function curried(...more) {
    args.push(...more)
    return args.length >= fn.length ? fn(...args.splice(0)) : curried
  }
}
