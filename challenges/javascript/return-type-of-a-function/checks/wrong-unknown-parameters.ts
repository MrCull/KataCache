export type MyReturnType<F extends (...args: any[]) => unknown> = F extends (...args: unknown[]) => infer R ? R : never
