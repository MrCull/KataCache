export type RouteParams<Path extends string> =
  Path extends `${infer First}/${infer Rest}` ? (First extends `:${infer Name}` ? Name : RouteParams<Rest>)
  : Path extends `:${infer Name}` ? Name
  : never
