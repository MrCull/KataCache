import type { Language } from '@practice/judge'
import type { IndexEntry } from '../content/catalogue.ts'
import type { Draft, Progress } from '../storage/db.ts'

export type WorkItem = { entry: IndexEntry; language: Language; best: number }

/**
 * The challenges a learner has run, for picking up where they left off:
 * in progress (run, not yet passed) and solved, each newest edit first.
 * One item per challenge and language, on the catalogue's current revision.
 */
export function yourWork(entries: readonly IndexEntry[], progress: readonly Progress[], drafts: readonly Draft[]): { inProgress: WorkItem[]; solved: WorkItem[] } {
  const byId = new Map(entries.map((e) => [e.id, e]))
  const edited = new Map(drafts.map((d) => [`${d.challengeId}/${d.revision}/${d.language}`, d.editedUtc]))
  const when = (i: WorkItem) => edited.get(`${i.entry.id}/${i.entry.revision}/${i.language}`) ?? ''
  const items = progress.flatMap((p) => {
    const entry = byId.get(p.challengeId)
    return entry && entry.revision === p.revision ? [{ entry, language: p.language, best: p.best }] : []
  })
  const newestFirst = (a: WorkItem, b: WorkItem) => when(b).localeCompare(when(a)) || a.entry.title.localeCompare(b.entry.title)
  return {
    inProgress: items.filter((i) => i.best < 100).sort(newestFirst),
    solved: items.filter((i) => i.best === 100).sort(newestFirst),
  }
}
