export function curry(fn) {
  const collect = (args) => (args.length >= fn.length ? fn(...args) : (next) => collect([...args, next]))
  return collect([])
}
