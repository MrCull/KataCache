import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { expect, it, vi } from 'vitest'

it('C# drafts saved by the first release get the usings they relied on; other drafts are untouched', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const old = 'public int[] PairSum(int[] numbers, int target)\n{\n    return new List<int>().ToArray();\n}\n'
  // A version 1 database, as the first release left it.
  await new Promise<void>((done, fail) => {
    const open = indexedDB.open('practice', 1)
    open.onupgradeneeded = () => {
      const db = open.result
      const drafts = db.createObjectStore('drafts', { keyPath: ['challengeId', 'revision', 'language'] })
      const attempts = db.createObjectStore('attempts', { keyPath: 'attemptId' })
      attempts.createIndex('byChallenge', ['challengeId', 'revision', 'language'])
      const progress = db.createObjectStore('progress', { keyPath: ['challengeId', 'revision', 'language'] })
      progress.createIndex('byChallengeId', 'challengeId')
      db.createObjectStore('settings', { keyPath: 'key' })
      const draft = { challengeId: 'pair-sum', revision: 1, language: 'csharp', source: old, editedUtc: '2026-12-13T00:00:00.000Z' }
      drafts.put(draft)
      drafts.put({ ...draft, language: 'javascript', source: '// untouched' })
    }
    open.onsuccess = () => (open.result.close(), done())
    open.onerror = () => fail(open.error)
  })

  vi.resetModules()
  const { getDraft } = await import('./db.ts')
  expect((await getDraft(['pair-sum', 1, 'csharp']))?.source).toBe('using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n\n' + old)
  expect((await getDraft(['pair-sum', 1, 'javascript']))?.source).toBe('// untouched')
})
