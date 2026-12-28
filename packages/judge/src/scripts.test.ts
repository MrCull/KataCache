import { describe, expect, it } from 'vitest'
import { convertStyle, findBannedType, isStarter, judgeSuite, runShape, starterFor, tidyType, typeCheckFor, typeReport, validateCases, validateMeta, type ChallengeMeta, type TypesEntry } from './index.ts'

const base = {
  schemaVersion: 1, id: 'x', revision: 1, track: 'javascript', title: 'X', summary: 'X.', aliases: [], difficulty: 'easy', topics: ['closures'],
  languages: ['javascript', 'typescript'], comparison: { kind: 'exact' }, provenance: { kind: 'original', licence: 'MIT' },
}
const debounce = {
  ...base,
  entry: {
    kind: 'script', name: 'debounce', typeParameters: '<A extends unknown[]>',
    parameters: [{ name: 'fn', type: '(...args: A) => void' }, { name: 'ms', type: 'number' }], returns: '(...args: A) => void', placeholder: '() => {}', disabled: ['Promise.all'],
  },
}
const pick = { ...base, languages: ['typescript'], entry: { kind: 'types', name: 'MyPick', typeParameters: '<T, K extends keyof T>', banned: ['Pick'] } }
const emitter = { ...base, entry: { kind: 'script', name: 'Emitter', methods: [{ name: 'emit', parameters: [{ name: '...args', type: 'unknown[]' }], returns: 'number', placeholder: '0' }] } }

const problems = (value: unknown) => validateMeta(value).problems.map((p) => p.path)

describe('script and types entries', () => {
  it('accepts each kind', () => {
    for (const meta of [debounce, pick, emitter]) expect(problems(meta)).toEqual([])
  })

  it('refuses other languages, other tracks and typos', () => {
    expect(problems({ ...debounce, languages: ['javascript', 'python'] })).toEqual(['$.languages'])
    expect(problems({ ...pick, languages: ['javascript', 'typescript'] })).toEqual(['$.languages'])
    expect(problems({ ...debounce, track: 'algorithms' })).toEqual(['$.track'])
    expect(problems({ ...debounce, entry: { ...debounce.entry, disabled: ['alert(1)'] } })).toEqual(['$.entry.disabled'])
    expect(problems({ ...debounce, entry: { ...debounce.entry, returned: 'x' } })).toEqual(['$.entry.returned'])
  })

  it('checks that a case uses the learner’s code and returns something', () => {
    const meta = debounce as unknown as ChallengeMeta
    const paths = (code: unknown, expected: unknown = 1) => validateCases([{ id: 'a', group: 'example', args: [code], expected }], meta).problems.map((p) => p.path)
    expect(paths('return debounce(() => {}, 1)')).toEqual(['$', '$'])
    expect(paths('return 1')).toContain('$[0].args[0]')
    expect(paths('debounce(() => {}, 1)')).toContain('$[0].args[0]')
    expect(paths(7)).toContain('$[0].args')
  })

  it('writes starters that convert between styles, even when a function returns a function', () => {
    const meta = debounce as unknown as ChallengeMeta
    const standard = starterFor(meta, 'typescript')
    expect(standard).toBe('export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number): ((...args: A) => void) {\n  // Your code here\n  return () => {}\n}\n')
    const arrow = convertStyle(standard, 'typescript', 'debounce', 'arrow')!
    expect(arrow).toBe(starterFor(meta, 'typescript', 'arrow'))
    expect(convertStyle(arrow, 'typescript', 'debounce', 'standard')).toBe(standard)
    expect(isStarter(meta, 'typescript', arrow)).toBe(true)
    expect(starterFor(meta, 'javascript')).toContain(' * @template A\n * @param {(...args: A) => void} fn\n')
    expect(starterFor(emitter as unknown as ChallengeMeta, 'typescript')).toBe('export class Emitter {\n  emit(...args: unknown[]): number {\n    // Your code here\n    return 0\n  }\n}\n')
    expect(starterFor(pick as unknown as ChallengeMeta, 'typescript')).toBe('// Your code here\nexport type MyPick<T, K extends keyof T> = unknown\n')
  })

  it('tells the runner which built-ins are off', () => {
    expect(runShape(debounce as unknown as ChallengeMeta)).toEqual({ entry: 'debounce', codecs: { params: ['json'], returns: 'json' }, script: { disabled: ['Promise.all'] } })
  })
})

describe('checking types', () => {
  const entry = pick.entry as TypesEntry
  const cases = [
    { id: 'same', group: 'example' as const, args: ["MyPick<{ a: 1 }, 'a'>"], expected: '{ a: 1 }' },
    { id: 'refused', group: 'example' as const, args: ["MyPick<{ a: 1 }, 'b'>"], expected: null },
  ]

  it('puts each case on lines of its own, after the learner’s code', () => {
    const check = typeCheckFor('type A = 1\ntype B = 2', cases)
    const lines = check.source.split('\n')
    expect(lines[check.cases[0]!.got - 1]).toBe("type __Got0 = MyPick<{ a: 1 }, 'a'>")
    expect(lines[check.cases[0]!.same! - 1]).toContain('__Same<__Got0, { a: 1 }>')
    expect(lines[check.cases[1]!.got - 1]).toContain('__Got1')
    expect(check.cases[1]!.same).toBeNull()
    expect(check.source.slice(check.cases[1]!.name)).toMatch(/^__Got1 = /)
  })

  it('judges what the checker found', () => {
    const check = typeCheckFor('', cases)
    const judge = (errors: { line: number; message: string }[]) =>
      judgeSuite(pick as unknown as ChallengeMeta, cases, check.cases.map((at) => ({ caseId: at.caseId, outcome: 'returned', value: typeReport(at, errors, 'type __Got0 = {\n    a: 1;\n}'), stdout: '', durationMs: 0 }))).cases
    const [same, refused] = [check.cases[0]!, check.cases[1]!]
    expect(judge([{ line: refused.got, message: 'no b' }]).map((c) => c.verdict)).toEqual(['passed', 'passed'])
    expect(judge([{ line: same.same!, message: 'not true' }])).toMatchObject([
      { verdict: 'wrong-answer', actual: '{ a: 1 }' },
      { verdict: 'wrong-answer', detail: expect.stringContaining('should be a compile error') },
    ])
    expect(judge([{ line: same.got, message: 'Broken.' }])[0]).toMatchObject({ verdict: 'wrong-answer', detail: "This didn't compile. Broken." })
  })

  it('finds a banned type in code, not in comments or other names', () => {
    expect(findBannedType('// Pick<T, K>\nexport type MyPick<T, K> = Pick<T, K>', entry)).toMatchObject({ line: 2, column: 28 })
    expect(findBannedType('/* Pick<T> */ type MyPick<T, K> = {}', entry)).toBeNull()
  })

  it('shows a type on one line', () => {
    expect(tidyType('type __Got3 = {\n    a?: {\n        b: number;\n    };\n}')).toBe('{ a?: { b: number } }')
  })
})
