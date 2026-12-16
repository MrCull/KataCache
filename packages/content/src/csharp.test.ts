import { describe, expect, it } from 'vitest'
import { resolve } from 'node:path'
import { loadAll } from './load.ts'
import { challengeFiles, challengeSource, programSource } from './csharp.ts'

describe('C# reference harness generation', async () => {
  const { challenges } = await loadAll(resolve(import.meta.dirname, '../../../challenges'))
  const byId = (id: string) => challenges.find((c) => c.meta.id === id)!

  it('wraps each reference in its own Solution class and calls the PascalCase method', () => {
    const src = challengeSource(byId('pair-sum'))
    expect(src).toContain('namespace Challenge_pair_sum')
    expect(src).toContain('public class Solution')
    expect(src).toContain('new Solution().PairSum(Codec.Json<int[]>(a[0]), Codec.Json<int>(a[1]))')
  })

  it("puts the reference's own usings at the top of its file, outside the class", () => {
    const src = challengeSource(byId('pair-sum'))
    expect(src.startsWith('using System;\nusing System.Collections.Generic;\n\nnamespace Challenge_pair_sum')).toBe(true)
    expect(src).toContain('        public int[] PairSum(')
  })

  it('decodes lists and trees into nodes', () => {
    expect(challengeSource(byId('reverse-a-list'))).toContain('ReverseList(Codec.List(a[0]))')
    expect(challengeSource(byId('tree-depth'))).toContain('TreeDepth(Codec.Tree(a[0]))')
  })

  it('registers every challenge in the program, which holds no challenge code', () => {
    const program = programSource(challenges)
    for (const c of challenges) expect(program).toContain(`["${c.meta.id}"] =`)
    expect(program).toContain('using System.Collections.Generic;')
    expect(program).not.toContain('public class Solution')
  })

  it('compiles each starter style in a file of its own, with only the starter’s usings', () => {
    const files = challengeFiles(byId('pair-sum'))
    const standard = files['Challenge_pair_sum_Starter_standard.cs']!
    const arrow = files['Challenge_pair_sum_Starter_arrow.cs']!
    expect(standard.startsWith('using System;\n\nnamespace Challenge_pair_sum.Starters')).toBe(true)
    expect(standard).toContain('public class Starter_standard')
    // As learners get it: the build proves the starter compiles unchanged.
    expect(standard).toMatch(/\{\n\s*\/\/ Your code here\n\s*return \[\];\n\s*\}/)
    expect(arrow).toContain('public int[] PairSum(int[] numbers, int target) =>')
    expect(files['Challenge_pair_sum.cs']).not.toContain('Starter_')
  })
})
