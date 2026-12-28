export type MyReturnType<F extends (...args: any[]) => unknown> = F extends () => infer R ? R : never
