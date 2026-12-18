import { expect, it } from 'vitest'
import { pythonStarter } from './python.ts'

it('generates typed Python signatures and distinguishes nodes from lists', () => {
  expect(pythonStarter({
    kind: 'function', name: 'levelOrder', parameters: [{ name: 'treeRoot', type: 'tree<int32>' }], returns: 'int32[][]',
  })).toContain('def level_order(tree_root: TreeNode | None) -> list[list[int]]:')
  expect(pythonStarter({
    kind: 'class', name: 'Dictionary', constructor: [], methods: [{ name: 'hasPrefix', parameters: [{ name: 'prefix', type: 'string' }], returns: 'boolean' }],
  })).toContain('    def has_prefix(self, prefix: str) -> bool:')
})
