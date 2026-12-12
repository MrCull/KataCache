/**
 * The value types a challenge signature may use, and strict runtime checks.
 *
 * Grammar: a scalar (`boolean`, `int32`, `string`) followed by zero or more
 * `[]` suffixes, e.g. `int32[]`, `int32[][]`, `string[]`. Nullable values,
 * tuples, records, big integers and structured codecs (trees, lists, graphs)
 * arrive with the challenges that need them.
 */

export const SCALARS = ['boolean', 'int32', 'string'] as const
export type Scalar = (typeof SCALARS)[number]

export type ValueType = { scalar: Scalar; depth: number }

const INT32_MIN = -(2 ** 31)
const INT32_MAX = 2 ** 31 - 1

export function parseType(text: string): ValueType | null {
  const match = /^(boolean|int32|string)((?:\[\])*)$/.exec(text)
  if (!match) return null
  return { scalar: match[1] as Scalar, depth: (match[2] ?? '').length / 2 }
}

export function formatType(type: ValueType): string {
  return type.scalar + '[]'.repeat(type.depth)
}

function checkScalar(scalar: Scalar, value: unknown): boolean {
  switch (scalar) {
    case 'boolean':
      return typeof value === 'boolean'
    case 'int32':
      return typeof value === 'number' && Number.isInteger(value) && value >= INT32_MIN && value <= INT32_MAX
    case 'string':
      return typeof value === 'string'
  }
}

/**
 * Returns null when `value` conforms to `type`, otherwise a short description
 * of the first problem with a JSON-path-like location.
 */
export function checkValue(type: ValueType, value: unknown, path = '$'): string | null {
  if (type.depth === 0) {
    return checkScalar(type.scalar, value) ? null : `${path}: expected ${type.scalar}, got ${describe(value)}`
  }
  if (!Array.isArray(value)) return `${path}: expected ${formatType(type)}, got ${describe(value)}`
  const inner = { scalar: type.scalar, depth: type.depth - 1 }
  for (let i = 0; i < value.length; i++) {
    const problem = checkValue(inner, value[i], `${path}[${i}]`)
    if (problem) return problem
  }
  return null
}

export function describe(value: unknown): string {
  if (value === null) return 'null'
  if (value === undefined) return 'undefined'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number' && !Number.isInteger(value)) return `non-integer number ${value}`
  if (typeof value === 'number') return `number ${value}`
  return typeof value
}

/** TypeScript spelling used by starters and declarations. */
export function tsType(type: ValueType): string {
  const base = type.scalar === 'int32' ? 'number' : type.scalar
  return base + '[]'.repeat(type.depth)
}

/** C# spelling used by starters and the harness. */
export function csType(type: ValueType): string {
  const base = type.scalar === 'int32' ? 'int' : type.scalar === 'boolean' ? 'bool' : 'string'
  return base + '[]'.repeat(type.depth)
}
