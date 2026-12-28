export function curry(fn: (...args: any[]) => any): ((...args: any[]) => any) {
  const collect = (args: any[]): any =>
    args.length >= fn.length ? fn(...args) : (...more: any[]) => collect([...args, ...more])
  return (...args) => collect(args)
}
