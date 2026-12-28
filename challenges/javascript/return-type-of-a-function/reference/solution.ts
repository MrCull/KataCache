export type MyReturnType<F extends (...args: any[]) => unknown> =
  F extends (...args: any[]) => infer R ? R : never
