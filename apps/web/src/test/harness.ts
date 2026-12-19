/**
 * Helpers for component tests: a catalogue served from memory and a real
 * router on memory history, so views mount as they do in the app.
 */
// Real IndexedDB behaviour in memory, so views read and write storage as in the app.
import 'fake-indexeddb/auto'
import { vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { CONTENT_FORMAT, topicStyle, type ChallengePack, type GuidedPath, type IndexEntry } from '@practice/content'
import type { Language } from '@practice/judge'
import { recordSubmission } from '../storage/db.ts'

export function entry(id: string, title: string, overrides: Partial<IndexEntry> = {}): IndexEntry {
  return {
    id,
    revision: 1,
    track: 'algorithms',
    title,
    summary: `${title} summary`,
    aliases: [],
    difficulty: 'easy',
    topics: ['arrays'],
    languages: ['csharp', 'javascript', 'typescript'],
    icon: { name: 'code', hue: 220, node: [['path', { d: 'm16 18 6-6-6-6' }]] },
    pack: `${id}.json`,
    ...overrides,
  }
}

/** Serves `/content/index.json` with these challenges and guided paths. */
export function serveCatalogue(challenges: IndexEntry[], paths: GuidedPath[] = []) {
  vi.stubGlobal('fetch', async (path: string) => {
    if (path === '/content/index.json') return new Response(JSON.stringify({ format: CONTENT_FORMAT, challenges, paths }))
    return new Response('missing', { status: 404 })
  })
}

/** A router with stand-in pages; it records where the app navigated. */
export async function testRouter(start = '/challenges') {
  const page = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/challenges', component: page },
      { path: '/progress', component: page },
      { path: '/about', component: page },
      { path: '/licences', component: page },
      { path: '/diagnostics', component: page },
      { path: '/solve/:id/:language', component: page },
    ],
  })
  await router.push(start)
  await router.isReady()
  return router
}

/** Stores a submission with this score, as a test run would. */
export async function submitForTest(challengeId: string, language: Language, score: number) {
  await recordSubmission({
    attemptId: `${challengeId}-${language}-${score}-${Math.random()}`,
    challengeId,
    revision: 1,
    language,
    source: '',
    packHash: 'test',
    outcome: 'scored',
    score,
    passed: Math.round(score / 20),
    total: 5,
    cases: [],
    submittedUtc: new Date().toISOString(),
    pinned: false,
  })
}

/** A real challenge from `challenges/`, as the content build ships it: its catalogue entry and its pack. */
export async function realChallenge(track: string, id: string): Promise<{ entry: IndexEntry; pack: ChallengePack }> {
  const { loadChallenge } = await import('../../../../packages/content/src/load.ts')
  const { toPack } = await import('../../../../packages/content/src/build.ts')
  const { loadIcon } = await import('../../../../packages/content/src/icons.ts')
  const { resolve } = await import('node:path')
  const root = resolve(process.cwd(), 'challenges')
  const { challenge, problems } = await loadChallenge(root, resolve(root, track, id))
  if (!challenge) throw new Error(`Could not load ${id}: ${JSON.stringify(problems)}`)
  const pack = toPack(challenge)
  const m = challenge.meta
  const style = topicStyle(m.topics[0])
  const iconName = m.icon ?? style.icon
  const entry: IndexEntry = {
    id: m.id,
    revision: m.revision,
    track: m.track,
    title: m.title,
    summary: m.summary,
    aliases: m.aliases,
    difficulty: m.difficulty,
    topics: m.topics,
    languages: m.languages,
    icon: { name: iconName, hue: style.hue, node: await loadIcon(iconName) },
    pack: `packs/${m.id}.json`,
  }
  return { entry, pack }
}

/** Serves the catalogue index, its guided paths and these challenges' packs, as the static site does. */
export function serveContent(challenges: { entry: IndexEntry; pack: ChallengePack }[], paths: GuidedPath[] = []) {
  vi.stubGlobal('fetch', async (path: string) => {
    if (path === '/content/index.json') return new Response(JSON.stringify({ format: CONTENT_FORMAT, challenges: challenges.map((c) => c.entry), paths }))
    const hit = challenges.find((c) => path === `/content/${c.entry.pack}`)
    return hit ? new Response(JSON.stringify(hit.pack)) : new Response('missing', { status: 404 })
  })
}
