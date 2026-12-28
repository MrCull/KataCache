export type MyPick<T, K extends keyof T> = { [P in string & K]: T[P] }
