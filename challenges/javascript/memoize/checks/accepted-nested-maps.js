const RESULT = Symbol('result')
export function memoize(fn) {
  const root = new Map()
  return (...args) => {
    let node = root
    for (const arg of args) {
      if (!node.has(arg)) node.set(arg, new Map())
      node = node.get(arg)
    }
    if (!node.has(RESULT)) node.set(RESULT, fn(...args))
    return node.get(RESULT)
  }
}
