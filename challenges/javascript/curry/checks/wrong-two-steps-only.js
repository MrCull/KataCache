export const curry = (fn) => (...args) => (args.length >= fn.length ? fn(...args) : (...rest) => fn(...args, ...rest))
