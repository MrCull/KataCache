import { computed, onBeforeUnmount, ref, type Ref } from 'vue'
import type { Language } from '@practice/judge'
import { deleteDraft, recordEffort, saveDraft, storageAvailable } from '../storage/db.ts'
import type { activeClock } from './activity.ts'

export type DraftKey = [challengeId: string, revision: number, language: Language]
type SaveState = 'saved' | 'saving' | 'error' | 'memory'

const SAVE_TEXT: Record<SaveState, string> = {
  saved: 'Saved on this device',
  saving: 'Saving…',
  error: 'Not saved — storage failed',
  memory: 'Not saved — this browser is blocking storage. Copy your code before leaving.',
}

/**
 * The learner's code for the open challenge and its autosave: 400 ms after
 * typing stops, and immediately on leaving. Saving also banks the active time.
 * Code that `untouched` says is the starter isn't work: its draft is deleted, so
 * Progress lists only code the learner changed.
 */
export function useDraft(draftKey: Ref<DraftKey | null>, clock: ReturnType<typeof activeClock>, untouched: (code: string) => boolean = () => false) {
  const source = ref('')
  const saveState = ref<SaveState>('saved')
  const saveText = computed(() => SAVE_TEXT[saveState.value])
  let saveTimer: number | undefined

  async function persist() {
    clearTimeout(saveTimer)
    const key = draftKey.value
    if (!key) return
    saveState.value = 'saving'
    try {
      if (untouched(source.value)) await deleteDraft(key)
      else await saveDraft({ challengeId: key[0], revision: key[1], language: key[2], source: source.value, editedUtc: new Date().toISOString() })
      const activeMs = clock.take()
      if (activeMs) void recordEffort(key, { activeMs, runs: 0 }).catch(() => undefined)
      saveState.value = storageAvailable ? 'saved' : 'memory'
    } catch {
      saveState.value = 'error'
    }
  }

  function onChange(value: string) {
    if (value !== source.value) clock.tick()
    source.value = value
    saveState.value = 'saving'
    clearTimeout(saveTimer)
    saveTimer = window.setTimeout(persist, 400)
  }

  /** Saves pending edits, e.g. before opening another challenge. */
  async function flush() {
    if (saveState.value === 'saving') await persist()
  }

  /** A freshly opened challenge starts saved, with its stored draft or starter code. */
  function loaded(code?: string) {
    if (code !== undefined) source.value = code
    saveState.value = storageAvailable ? 'saved' : 'memory'
  }

  onBeforeUnmount(() => void flush())

  return { source, saveState, saveText, persist, onChange, flush, loaded }
}
