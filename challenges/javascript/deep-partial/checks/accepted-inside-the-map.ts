type Whole = ((...args: any[]) => unknown) | readonly unknown[] | string | number | boolean | null | undefined
export type DeepPartial<T> = T extends Whole ? T : { [K in keyof T]?: DeepPartial<T[K]> }
