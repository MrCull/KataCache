import { describe, expect, it } from 'vitest'
import { resolve } from 'node:path'
import { suggestions, search, topicMatch, type IndexEntry } from './catalogue.ts'
import { loadAll } from '../../../../packages/content/src/load.ts'
import { lessons } from '../workspace/introduction.ts'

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

it('keeps one tutorial challenge and a Boss for every catalogue language', async () => {
  const { challenges } = await loadAll(resolve(import.meta.dirname, '../../../../challenges'))
  const entries = challenges.map(c => c.meta)
  for (const language of new Set(entries.flatMap(e => e.languages))) {
    expect(entries.filter(e => e.difficulty === 'tutorial' && e.languages.includes(language)).map(e => e.id)).toEqual([lessons[language].id])
    expect(entries.some(e => e.difficulty === 'boss' && e.languages.includes(language))).toBe(true)
  }
})

describe('suggestions', () => {
  const warm = { ...entry('b', ['javascript']), difficulty: 'tutorial' as const }
  const other = { ...warm, id: 'a', difficulty: 'basics' as const }
  const easy = entry('easy', ['javascript'])
  const entries = [warm, other, entry('cs', ['csharp']), easy]
  const done = (challengeId: string) => ({ challengeId, revision: 1, language: 'javascript' as const, best: 100 })

  it('mixes EF labs into C# practice and follows a lab with an unfinished algorithm', () => {
    const algorithm = entry('a', ['csharp'])
    const lab = { ...entry('lab', ['csharp', 'sql']), track: 'query-labs' as const }
    const secondLab = { ...lab, id: 'second-lab' }
    const later = entry('later', ['csharp'])
    const harder = { ...entry('harder', ['csharp']), difficulty: 'hard' as const }
    const mixed = [algorithm, lab, secondLab, later, harder]
    expect(suggestions(mixed, algorithm, 'csharp', []).next).toBe(lab)
    expect(suggestions(mixed, lab, 'csharp', [])).toMatchObject({ next: later, alternative: harder })
    expect(suggestions(mixed, lab, 'sql', []).next).toBe(secondLab)
    const solved = [algorithm, later].map(e => ({ ...done(e.id), language: 'csharp' as const }))
    expect(suggestions(mixed, lab, 'csharp', solved).next).toBe(secondLab)
    expect(suggestions(mixed, lab, 'csharp', [done(later.id)]).next).toBe(later)
    const started = [algorithm, lab].map(e => ({ ...done(e.id), language: 'csharp' as const }))
    expect(suggestions(mixed, later, 'csharp', started).next).toBe(secondLab)
  })

  it('continues into Basics and offers Easy in the same language', () => {
    expect(suggestions(entries, warm, 'javascript', [])).toEqual({ next: other, alternative: easy, milestone: true })
    expect(suggestions(entries, other, 'javascript', [done('easy')])).toEqual({ next: warm, alternative: null, milestone: true })
  })

  it('comes back to a challenge skipped for now before moving up a level', () => {
    const basics = (id: string) => ({ ...entry(id, ['python']), difficulty: 'basics' as const })
    const [first, second, third] = [basics('first'), basics('second'), basics('third')]
    const harder = entry('harder', ['python'])
    const ladder = [first, second, third, harder]
    const solved = (...ids: string[]) => ids.map(id => ({ ...done(id), language: 'python' as const }))
    expect(suggestions(ladder, first, 'python', []).next).toBe(second)
    // first was skipped: after the level's last challenge, it comes back before Easy.
    expect(suggestions(ladder, third, 'python', solved('second')).next).toBe(first)
    expect(suggestions(ladder, third, 'python', solved('first', 'second')).next).toBe(harder)
  })

  it('skips solved challenges and never recommends the same one twice', () => {
    expect(suggestions(entries, warm, 'javascript', [done('a')])).toEqual({ next: easy, alternative: null, milestone: true })
    expect(suggestions(entries, warm, 'javascript', [done('a'), done('easy')])).toEqual({ next: null, alternative: null, milestone: true })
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
