/**
 * Helpers for writing larger cases by script instead of by hand. They produce
 * the exact JSON encodings cases.json uses (see docs/authoring.md#value-types).
 *
 *   node -e "import('./packages/content/src/cases.ts').then(({ fullTree }) => console.log(JSON.stringify(fullTree(4))))"
 */

/** A tree node for building trees in code before encoding them. */
export type Node = { val: number; left?: Node | null; right?: Node | null }

/** Level order with nulls for gaps, trailing nulls trimmed. */
export function encodeTree(root: Node | null): (number | null)[] {
  const out: (number | null)[] = []
  const queue: (Node | null | undefined)[] = [root]
  for (let q = 0; q < queue.length; q++) {
    const node = queue[q]
    if (!node) {
      out.push(null)
      continue
    }
    out.push(node.val)
    queue.push(node.left ?? null, node.right ?? null)
  }
  while (out.length && out.at(-1) === null) out.pop()
  return out
}

/** A chain of `n` nodes valued 1..n, each child on the given side. */
export function chainTree(n: number, side: 'left' | 'right' | 'zigzag'): (number | null)[] {
  if (n === 0) return []
  const root: Node = { val: 1 }
  let current = root
  for (let k = 2; k <= n; k++) {
    const next: Node = { val: k }
    const goLeft = side === 'left' || (side === 'zigzag' && k % 2 === 0)
    if (goLeft) current.left = next
    else current.right = next
    current = next
  }
  return encodeTree(root)
}

/** A complete tree with every level full, valued 1..2^depth−1 in level order. */
export function fullTree(depth: number): number[] {
  return Array.from({ length: 2 ** depth - 1 }, (_, i) => i + 1)
}

/** Deterministic pseudo-random int32s in [min, max], for reproducible large cases. */
export function seededInts(count: number, seed: number, min = -1_000_000, max = 1_000_000): number[] {
  let state = seed >>> 0 || 1
  const next = () => {
    // xorshift32
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 2 ** 32
  }
  return Array.from({ length: count }, () => min + Math.floor(next() * (max - min + 1)))
}
