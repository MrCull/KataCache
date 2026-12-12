import { describe, expect, it } from 'vitest'
import { levelOrderDepth } from './check.ts'

describe('levelOrderDepth', () => {
  it('measures level-order trees, including gaps and chains', () => {
    expect(levelOrderDepth([])).toBe(0)
    expect(levelOrderDepth([1])).toBe(1)
    expect(levelOrderDepth([1, 2, 3])).toBe(2)
    expect(levelOrderDepth([8, 4, 12, null, 6, 10])).toBe(3)
    expect(levelOrderDepth([1, null, 2, null, 3, null, 4])).toBe(4)
    expect(levelOrderDepth([1, 2, null, 3, null, 4])).toBe(4)
  })
})
