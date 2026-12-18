import { describe, expect, it } from 'vitest'
import { parseSignature, scaffoldFiles } from './scaffold.ts'
import { chainTree, encodeTree, fullTree, seededInts } from './cases.ts'

describe('challenge:new', () => {
  it('parses a signature into an entry', () => {
    expect(parseSignature('treeDepth(root: tree<int32>): int32')).toEqual({
      kind: 'function',
      name: 'treeDepth',
      parameters: [{ name: 'root', type: 'tree<int32>' }],
      returns: 'int32',
    })
    expect(parseSignature('now(): string').parameters).toEqual([])
  })

  it('rejects unsupported types and malformed signatures', () => {
    expect(() => parseSignature('f(x: float): int32')).toThrow('Unsupported type "float"')
    expect(() => parseSignature('f(x): int32')).toThrow('expected "name: type"')
    expect(() => parseSignature('f x int32')).toThrow('Signature must look like')
  })

  it('creates every file with shaped placeholders and TODO markers', () => {
    const files = scaffoldFiles({ id: 'demo', title: 'Demo', signature: 'f(nums: int32[], flag: boolean): list<int32>' })
    expect(Object.keys(files).sort()).toEqual([
      'cases.json', 'challenge.json', 'explanation.md', 'hints.md', 'problem.md',
      'reference/solution.cs', 'reference/solution.java', 'reference/solution.js', 'reference/solution.py', 'reference/solution.ts',
    ])
    const cases = JSON.parse(files['cases.json']!)
    expect(cases).toHaveLength(10)
    expect(cases[0]).toMatchObject({ group: 'example', args: [[], false], expected: [] })
    expect(files['reference/solution.ts']).toContain('export function f(nums: number[], flag: boolean): ListNode | null')
    for (const text of Object.values(files)) expect(text).toMatch(/TODO|todo/)
  })
})

describe('case helpers', () => {
  it('encode trees exactly like cases.json', () => {
    expect(encodeTree({ val: 8, left: { val: 4, right: { val: 6 } }, right: { val: 12, left: { val: 10 } } })).toEqual([8, 4, 12, null, 6, 10])
    expect(chainTree(3, 'left')).toEqual([1, 2, null, 3])
    expect(chainTree(3, 'right')).toEqual([1, null, 2, null, 3])
    expect(fullTree(3)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(encodeTree(null)).toEqual([])
  })
  it('generate reproducible pseudo-random ints', () => {
    expect(seededInts(5, 42)).toEqual(seededInts(5, 42))
    expect(seededInts(5, 42)).not.toEqual(seededInts(5, 43))
    expect(seededInts(100, 7, -3, 3).every((n) => n >= -3 && n <= 3)).toBe(true)
  })
})
