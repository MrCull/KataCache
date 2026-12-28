export type MyPick<T, _K extends keyof T> = { [P in keyof T]: T[P] }
