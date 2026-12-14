import { describe, expect, it } from 'vitest'
import { nextChallenge, type IndexEntry } from './catalogue.ts'

const entry = (id: string, languages: IndexEntry['languages']): IndexEntry => ({
  id,
  revision: 1,
  track: 'algorithms',
  title: id,
  summary: '',
  aliases: [],
  difficulty: 'easy',
  topics: [],
  languages,
  icon: { name: 'code', hue: 220, node: [] },
  pack: `${id}.json`,
})

describe('nextChallenge', () => {
  const entries = [entry('a', ['csharp', 'javascript']), entry('b', ['javascript']), entry('c', ['csharp', 'javascript'])]

  it('is the next one in catalogue order', () => {
    expect(nextChallenge(entries, 'a', 'javascript')?.id).toBe('b')
  })

  it('skips challenges without the language', () => {
    expect(nextChallenge(entries, 'a', 'csharp')?.id).toBe('c')
  })

  it('is null after the last one, or for an unknown id', () => {
    expect(nextChallenge(entries, 'c', 'javascript')).toBeNull()
    expect(nextChallenge(entries, 'zzz', 'javascript')).toBeNull()
  })
})
