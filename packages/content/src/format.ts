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
  /** A language's own problem, hints and explanation, where they differ from the main ones (a query lab's SQL version). */
  texts?: Partial<Record<Language, { problem: string; hints: string[]; explanation: string }>>
  /** The reference solution per language, shown behind "Are you sure?" on the Solutions tab. The repo is public, so nothing here is secret. */
  references?: Partial<Record<Language, string>>
  cases: TestCase[]
  starters: Partial<Record<Language, string>>
}

/** An icon's SVG elements, as Lucide ships them: `[tag, attributes]` pairs on a 24×24 grid. */
export type IconNode = [tag: string, attrs: Record<string, string>][]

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
  /** The challenge's icon (its own, or its main topic's) and its topic colour. */
  icon: { name: string; hue: number; node: IconNode }
  pack: string
}

/**
 * A guided path: challenges to solve in order, in one language, each teaching
 * one skill. Written in `challenges/paths/<id>.json`; progress is the learner's
 * per-language progress on each step, so it needs no storage of its own.
 */
export type GuidedPath = {
  id: string
  title: string
  summary: string
  language: Language
  steps: { skill: string; challenge: string }[]
}

export type ContentIndex = { format: typeof CONTENT_FORMAT; challenges: IndexEntry[]; paths: GuidedPath[] }


/** The problem, hints and explanation a learner sees in a language: its own, where it has them, otherwise the main ones. */
export function textFor(pack: ChallengePack, language: Language): { problem: string; hints: string[]; explanation: string } {
  return pack.texts?.[language] ?? { problem: pack.problem, hints: pack.hints, explanation: pack.explanation }
}
