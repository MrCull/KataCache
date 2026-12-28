export type RouteParams<Path extends string> =
  Path extends `${infer First}/${infer Rest}` ? RouteParams<First> | RouteParams<Rest>
  : Path extends `:${infer Name}` ? Name
  : never
