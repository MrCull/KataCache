import { describe, expect, it } from 'vitest'
import { resolve } from 'node:path'
import { loadAll } from './load.ts'
import { challengeSource, programSource } from './csharp.ts'

describe('C# reference harness generation', async () => {
  const { challenges } = await loadAll(resolve(import.meta.dirname, '../../../challenges'))
  const byId = (id: string) => challenges.find((c) => c.meta.id === id)!

  it('wraps each reference in its own Solution class and calls the PascalCase method', () => {
    const src = challengeSource(byId('pair-sum'))
    expect(src).toContain('namespace Challenge_pair_sum')
    expect(src).toContain('public class Solution')
    expect(src).toContain('new Solution().PairSum(Codec.Json<int[]>(a[0]), Codec.Json<int>(a[1]))')
  })

  it('decodes lists and trees into nodes', () => {
    expect(challengeSource(byId('reverse-a-list'))).toContain('ReverseList(Codec.List(a[0]))')
    expect(challengeSource(byId('tree-depth'))).toContain('TreeDepth(Codec.Tree(a[0]))')
  })

  it('registers every challenge in the program', () => {
    const program = programSource(challenges)
    for (const c of challenges) expect(program).toContain(`["${c.meta.id}"] =`)
    expect(program).toContain('using System.Collections.Generic;')
  })

  it('compiles each starter style beside the reference', () => {
    const src = challengeSource(byId('pair-sum'))
    expect(src).toContain('public class Starter_standard')
    expect(src).toContain('public class Starter_arrow')
    expect(src).toContain('public int[] PairSum(int[] numbers, int target) =>')
    expect(src).toMatch(/\{\n\s*throw new NotImplementedException\(\);\n\s*\}/)
  })
})
