type Name<Part> = Part extends `:${infer N}` ? N : never
export type RouteParams<Path extends string> = Path extends `${infer First}/${infer Rest}` ? Name<First> | RouteParams<Rest> : Name<Path>
