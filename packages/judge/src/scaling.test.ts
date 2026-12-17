import { describe, expect, it } from 'vitest'
import { validateCases, validateMeta, type ChallengeMeta, type TestCase } from './challenge.ts'
import { judgeSuite, type CaseReport } from './judge.ts'
import { goalGrowth, scalingMessage, scalingNote, type Scaling } from './scaling.ts'

const scaling: Scaling = { goal: 'n', small: { case: 'small', n: 500 }, large: { case: 'large', n: 2000 } }
const passed = (small: number | undefined, large: number | undefined) => [
  { caseId: 'small', verdict: 'passed', ...(small === undefined ? {} : { steps: small }) },
  { caseId: 'large', verdict: 'passed', ...(large === undefined ? {} : { steps: large }) },
]

describe('scalingNote', () => {
  it('flags work that grows like n² against an O(n) goal', () => {
    const note = scalingNote(scaling, passed(12, 200))
    expect(note).toMatchObject({ goal: 'n', inputGrowth: 4, goalGrowth: 4, power: 2 })
    expect(scalingMessage(note!)).toBe(
      "Your solution's work grew about 17× when the input grew 4×, which is how n² grows. The goal is O(n), which allows about 4×. This note doesn't change your score.",
    )
  })

  it('says nothing when the work grows within the margin', () => {
    // 2.5 × 4 = 10 is the most it allows.
    expect(scalingNote(scaling, passed(20, 200))).toBeNull()
    expect(scalingNote(scaling, passed(100, 400))).toBeNull()
  })

  it('says nothing when the large case did too little work to measure', () => {
    expect(scalingNote(scaling, passed(0, 19))).toBeNull()
    expect(scalingNote(scaling, passed(0, 20))).not.toBeNull()
  })

  it('says nothing without step counts (C#) or when either case failed', () => {
    expect(scalingNote(scaling, passed(undefined, undefined))).toBeNull()
    expect(scalingNote(scaling, [{ caseId: 'small', verdict: 'passed', steps: 1 }, { caseId: 'large', verdict: 'wrong-answer', steps: 500 }])).toBeNull()
    expect(scalingNote(undefined, passed(1, 500))).toBeNull()
  })

  it('names no power when the growth sits between two', () => {
    // 4^2.5 = 32: neither n² nor n³.
    expect(scalingNote(scaling, passed(10, 320))).toMatchObject({ power: null })
  })

  it('predicts growth from the goal', () => {
    expect(goalGrowth({ ...scaling, goal: 'n^2' })).toBe(16)
    expect(goalGrowth({ ...scaling, goal: 'n log n' })).toBeCloseTo(4.89, 2)
  })
})

const meta: ChallengeMeta = {
  schemaVersion: 1,
  id: 'biggest',
  revision: 1,
  track: 'algorithms',
  title: 'Biggest',
  summary: 'Find the biggest value.',
  aliases: [],
  difficulty: 'easy',
  topics: ['arrays'],
  languages: ['javascript'],
  entry: { kind: 'function', name: 'biggest', parameters: [{ name: 'numbers', type: 'int32[]' }], returns: 'int32' },
  comparison: { kind: 'exact' },
  scaling,
  provenance: { kind: 'original', licence: 'MIT' },
}

describe('scaling in challenge.json and cases.json', () => {
  it('accepts a valid scaling block', () => {
    expect(validateMeta(meta).problems).toEqual([])
  })

  it('rejects sizes too close together, unknown goals and non-function challenges', () => {
    const close = { ...meta, scaling: { ...scaling, large: { case: 'large', n: 1000 } } }
    expect(validateMeta(close).problems.map((p) => p.path)).toEqual(['$.scaling.large.n'])
    expect(validateMeta({ ...meta, scaling: { ...scaling, goal: 'n^3' } }).problems.map((p) => p.path)).toEqual(['$.scaling.goal'])
    const query = { ...meta, track: 'query-labs', languages: ['csharp'], entry: { kind: 'query', name: 'q', model: 'store-v1', returns: 'CustomerSummary', startFrom: null } }
    expect(validateMeta(query).problems.map((p) => p.path)).toContain('$.scaling')
  })

  const cases: TestCase[] = [
    { id: 'a', group: 'example', args: [[1]], expected: 1 },
    { id: 'b', group: 'example', args: [[2]], expected: 2 },
    ...Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, group: 'submit' as const, args: [[i]], expected: i })),
    { id: 'small', group: 'submit', args: [[1, 2]], expected: 2 },
    { id: 'large', group: 'submit', args: [[1, 2, 3]], expected: 3 },
  ]

  it('needs both named cases, in the submit group', () => {
    expect(validateCases(cases, meta).problems).toEqual([])
    const missing = cases.filter((c) => c.id !== 'large')
    expect(validateCases([...missing, { ...cases[2]!, id: 'extra' }], meta).problems[0]?.message).toContain('no case "large"')
    const example = cases.map((c) => (c.id === 'small' ? { ...c, group: 'example' } : c))
    expect(validateCases(example, meta).problems[0]?.message).toContain('must be in the "submit" group')
  })

  it('adds the note to the suite result without changing the score', () => {
    const reports: CaseReport[] = cases.map((c) => ({
      caseId: c.id,
      outcome: 'returned',
      value: c.expected,
      stdout: '',
      durationMs: 1,
      steps: c.id === 'small' ? 10 : c.id === 'large' ? 300 : 0,
    }))
    const result = judgeSuite(meta, cases, reports)
    expect(result.score).toBe(100)
    expect(result.scaling).toMatchObject({ power: null, workGrowth: 30 })
    const calm = judgeSuite(meta, cases, reports.map((r) => (r.caseId === 'large' ? { ...r, steps: 30 } : r)))
    expect(calm.scaling).toBeUndefined()
  })
})
