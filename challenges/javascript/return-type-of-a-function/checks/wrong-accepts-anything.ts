export type MyReturnType<F> = F extends (...args: any[]) => infer R ? R : never
