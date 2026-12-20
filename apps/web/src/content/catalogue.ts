import { CONTENT_FORMAT, type ChallengePack, type ContentIndex, type IndexEntry } from '@practice/content'
import type { Language } from '@practice/judge'
import { shownTopics, topicLabel } from './topics.ts'

export type { ChallengePack, IndexEntry }

let indexPromise: Promise<ContentIndex> | null = null
const packs = new Map<string, Promise<ChallengePack>>()

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { credentials: 'omit' })
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`)
  return (await response.json()) as T
}

export function loadIndex(): Promise<ContentIndex> {
  indexPromise ??= getJson<ContentIndex>('/content/index.json').then((index) => {
    if (index.format !== CONTENT_FORMAT) throw new Error('This page is out of date. Reload to get the latest challenges.')
    // Keep the EF labs available individually while the guided sequence is hidden.
    return { ...index, paths: index.paths.filter((path) => path.id !== 'ef-core') }
  })
  indexPromise.catch(() => (indexPromise = null))
  return indexPromise
}

export async function findEntry(id: string): Promise<IndexEntry | undefined> {
  return (await loadIndex()).challenges.find((c) => c.id === id)
}

/** Continue in catalogue order, wrapping to unfinished work. Mix EF Core into C# practice. */
export function suggestions(entries: IndexEntry[], current: IndexEntry, language: Language,
  records: readonly { challengeId: string; revision: number; language: Language; best: number }[]) {
  const at = entries.findIndex(e => e.id === current.id)
  const remaining = [...entries.slice(at + 1), ...entries.slice(0, at)].filter(e =>
    e.languages.includes(language) && !records.some(p => p.language === language && p.challengeId === e.id && p.revision === e.revision && p.best === 100))
  // Finish the level before moving up: this brings back a challenge skipped for now,
  // or a lab C# practice passed over for variety (docs/decisions/2026-12-20-skip-for-now.md).
  const sameLevel = remaining.filter(e => e.difficulty === current.difficulty)
  const level = sameLevel.length ? sameLevel : remaining.filter(e => e.difficulty === remaining[0]?.difficulty)
  const preferAlgorithm = language === 'csharp' && (current.track === 'query-labs' || current.difficulty === 'tutorial')
  const preferred = preferAlgorithm ? level.find(e => e.track === 'algorithms') : undefined
  const next = preferred ?? level[0] ?? null
  const alternative = remaining.find(e => e.difficulty !== next?.difficulty)
    ?? remaining.find(e => e !== next) ?? null
  return { next, alternative, milestone: !records.some(p => p.best === 100) || sameLevel.length === 0 }
}

export type TopicMatch = { entry: IndexEntry; topic: string }

/** The first topic with an unsolved alternative. Keep the existing Next link distinct. */
export function topicMatch(
  entries: IndexEntry[], current: IndexEntry, language: Language, next: IndexEntry | null,
  progress: readonly { challengeId: string; revision: number; language: Language; best: number }[],
): TopicMatch | null {
  const available = entries.filter((e) => e.id !== current.id && e.id !== next?.id && e.languages.includes(language)
    && !progress.some((p) => p.challengeId === e.id && p.revision === e.revision && p.language === language && p.best === 100))
  for (const topic of shownTopics(current.topics, language)) {
    const entry = available.find((e) => e.topics.includes(topic))
    if (entry) return { entry, topic: topicLabel(topic) }
  }
  return null
}

export function loadPack(entry: IndexEntry): Promise<ChallengePack> {
  let pack = packs.get(entry.pack)
  if (!pack) {
    pack = getJson<ChallengePack>(`/content/${entry.pack}`)
    packs.set(entry.pack, pack)
    pack.catch(() => packs.delete(entry.pack))
  }
  return pack
}

/** Lower case, with hyphens, underscores and runs of spaces as one space, so "ef core" finds the tag ef-core. */
const fold = (text: string) => text.toLowerCase().replace(/[-_\s]+/g, ' ').trim()

/** Case-insensitive search over title, aliases, summary and tags: exact title or tag, then prefix, then anywhere. */
export function search(entries: IndexEntry[], query: string): IndexEntry[] {
  const q = fold(query)
  if (!q) return entries
  const rank = (e: IndexEntry): number => {
    const title = fold(e.title)
    const aliases = e.aliases.map(fold)
    const topics = e.topics.map(fold)
    if (title === q || aliases.includes(q)) return 0
    if (title.startsWith(q) || aliases.some((a) => a.startsWith(q))) return 1
    if (title.includes(q) || aliases.some((a) => a.includes(q))) return 2
    if (topics.includes(q)) return 3
    if (fold(e.summary).includes(q) || topics.some((t) => t.includes(q))) return 4
    return -1
  }
  return entries
    .map((e) => ({ e, r: rank(e) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r)
    .map((x) => x.e)
}
