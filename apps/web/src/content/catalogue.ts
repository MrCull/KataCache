import { CONTENT_FORMAT, type ChallengePack, type ContentIndex, type IndexEntry } from '@practice/content'
import type { Language } from '@practice/judge'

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
    return index
  })
  indexPromise.catch(() => (indexPromise = null))
  return indexPromise
}

export async function findEntry(id: string): Promise<IndexEntry | undefined> {
  return (await loadIndex()).challenges.find((c) => c.id === id)
}

/** The next challenge in catalogue order that offers this language, or null after the last. */
export function nextChallenge(entries: IndexEntry[], id: string, language: Language): IndexEntry | null {
  const at = entries.findIndex((e) => e.id === id)
  if (at < 0) return null
  return entries.slice(at + 1).find((e) => e.languages.includes(language)) ?? null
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

/** Case-insensitive search over title, aliases and summary: exact title, then prefix, then anywhere. */
export function search(entries: IndexEntry[], query: string): IndexEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return entries
  const rank = (e: IndexEntry): number => {
    const title = e.title.toLowerCase()
    const aliases = e.aliases.map((a) => a.toLowerCase())
    if (title === q || aliases.includes(q)) return 0
    if (title.startsWith(q) || aliases.some((a) => a.startsWith(q))) return 1
    if (title.includes(q) || aliases.some((a) => a.includes(q))) return 2
    if (e.summary.toLowerCase().includes(q) || e.topics.some((t) => t.includes(q))) return 3
    return -1
  }
  return entries
    .map((e) => ({ e, r: rank(e) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r)
    .map((x) => x.e)
}
