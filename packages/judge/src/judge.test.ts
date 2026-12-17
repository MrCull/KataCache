import { describe, expect, it } from 'vitest'
import { validateCases, validateMeta, type ChallengeMeta } from './challenge.ts'
import { judgeSuite, scoreOf } from './judge.ts'
import { starters } from './starters.ts'
import { checkValue, parseType } from './types.ts'

const meta: ChallengeMeta = {
  schemaVersion: 1,
  id: 'pair-sum',
  revision: 1,
  track: 'algorithms',
  title: 'Pair sum',
  summary: 'Find two positions.',
  aliases: ['two sum'],
  difficulty: 'easy',
  topics: ['arrays'],
  languages: ['javascript', 'typescript'],
  entry: {
    kind: 'function',
    name: 'pairSum',
    parameters: [
      { name: 'numbers', type: 'int32[]' },
      { name: 'target', type: 'int32' },
    ],
    returns: 'int32[]',
  },
  comparison: { kind: 'exact' },
  provenance: { kind: 'original', licence: 'MIT' },
}

describe('types', () => {
  it('parses supported types only', () => {
    expect(parseType('int32[][]')).toEqual({ kind: 'json', scalar: 'int32', depth: 2 })
    expect(parseType('list<int32>')).toEqual({ kind: 'list', scalar: 'int32' })
    expect(parseType('tree<int32>')).toEqual({ kind: 'tree', scalar: 'int32' })
    expect(parseType('list<int32[]>')).toBeNull()
    expect(parseType('float')).toBeNull()
    expect(parseType('int32[')).toBeNull()
  })
  it('checks int32 bounds and integrality', () => {
    const t = parseType('int32[]')!
    expect(checkValue(t, [1, -2])).toBeNull()
    expect(checkValue(t, [1.5])).toContain('$[0]')
    expect(checkValue(t, [2 ** 31])).toContain('$[0]')
    expect(checkValue(t, 'nope')).toContain('expected int32[]')
  })
})

describe('tree values', () => {
  const tree = parseType('tree<int32>')!
  it('accepts canonical level order', () => {
    for (const t of [[], [1], [1, null, 2], [5, 3, 8, null, 4, 7]]) expect(checkValue(tree, t)).toBeNull()
  })
  it('rejects a null root, trailing nulls and orphans', () => {
    expect(checkValue(tree, [null])).toContain('root')
    expect(checkValue(tree, [1, 2, null])).toContain('trailing')
    expect(checkValue(tree, [1, null, null, 4])).toContain('no parent')
    expect(checkValue(tree, [1, 'x'])).toContain('expected int32 or null')
  })
})

describe('validateMeta', () => {
  it('accepts the Pair sum metadata', () => {
    expect(validateMeta(meta, 'pair-sum').problems).toEqual([])
  })
  it('accepts an optional kebab-case icon name', () => {
    expect(validateMeta({ ...meta, icon: 'coins' }, 'pair-sum').problems).toEqual([])
    expect(validateMeta({ ...meta, icon: 'Coins' }, 'pair-sum').problems.map((p) => p.path)).toEqual(['$.icon'])
  })

  it('reports unknown fields, bad ids and a folder mismatch', () => {
    const { problems } = validateMeta({ ...meta, id: 'Pair_Sum', colour: 'red' }, 'pair-sum')
    const paths = problems.map((p) => p.path)
    expect(paths).toContain('$.colour')
    expect(paths).toContain('$.id')
  })
  it('requires a source for adapted content', () => {
    const { problems } = validateMeta({ ...meta, provenance: { kind: 'adapted', licence: 'MIT' } }, 'pair-sum')
    expect(problems.map((p) => p.path)).toContain('$.provenance.source')
  })
  it('accepts banned C# namespaces, but not System or malformed names', () => {
    expect(validateMeta({ ...meta, bannedNamespaces: ['System.Linq'] }, 'pair-sum').problems).toEqual([])
    const { problems } = validateMeta({ ...meta, bannedNamespaces: ['System', 'linq'] }, 'pair-sum')
    expect(problems.map((p) => p.path)).toEqual(['$.bannedNamespaces[0]', '$.bannedNamespaces[1]'])
  })
})

describe('validateCases', () => {
  const ok = (i: number, group: 'example' | 'submit') => ({ id: `c${i}`, group, args: [[1, 2], 3], expected: [0, 1] })
  const ten = [ok(0, 'example'), ok(1, 'example'), ...Array.from({ length: 8 }, (_, i) => ok(i + 2, 'submit'))]
  it('accepts a well-formed suite', () => {
    expect(validateCases(ten, meta).problems).toEqual([])
  })
  it('rejects wrong argument types, duplicate ids and thin suites', () => {
    const bad = [...ten, { id: 'c0', group: 'submit', args: [[1.5], 3], expected: [] }]
    const messages = validateCases(bad, meta).problems.map((p) => `${p.path} ${p.message}`)
    expect(messages.some((m) => m.includes('$[10].id is duplicated'))).toBe(true)
    expect(messages.some((m) => m.includes('$[10].args[0][0]'))).toBe(true)
    expect(validateCases(ten.slice(0, 5), meta).problems.map((p) => p.message)).toContain(
      'needs at least eight cases in the "submit" group',
    )
  })
})

describe('judgeSuite', () => {
  const cases = [
    { id: 'a', group: 'example' as const, args: [[4, 6], 10], expected: [0, 1] },
    { id: 'b', group: 'submit' as const, args: [[5], 10], expected: [] },
    { id: 'c', group: 'submit' as const, args: [[1, 2], 9], expected: [] },
  ]
  it('scores floor(100 × passed / total) and explains each failure', () => {
    const result = judgeSuite(meta, cases, [
      { caseId: 'a', outcome: 'returned', value: [0, 1], stdout: '', durationMs: 1 },
      { caseId: 'b', outcome: 'returned', value: [0, 0], stdout: '', durationMs: 1 },
      { caseId: 'c', outcome: 'returned', value: [0.5], stdout: '', durationMs: 1 },
    ])
    expect(result.score).toBe(33)
    expect(result.cases.map((c) => c.verdict)).toEqual(['passed', 'wrong-answer', 'invalid-output'])
    expect(result.cases[1]).toMatchObject({ args: [[5], 10], expected: [], actual: [0, 0] })
  })
  it('counts missing reports as not run, and ignores duplicate reports', () => {
    const result = judgeSuite(meta, cases, [
      { caseId: 'a', outcome: 'returned', value: [0, 1], stdout: '', durationMs: 1 },
      { caseId: 'a', outcome: 'returned', value: [9, 9], stdout: '', durationMs: 1 },
    ])
    expect(result.cases.map((c) => c.verdict)).toEqual(['passed', 'not-run', 'not-run'])
  })
  it('uses the scoring examples from the brief', () => {
    expect(scoreOf(8, 10)).toBe(80)
    expect(scoreOf(10, 10)).toBe(100)
    expect(scoreOf(2, 3)).toBe(66)
  })
})

describe('starters', () => {
  it('generates idiomatic signatures for each language', () => {
    const s = starters({ ...meta, languages: ['javascript', 'typescript', 'csharp'] })
    expect(s.typescript).toContain('export function pairSum(numbers: number[], target: number): number[]')
    expect(s.javascript).toContain('@param {number[]} numbers')
    expect(s.csharp).toContain('public int[] PairSum(int[] numbers, int target)')
    expect(s.csharp!.startsWith('using System;\n\n')).toBe(true)
  })
})
