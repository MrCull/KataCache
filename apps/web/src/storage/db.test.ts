import { describe, expect, it } from 'vitest'
import { csharpSolution } from '@practice/judge'
import { attemptsToPrune, nextProgress, withLegacyUsings, type Attempt } from './db.ts'

const attempt = (id: string, score: number, minute: number, pinned = false): Attempt => ({
  attemptId: id,
  challengeId: 'pair-sum',
  revision: 1,
  language: 'javascript',
  source: '',
  packHash: 'h',
  outcome: 'scored',
  score,
  passed: score / 10,
  total: 10,
  cases: [],
  submittedUtc: `2026-12-12T10:${String(minute).padStart(2, '0')}:00.000Z`,
  pinned,
})

describe('progress', () => {
  it('follows the brief: 80, then 100 (solved), then 60 keeps best 100', () => {
    let p = nextProgress(undefined, attempt('a', 80, 1))
    expect(p).toMatchObject({ best: 80, latest: 80, firstPassId: null, submittedCount: 1 })
    p = nextProgress(p, attempt('b', 100, 2))
    expect(p).toMatchObject({ best: 100, latest: 100, firstPassId: 'b', bestAttemptId: 'b' })
    p = nextProgress(p, attempt('c', 60, 3))
    expect(p).toMatchObject({ best: 100, latest: 60, firstPassId: 'b', bestAttemptId: 'b', submittedCount: 3 })
  })

  it('keeps the first pass even after a later 100', () => {
    let p = nextProgress(undefined, attempt('a', 100, 1))
    p = nextProgress(p, attempt('b', 100, 2))
    expect(p.firstPassId).toBe('a')
    expect(p.bestAttemptId).toBe('a')
  })
})

describe('retention', () => {
  it('keeps the newest 20 plus the first pass, best and pinned attempts', () => {
    const list = [attempt('first-pass', 100, 0), attempt('pinned', 10, 1, true), attempt('old', 10, 2)]
    for (let i = 0; i < 20; i++) list.push(attempt(`new-${i}`, 50, 10 + i))
    const progress = nextProgress(undefined, list[0]!)
    expect(attemptsToPrune(list, progress)).toEqual(['old'])
  })
})

describe('C# drafts saved before learners wrote their own usings', () => {
  it('get the usings they relied on, written at the top', () => {
    const source = 'public int F(int[] a)\n{\n    return new List<int>(a).Sum();\n}\n'
    const draft = withLegacyUsings({ challengeId: 'pair-sum', revision: 1, language: 'csharp', source, editedUtc: '' })
    expect(draft.source).toBe('using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n\n' + source)
    expect(csharpSolution(draft.source).text).toContain('using System.Text; namespace Learner { public class Solution {')
  })
})
