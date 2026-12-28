export function flatten(values: unknown[]): unknown[] {
  const flat: unknown[] = []
  const visit = (list: unknown[]) => {
    for (const value of list) {
      if (Array.isArray(value)) visit(value)
      else flat.push(value)
    }
  }
  visit(values)
  return flat
}
