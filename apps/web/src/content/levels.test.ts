import { describe, expect, it } from 'vitest'
import { entry } from '../test/harness.ts'
import type { Progress } from '../storage/db.ts'
import { levelProgress } from './levels.ts'

const row = (challengeId: string, best: number, extra: Partial<Progress> = {}): Progress => ({
  challengeId,
  revision: 1,
  language: 'javascript',
  best,
  latest: best,
  bestAttemptId: 'a',
  firstPassId: null,
  submittedCount: 1,
  ...extra,
})

const entries = [
  entry('a', 'A', { difficulty: 'basics' }),
  entry('b', 'B', { difficulty: 'basics', revision: 2 }),
  entry('c', 'C', { difficulty: 'basics' }),
  entry('sql-only', 'SQL only', { difficulty: 'basics', languages: ['sql'] }),
  entry('e', 'E', { difficulty: 'easy' }),
]

describe('level progress', () => {
  it('counts only the challenges at that level that offer the language', () => {
    expect(levelProgress(entries, [], 'javascript', 'basics')).toMatchObject({ solved: 0, total: 3 })
    expect(levelProgress(entries, [], 'sql', 'basics')).toMatchObject({ solved: 0, total: 1 })
    expect(levelProgress(entries, [], 'javascript', 'boss')).toMatchObject({ solved: 0, total: 0 })
  })

  it('counts a challenge solved only at 100, in that language and its current revision', () => {
    const p = levelProgress(entries, [
      row('a', 100),
      row('a', 100), // the same challenge twice still counts once
      row('b', 100), // revision 1, but b is now revision 2
      row('c', 90),
      row('c', 100, { language: 'csharp' }),
      row('e', 100), // another level
      row('gone', 100),
    ], 'javascript', 'basics')
    expect(p.solved).toBe(1)
    expect([...p.solvedIds]).toEqual(['a'])
  })
})
