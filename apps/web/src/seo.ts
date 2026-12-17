/**
 * Page titles and descriptions, shared by the app (document.title on client-side
 * navigation) and the build (the static pages crawlers read, scripts/seo-pages.ts),
 * so a page's title is the same however it was reached.
 * See docs/decisions/2026-12-17-search-visibility.md.
 */
import type { Language } from '@practice/judge'
import type { IndexEntry } from '@practice/content'
import { LANGUAGE_NAMES } from './content/languages.ts'
import { siteName } from './site.ts'

export const SITE_URL = 'https://kata-cache.com'

export const HOME_TITLE = `${siteName}: free coding challenges in JavaScript, TypeScript and C#`
export const HOME_DESCRIPTION =
  'Free coding katas you solve in the browser, in JavaScript, TypeScript or C#, plus EF Core query labs. Tests run on your device. No account, no install.'

/** "Pair sum (two sum) in C#": the first alias is often what people search for. */
export function challengeHeading(entry: Pick<IndexEntry, 'title' | 'aliases'>, language: Language): string {
  const alias = entry.aliases[0]
  return `${entry.title}${alias ? ` (${alias})` : ''} in ${LANGUAGE_NAMES[language]}`
}

export function challengeTitle(entry: Pick<IndexEntry, 'title' | 'aliases'>, language: Language): string {
  return `${challengeHeading(entry, language)} | ${siteName}`
}

export function challengeDescription(entry: Pick<IndexEntry, 'summary' | 'difficulty' | 'topics'>, language: Language): string {
  const level = entry.difficulty === 'warm-up' ? 'warm-up' : entry.difficulty
  const topics = entry.topics.filter((t) => t !== 'warm-up').map((t) => (t === 'ef-core' ? 'EF Core' : t.replaceAll('-', ' ')))
  const about = topics.length ? ` on ${topics.slice(0, 3).join(', ')}` : ''
  return `${entry.summary} A free ${level} ${LANGUAGE_NAMES[language]} coding challenge${about}. Solve it in your browser and run the tests, no sign-up.`
}

/** Titles of the pages that aren't a challenge. The solve page sets its own once the challenge loads. */
export const PAGE_TITLES: Record<string, string> = {
  challenges: HOME_TITLE,
  progress: `Your progress | ${siteName}`,
  diagnostics: `Diagnostics | ${siteName}`,
  'not-found': `Page not found | ${siteName}`,
}
