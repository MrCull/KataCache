export type RouteParams<Path extends string> =
  Path extends `${string}:${infer Name}/${infer Rest}` ? Name | RouteParams<`/${Rest}`>
  : Path extends `${string}:${infer Name}` ? Name
  : never
