export type RouteParams<Path extends string> = Path extends `${string}/:${infer Name}/${infer Rest}` ? Name | RouteParams<`/${Rest}`> : never
