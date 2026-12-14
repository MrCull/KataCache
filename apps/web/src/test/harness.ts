/**
 * Helpers for component tests: a catalogue served from memory and a real
 * router on memory history, so views mount as they do in the app.
 */
// Real IndexedDB behaviour in memory, so views read and write storage as in the app.
import 'fake-indexeddb/auto'
import { vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { CONTENT_FORMAT, type IndexEntry } from '@practice/content'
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

/** Serves `/content/index.json` with these challenges. */
export function serveCatalogue(challenges: IndexEntry[]) {
  vi.stubGlobal('fetch', async (path: string) => {
    if (path === '/content/index.json') return new Response(JSON.stringify({ format: CONTENT_FORMAT, challenges }))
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
      { path: '/diagnostics', component: page },
      { path: '/solve/:id/:language', component: page },
    ],
  })
  await router.push(start)
  await router.isReady()
  return router
}

/** Stores a submission with this score, as a Submit would. */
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
    passed: score === 100 ? 1 : 0,
    total: 1,
    cases: [],
    submittedUtc: new Date().toISOString(),
    pinned: false,
  })
}
