/**
 * Where the top bar's "Continue" link goes: the most recently touched unfinished
 * work (docs/decisions/2026-12-16-resume-state.md), or else the challenge the
 * learner opened last. The last opened one is kept in the settings store as
 * "<id>/<language>" (settings hold only short values, so backups carry it as
 * is); titles come from the catalogue.
 */
import { computed, ref } from 'vue'
import { LANGUAGES, type Language } from '@practice/judge'
import { loadIndex } from '../content/catalogue.ts'
import { allRecords, getSetting, setSetting } from '../storage/db.ts'
import { yourWork } from '../workspace/yourWork.ts'

export type LastOpened = { id: string; language: Language; title: string }

const KEY = 'lastOpened'

export const lastOpened = ref<LastOpened | null>(null)
/** The most recently touched unfinished work, once loaded. */
export const resume = ref<LastOpened | null>(null)
/** The Continue link's target. */
export const continueTo = computed(() => resume.value ?? lastOpened.value)

/** Storage is outside the app's control: accept only "<kebab-id>/<language>". */
export function parseLastOpened(value: unknown): { id: string; language: Language } | null {
  if (typeof value !== 'string') return null
  const match = /^([a-z0-9-]+)\/([a-z]+)$/.exec(value)
  if (!match || !(LANGUAGES as readonly string[]).includes(match[2]!)) return null
  return { id: match[1]!, language: match[2] as Language }
}

export async function loadLastOpened(): Promise<void> {
  const saved = parseLastOpened(await getSetting<unknown>(KEY))
  if (!saved) return
  const entry = (await loadIndex().catch(() => null))?.challenges.find((c) => c.id === saved.id && c.languages.includes(saved.language))
  // A challenge that was removed or lost that language gets no link.
  if (entry && !lastOpened.value) lastOpened.value = { ...saved, title: entry.title }
}

/** Works out the unfinished work to resume, from storage. Cheap enough to call on each navigation. */
export async function refreshResume(): Promise<void> {
  try {
    const [index, records] = await Promise.all([loadIndex(), allRecords()])
    const item = yourWork(index.challenges, records.progress, records.drafts, records.attempts).resume
    resume.value = item ? { id: item.entry.id, language: item.language, title: item.entry.title } : null
  } catch {
    resume.value = null
  }
}

export async function rememberOpened(next: LastOpened): Promise<void> {
  lastOpened.value = next
  await setSetting(KEY, `${next.id}/${next.language}`)
}
