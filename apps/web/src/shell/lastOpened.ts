/**
 * The challenge the learner opened last, for the top bar's "Continue" link.
 * Kept in the settings store as "<id>/<language>" (settings hold only short
 * values, so backups carry it as is); the title comes from the catalogue.
 */
import { ref } from 'vue'
import { LANGUAGES, type Language } from '@practice/judge'
import { loadIndex } from '../content/catalogue.ts'
import { getSetting, setSetting } from '../storage/db.ts'

export type LastOpened = { id: string; language: Language; title: string }

const KEY = 'lastOpened'

export const lastOpened = ref<LastOpened | null>(null)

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

export async function rememberOpened(next: LastOpened): Promise<void> {
  lastOpened.value = next
  await setSetting(KEY, `${next.id}/${next.language}`)
}
