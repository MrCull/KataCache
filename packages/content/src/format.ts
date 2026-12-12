import type { ChallengeMeta, Difficulty, Language, TestCase, Track } from '@practice/judge'

/** Browser-safe: shared by the content build and the web app. */
export const CONTENT_FORMAT = 1

/** Everything the workspace needs for one challenge revision. Immutable once published. */
export type ChallengePack = {
  format: typeof CONTENT_FORMAT
  meta: ChallengeMeta
  problem: string
  hints: string[]
  explanation: string
  cases: TestCase[]
  starters: Record<Language, string>
}

/** One row of the catalogue. Small enough to load all at once for search. */
export type IndexEntry = {
  id: string
  revision: number
  track: Track
  title: string
  summary: string
  aliases: string[]
  difficulty: Difficulty
  topics: string[]
  languages: Language[]
  pack: string
}

export type ContentIndex = { format: typeof CONTENT_FORMAT; challenges: IndexEntry[] }

