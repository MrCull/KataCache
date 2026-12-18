/**
 * The value types a challenge signature may use, and strict runtime checks.
 *
 * Grammar:
 *   json   = scalar ("[]")*          e.g. int32, int32[], string[][]
 *   list   = "list<" scalar ">"      a singly linked list (ListNode | null)
 *   tree   = "tree<" scalar ">"      a binary tree (TreeNode | null)
 *   scalar = boolean | int32 | string
 *
 * In cases.json every value is plain JSON. A list is its values from head to
 * tail (`[]` is an empty list). A tree is level order with `null` for missing
 * children, trailing nulls trimmed (`[]` is an empty tree). The runtime
 * builds real nodes from that and encodes returned nodes back the same way.
 */

export const SCALARS = ['boolean', 'int32', 'string'] as const
export type Scalar = (typeof SCALARS)[number]

export type ValueType =
  | { kind: 'json'; scalar: Scalar; depth: number }
  | { kind: 'list'; scalar: Scalar }
  | { kind: 'tree'; scalar: Scalar }

/** How the runtime moves a value across: plain JSON, or decoded into nodes. */
export type Codec = 'json' | 'list' | 'tree'

const INT32_MIN = -(2 ** 31)
const INT32_MAX = 2 ** 31 - 1

export function parseType(text: string): ValueType | null {
  const node = /^(list|tree)<(boolean|int32|string)>$/.exec(text)
  if (node) return { kind: node[1] as 'list' | 'tree', scalar: node[2] as Scalar }
  const match = /^(boolean|int32|string)((?:\[\])*)$/.exec(text)
  if (!match) return null
  return { kind: 'json', scalar: match[1] as Scalar, depth: (match[2] ?? '').length / 2 }
}

export function formatType(type: ValueType): string {
  return type.kind === 'json' ? type.scalar + '[]'.repeat(type.depth) : `${type.kind}<${type.scalar}>`
}

export function codecOf(type: ValueType): Codec {
  return type.kind
}

/** Runtime helper classes a signature needs (they're only defined when needed). */
export function helpersFor(types: ValueType[]): ('ListNode' | 'TreeNode')[] {
  const out = new Set<'ListNode' | 'TreeNode'>()
  for (const t of types) {
    if (t.kind === 'list') out.add('ListNode')
    if (t.kind === 'tree') out.add('TreeNode')
  }
  return [...out].sort()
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
  if (type.kind === 'list') {
    if (!Array.isArray(value)) return `${path}: expected a list (array of values), got ${describe(value)}`
    for (let i = 0; i < value.length; i++)
      if (!checkScalar(type.scalar, value[i])) return `${path}[${i}]: expected ${type.scalar}, got ${describe(value[i])}`
    return null
  }
  if (type.kind === 'tree') return checkTree(type.scalar, value, path)
  if (type.depth === 0) {
    return checkScalar(type.scalar, value) ? null : `${path}: expected ${type.scalar}, got ${describe(value)}`
  }
  if (!Array.isArray(value)) return `${path}: expected ${formatType(type)}, got ${describe(value)}`
  const inner: ValueType = { kind: 'json', scalar: type.scalar, depth: type.depth - 1 }
  for (let i = 0; i < value.length; i++) {
    const problem = checkValue(inner, value[i], `${path}[${i}]`)
    if (problem) return problem
  }
  return null
}

/** Level order with nulls: every entry must have a parent slot, and no trailing nulls. */
function checkTree(scalar: Scalar, value: unknown, path: string): string | null {
  if (!Array.isArray(value)) return `${path}: expected a tree (level-order array), got ${describe(value)}`
  if (value.length === 0) return null
  if (value[0] === null) return `${path}[0]: a non-empty tree needs a root value`
  if (value.at(-1) === null) return `${path}: trailing nulls must be trimmed`
  let slots = 1 // child slots opened by non-null nodes so far, including the root
  for (let i = 0; i < value.length; i++) {
    if (i >= slots) return `${path}[${i}]: has no parent (too many entries for the nodes above)`
    const v = value[i]
    if (v === null) continue
    if (!checkScalar(scalar, v)) return `${path}[${i}]: expected ${scalar} or null, got ${describe(v)}`
    slots += 2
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

function tsScalar(scalar: Scalar): string {
  return scalar === 'int32' ? 'number' : scalar
}

/** TypeScript spelling used by starters and declarations. */
export function tsType(type: ValueType): string {
  if (type.kind === 'list') return 'ListNode | null'
  if (type.kind === 'tree') return 'TreeNode | null'
  return tsScalar(type.scalar) + '[]'.repeat(type.depth)
}

/**
 * The simplest value of a type, which starters return so they compile and run
 * as written: the first run shows real test results, not a compile error.
 */
export function placeholderValue(type: ValueType, language: 'javascript' | 'typescript' | 'csharp' | 'python'): string {
  if (type.kind !== 'json') return language === 'python' ? 'None' : 'null'
  if (type.depth > 0) return '[]'
  if (type.scalar === 'int32') return '0'
  if (type.scalar === 'boolean') return language === 'python' ? 'False' : 'false'
  if (language === 'python') return '""'
  return language === 'csharp' ? '""' : "''"
}

/** Python's spelling of a camelCase name: `pairSum` → `pair_sum`. The Python runner calls the learner's code by it. */
export const snakeCase = (name: string) => name.replace(/(?<!^)(?=[A-Z])/g, '_').toLowerCase()

/** Python spelling (a type hint) used by starters. */
export function pyType(type: ValueType): string {
  if (type.kind === 'list') return 'ListNode | None'
  if (type.kind === 'tree') return 'TreeNode | None'
  const base = type.scalar === 'int32' ? 'int' : type.scalar === 'boolean' ? 'bool' : 'str'
  let text = base
  for (let i = 0; i < type.depth; i++) text = `list[${text}]`
  return text
}

/** C# spelling used by starters and the harness. */
export function csType(type: ValueType): string {
  if (type.kind === 'list') return 'ListNode?'
  if (type.kind === 'tree') return 'TreeNode?'
  const base = type.scalar === 'int32' ? 'int' : type.scalar === 'boolean' ? 'bool' : 'string'
  return base + '[]'.repeat(type.depth)
}

/** Ambient declarations for the helper classes, for TypeScript checking and JS completion. */
export const HELPER_DECLARATIONS: Record<'ListNode' | 'TreeNode', string> = {
  ListNode: `/** A node in a singly linked list. */
declare class ListNode {
  val: number
  next: ListNode | null
  constructor(val?: number, next?: ListNode | null)
}`,
  TreeNode: `/** A node in a binary tree. */
declare class TreeNode {
  val: number
  left: TreeNode | null
  right: TreeNode | null
  constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null)
}`,
}
