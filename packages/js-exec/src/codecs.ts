/**
 * Guest-side codecs: JavaScript evaluated *inside* QuickJS before the learner's
 * module, so the host never walks guest objects. JSON cases become real
 * ListNode/TreeNode objects on the way in; returned nodes become plain arrays
 * on the way out (lists head-to-tail, trees level order with nulls).
 *
 * Browser-safe: no QuickJS import, so the app can share the codec names.
 */

export type Codec = 'json' | 'list' | 'tree'
export type Codecs = { params: Codec[]; returns: Codec }

/** Largest list or tree we'll encode; also the cycle/runaway guard. */
export const MAX_NODES = 200_000

const CLASSES = {
  list: `class ListNode {
    constructor(val = 0, next = null) { this.val = val; this.next = next }
  }
  globalThis.ListNode = ListNode`,
  tree: `class TreeNode {
    constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right }
  }
  globalThis.TreeNode = TreeNode`,
}

/**
 * Returns source for an expression that defines only the helper classes this
 * signature needs and evaluates to `{ decodeArgs(json), encode(value) }`.
 */
export function codecPrelude(codecs: Codecs): string {
  const used = new Set<Codec>([...codecs.params, codecs.returns])
  return `(() => {
  ${used.has('list') ? CLASSES.list : ''}
  ${used.has('tree') ? CLASSES.tree : ''}
  const MAX = ${MAX_NODES}
  const codecs = ${JSON.stringify(codecs)}

  const decode = {
    json: (v) => v,
    list: (values) => {
      let head = null
      for (let i = values.length - 1; i >= 0; i--) head = new ListNode(values[i], head)
      return head
    },
    tree: (values) => {
      if (values.length === 0) return null
      const root = new TreeNode(values[0])
      const queue = [root]
      let i = 1
      for (let q = 0; q < queue.length && i < values.length; q++) {
        const node = queue[q]
        if (i < values.length && values[i] !== null) queue.push((node.left = new TreeNode(values[i])))
        i++
        if (i < values.length && values[i] !== null) queue.push((node.right = new TreeNode(values[i])))
        i++
      }
      return root
    },
  }

  const encode = {
    json: (v) => v,
    list: (head) => {
      const out = []
      const seen = new Set()
      for (let node = head; node !== null; node = node.next) {
        if (!(node instanceof ListNode)) throw new TypeError('Expected a ListNode or null, got ' + (node === undefined ? 'undefined' : typeof node) + '.')
        if (seen.has(node)) throw new Error('The returned list loops back on itself (it has a cycle).')
        if (out.length >= MAX) throw new Error('The returned list is longer than ' + MAX + ' nodes.')
        seen.add(node)
        out.push(node.val)
      }
      return out
    },
    tree: (root) => {
      const out = []
      const seen = new Set()
      const queue = [root]
      for (let q = 0; q < queue.length; q++) {
        const node = queue[q]
        if (node === null) { out.push(null); continue }
        if (!(node instanceof TreeNode)) throw new TypeError('Expected a TreeNode or null, got ' + (node === undefined ? 'undefined' : typeof node) + '.')
        if (seen.has(node)) throw new Error('The returned tree reaches the same node twice, so it is not a tree.')
        if (seen.size >= MAX) throw new Error('The returned tree has more than ' + MAX + ' nodes.')
        seen.add(node)
        out.push(node.val)
        queue.push(node.left, node.right)
      }
      while (out.length && out[out.length - 1] === null) out.pop()
      return out
    },
  }

  return Object.freeze({
    decodeArgs: (json) => JSON.parse(json).map((value, i) => decode[codecs.params[i]](value)),
    encode: (value) => encode[codecs.returns](value),
  })
})()`
}
