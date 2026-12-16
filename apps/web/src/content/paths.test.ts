import { describe, expect, it } from 'vitest'
import { entry } from '../test/harness.ts'
import type { Progress } from '../storage/db.ts'
import { pathFor, pathProgress, type GuidedPath } from './paths.ts'

const path: GuidedPath = {
  id: 'ef-core',
  title: 'EF Core queries',
  summary: 'Three steps.',
  language: 'csharp',
  steps: [
    { skill: 'Filter', challenge: 'filter' },
    { skill: 'Join', challenge: 'join' },
    { skill: 'Report', challenge: 'report' },
  ],
}
const entries = [entry('filter', 'Filter'), entry('join', 'Join', { revision: 2 }), entry('report', 'Report')]
const row = (challengeId: string, best: number, extra: Partial<Progress> = {}): Progress => ({
  challengeId,
  revision: 1,
  language: 'csharp',
  best,
  latest: best,
  bestAttemptId: 'a',
  firstPassId: null,
  submittedCount: 1,
  ...extra,
})

describe('guided path progress', () => {
  it('starts at the first step', () => {
    const p = pathProgress(path, entries, [])
    expect(p.solved).toBe(0)
    expect(p.next?.entry.id).toBe('filter')
  })

  it('counts a step solved only at 100, in the path language and the current revision', () => {
    const p = pathProgress(path, entries, [
      row('filter', 100),
      row('join', 100), // revision 1, but join is now revision 2
      row('report', 100, { language: 'javascript' }),
    ])
    expect(p.steps.map((s) => s.solved)).toEqual([true, false, false])
    expect(p.next?.entry.id).toBe('join')
  })

  it('goes to the first unsolved step, even before a solved one, and is done when all are solved', () => {
    expect(pathProgress(path, entries, [row('join', 100, { revision: 2 }), row('filter', 60)]).next?.entry.id).toBe('filter')
    const done = pathProgress(path, entries, [row('filter', 100), row('join', 100, { revision: 2 }), row('report', 100)])
    expect(done.solved).toBe(3)
    expect(done.next).toBeNull()
  })

  it('finds the path a challenge belongs to, in its language', () => {
    expect(pathFor([path], 'join', 'csharp')).toBe(path)
    expect(pathFor([path], 'join', 'javascript')).toBeNull()
    expect(pathFor([path], 'pair-sum', 'csharp')).toBeNull()
  })
})
