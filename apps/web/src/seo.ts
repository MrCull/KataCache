/**
 * Page titles and descriptions, shared by the app (document.title on client-side
 * navigation) and the build (the static pages crawlers read, scripts/seo-pages.ts),
 * so a page's title is the same however it was reached.
 * See docs/decisions/2026-12-17-search-visibility.md.
 */
import type { Language } from '@practice/judge'
import type { IndexEntry } from '@practice/content'
import { LANGUAGE_NAMES, LANGUAGE_ORDER } from './content/languages.ts'
import { shownTopics, topicLabel } from './content/topics.ts'
import { siteName } from './site.ts'

export const SITE_URL = 'https://kata-cache.com'

const languageList = (names: string[]) => `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/**
 * What the site is, in the words people search with: "LeetCode" and "coding challenges"
 * are the common terms for this kind of practice (docs/decisions/2026-12-20-search-terms.md).
 * The catalogue's banner says the same to returning learners (views/ChallengesView.vue).
 */
export const HOME_TAGLINE = 'Free LeetCode-style coding challenges and interview practice'

export const HOME_TITLE = `${siteName}: free LeetCode-style coding challenges`
export const HOME_DESCRIPTION =
  `${HOME_TAGLINE} in ${languageList(LANGUAGE_ORDER.map((l) => LANGUAGE_NAMES[l]))}, plus EF Core query labs. `
  + 'Runs in your browser, no account needed.'

/** "Pair sum (two sum) in C#": the first alias is often what people search for. */
export function challengeHeading(entry: Pick<IndexEntry, 'title' | 'aliases'>, language: Language): string {
  const alias = entry.aliases[0]
  return `${entry.title}${alias ? ` (${alias})` : ''} in ${LANGUAGE_NAMES[language]}`
}

export function challengeTitle(entry: Pick<IndexEntry, 'title' | 'aliases'>, language: Language): string {
  return `${challengeHeading(entry, language)} | ${siteName}`
}

export function challengeDescription(entry: Pick<IndexEntry, 'summary' | 'difficulty' | 'topics'>, language: Language): string {
  const topics = shownTopics(entry.topics, language).map(topicLabel)
  const about = topics.length ? ` on ${topics.slice(0, 3).join(', ')}` : ''
  return `${entry.summary} A free ${LANGUAGE_NAMES[language]} coding challenge${about} (${entry.difficulty} level). Solve it in your browser and run the tests, no sign-up.`
}

/** Titles of the pages that aren't a challenge. The solve page sets its own once the challenge loads. */
export const PAGE_TITLES: Record<string, string> = {
  challenges: HOME_TITLE,
  about: `About | ${siteName}`,
  progress: `Your progress | ${siteName}`,
  diagnostics: `Diagnostics | ${siteName}`,
  'not-found': `Page not found | ${siteName}`,
}
