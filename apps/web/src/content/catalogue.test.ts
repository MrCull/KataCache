import { describe, expect, it } from 'vitest'
import { resolve } from 'node:path'
import { nextChallenge, search, topicMatch, type IndexEntry } from './catalogue.ts'
import { loadAll } from '../../../../packages/content/src/load.ts'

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

describe('topicMatch', () => {
  const tagged = (id: string, topic: string) => ({ ...entry(id, ['javascript']), topics: [topic] })
  const current = { ...tagged('pair', 'arrays'), topics: ['arrays', 'hashing'] }
  const next = tagged('next', 'arrays')
  const entries = [current, next, tagged('first', 'arrays'), tagged('second', 'hashing')]
  const done = (challengeId: string) => ({ challengeId, revision: 1, language: 'javascript' as const, best: 100 })

  it('avoids repeating Next, skips solves in this language and stops when exhausted', () => {
    expect(topicMatch(entries, current, 'javascript', next, [])?.entry.id).toBe('first')
    expect(topicMatch(entries, current, 'javascript', next, [done('first')])?.entry.id).toBe('second')
    expect(topicMatch(entries, current, 'javascript', next, [done('first'), done('second')])).toBeNull()
    expect(topicMatch(entries, current, 'csharp', next, [])).toBeNull()
  })
})

describe('search', () => {
  const tagged = (id: string, title: string, summary: string, topics: string[]): IndexEntry => ({ ...entry(id, ['csharp']), title, summary, topics })
  const entries = [
    tagged('london', 'Customers in London', 'Filter and sort customers with an EF Core query.', ['ef-core', 'filtering']),
    tagged('totals', 'Order totals', 'Add up each order.', ['ef-core', 'grouping']),
    tagged('pair', 'Pair sum', 'Find two numbers.', ['arrays']),
  ]

  it('finds a tag written with a space for its hyphen, or in another case', () => {
    expect(search(entries, 'ef core').map((e) => e.id)).toEqual(['london', 'totals'])
    expect(search(entries, 'EF-Core').map((e) => e.id)).toEqual(['london', 'totals'])
  })

  it('ranks a title match above a tag match', () => {
    expect(search(entries, 'order').map((e) => e.id)).toEqual(['totals'])
    expect(search(entries, 'pair sum').map((e) => e.id)).toEqual(['pair'])
  })

  it('finds every challenge in the catalogue tagged ef-core when searching "ef core"', async () => {
    const { challenges } = await loadAll(resolve(import.meta.dirname, '../../../../challenges'))
    const index = challenges.map((c) => ({ ...entry(c.meta.id, c.meta.languages), ...c.meta }) as IndexEntry)
    const tagged = index.filter((e) => e.topics.includes('ef-core')).map((e) => e.id)
    expect(tagged.length).toBeGreaterThan(4)
    expect(search(index, 'ef core').map((e) => e.id).sort()).toEqual(tagged.sort())
  })
})
