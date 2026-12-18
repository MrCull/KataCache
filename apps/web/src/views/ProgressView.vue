<script setup lang="ts">
import IntroductionDialog from '../components/IntroductionDialog.vue'
import { onMounted, ref, shallowRef } from 'vue'
import { loadIndex, type IndexEntry } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { bestTitle, workLabel, yourWork, type YourWork } from '../workspace/yourWork.ts'
import ChallengeIcon from '../components/ChallengeIcon.vue'
import { siteConfig } from '../config.ts'
import { buildBackup, isEmptyPlan, parseBackup, planImport, type MergePlan } from '../storage/backup.ts'
import { allRecords, clearAllRecords, importRecords, persistence, requestPersistence, storageAvailable } from '../storage/db.ts'
import { dayStreak, refreshStreak } from '../shell/streak.ts'
import { track } from '../analytics.ts'
import { lastOpened } from '../shell/lastOpened.ts'
import { forgetTheme } from '../theme.ts'

/** Challenges solved in any language, and solves counting each language apart (the Solved list's count). */
const solved = ref<number | null>(null)
const languageSolves = ref(0)
const saving = ref(true)
const message = ref<{ ok: boolean; text: string } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
/** The catalogue, for titles and links. Without it the page still offers backups. */
let catalogue: Promise<IndexEntry[]> | null = null
const work = shallowRef<YourWork | null>(null)

async function count() {
  const records = await allRecords()
  saving.value = storageAvailable
  const passes = records.progress.filter((p) => p.best === 100)
  solved.value = new Set(passes.map((p) => p.challengeId)).size
  languageSolves.value = new Set(passes.map((p) => `${p.challengeId}/${p.language}`)).size
  catalogue ??= loadIndex().then((index) => index.challenges)
  try {
    work.value = yourWork(await catalogue, records.progress, records.drafts, records.attempts)
  } catch {
    work.value = null
  }
  await refreshStreak()
}

onMounted(async () => {
  await count()
  await requestPersistence()
})

async function exportProgress() {
  const backup = buildBackup(await allRecords(), siteConfig.build)
  const blob = new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${siteConfig.displayName.toLowerCase()}-progress-${backup.createdUtc.slice(0, 10)}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  track('progress_export')
  message.value = { ok: true, text: 'Backup downloaded. Keep it somewhere safe, like your cloud drive or email.' }
}

function describe(plan: MergePlan): string {
  const s = plan.summary
  const parts = [`${s.newSolves} new solved challenge${s.newSolves === 1 ? '' : 's'}`, `${s.drafts} saved draft${s.drafts === 1 ? '' : 's'}`, `${s.attempts} past submission${s.attempts === 1 ? '' : 's'}`]
  return parts.join(', ')
}

async function importProgress(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // choosing the same file again still fires change
  if (!file) return
  message.value = null
  const parsed = parseBackup(await file.text())
  if (!parsed.ok) return void (message.value = { ok: false, text: parsed.error })
  const preview = planImport(await allRecords(), parsed.backup.records)
  if (isEmptyPlan(preview)) return void (message.value = { ok: true, text: 'Everything in this backup is already here. Nothing to import.' })
  const kept = preview.summary.draftsKept ? ` Where this browser already has different code for a challenge, it keeps its own (${preview.summary.draftsKept}).` : ''
  if (!confirm(`Import ${describe(preview)}? Nothing already saved here is replaced.${kept}`)) return
  try {
    const done = await importRecords(parsed.backup.records)
    await count()
    track('progress_import', { solves: done.summary.newSolves })
    message.value = { ok: true, text: `Imported ${describe(done)}.` }
  } catch (e) {
    message.value = { ok: false, text: `The import failed, so nothing was changed (${(e as Error).message}).` }
  }
}

const replay = ref(false)
const resetMessage = ref<string | null>(null)

/**
 * Deletes everything saved on this device and reloads the site, so every
 * part of the app starts again as it does for a brand new visitor.
 */
async function resetProgress() {
  resetMessage.value = null
  if (!confirm('Delete all your code, results, streak and settings on this device? This can\'t be undone. Export a backup first if you might want them back.')) return
  try {
    await clearAllRecords()
  } catch (e) {
    return void (resetMessage.value = `The reset failed, so nothing was deleted (${(e as Error).message}).`)
  }
  forgetTheme()
  track('progress_reset')
  location.assign('/')
}
</script>

<template>
  <header class="ridge">
    <h1>Your progress</h1>
    <p data-testid="progress-summary">
      <template v-if="solved !== null">
        You've solved {{ solved }} challenge{{ solved === 1 ? '' : 's' }}<template v-if="languageSolves > solved"> ({{ languageSolves }} language solves)</template><template v-if="dayStreak">, and you're on a {{ dayStreak }}-day streak</template>.
      </template>
    </p>
  </header>
  <button @click="replay = true">Replay introduction</button>
  <IntroductionDialog v-if="replay" replay @dismiss="replay = false" />

  <!-- What you've done comes first, with a way back into each challenge (docs/decisions/2026-12-16-catalogue-and-progress-hierarchy.md). -->
  <template v-if="work">
    <section
      v-for="list in [
      { id: 'in-progress', title: 'In progress', items: work.inProgress },
      { id: 'solved', title: 'Solved', items: work.solved },
    ].filter((l) => l.items.length)" :key="list.id" class="work" :aria-labelledby="`${list.id}-heading`" :data-testid="list.id">
      <h2 :id="`${list.id}-heading`">{{ list.title }} <span class="n">{{ list.items.length }}</span></h2>
      <ul>
        <li v-for="i in list.items" :key="`${i.entry.id}/${i.language}`">
          <ChallengeIcon :icon="i.entry.icon" :topic="i.entry.topics[0]" />
          <RouterLink :to="`/solve/${i.entry.id}/${i.language}`" class="name">{{ i.entry.title }}</RouterLink>
          <span class="lang">{{ LANGUAGE_NAMES[i.language] }}</span>
          <span class="state" :class="{ 'partial-score': i.best !== null && i.best < 100, 'status-ok': i.best === 100 && !i.changed, muted: i.state !== 'scored' }" :title="i.state === 'scored' && i.best !== 100 ? bestTitle(i.best!, i.bestRun) : undefined" data-testid="work-state">{{ workLabel(i) }}</span>
        </li>
      </ul>
    </section>
    <!-- With nothing run yet, the next step is the challenge you opened last, if there is one. -->
    <div v-if="!work.inProgress.length && !work.solved.length" class="empty" data-testid="no-work">
      <template v-if="lastOpened">
        <p>Nothing saved yet. Edit or run your code on a challenge and it shows up here.</p>
        <p class="next">
          <RouterLink :to="`/solve/${lastOpened.id}/${lastOpened.language}`" class="button primary" data-testid="no-work-continue">
            Continue: {{ lastOpened.title }} →
          </RouterLink>
          <RouterLink to="/challenges">or browse challenges</RouterLink>
        </p>
      </template>
      <template v-else>
        <p>Your drafts and test results will appear here.</p>
        <RouterLink to="/challenges" class="button">Browse challenges →</RouterLink>
      </template>
    </div>
  </template>

  <section class="backup card" aria-labelledby="keep-heading">
    <h2 id="keep-heading">Backup &amp; restore</h2>
    <p class="muted">Your code and progress are saved in this browser only, on this device.</p>
    <!-- Calm, but still plain: without storage the work really is lost when the tab closes. -->
    <p v-if="!saving" class="notice" role="status" data-testid="storage-status">
      This browser isn't letting the site save, so your work lasts only until you close the tab. Export it before you go.
    </p>
    <p v-else-if="persistence === 'persisted'" class="status-ok" data-testid="storage-status">This browser has agreed to keep your work.</p>
    <p v-else-if="persistence === 'refused'" class="muted" data-testid="storage-status">
      This browser may clear your work, for example Safari after 7 days without a visit, or when space runs low. Export a backup now and then.
    </p>
    <p v-else class="muted" data-testid="storage-status">Clearing this site's data in your browser deletes your work, so export a backup now and then.</p>
    <p class="muted">A backup is a small file. Import it here, or in another browser or on another device, to get your work back.</p>
    <div class="actions">
      <button type="button" data-testid="export-progress" @click="exportProgress">Export progress</button>
      <button type="button" data-testid="import-progress" @click="fileInput?.click()">Import progress…</button>
      <input ref="fileInput" type="file" accept="application/json,.json" class="visually-hidden" tabindex="-1" aria-hidden="true" data-testid="import-file" @change="importProgress" />
    </div>
    <p class="message" :class="message && (message.ok ? 'status-ok' : 'status-bad')" role="status" data-testid="progress-message">{{ message?.text }}</p>
  </section>

  <section class="reset card" aria-labelledby="reset-heading">
    <h2 id="reset-heading">Start over</h2>
    <p class="muted">Delete everything this browser has saved for the site: your code, results, streak and settings. You'll start again like a brand new visitor.</p>
    <div class="actions">
      <button type="button" class="danger" data-testid="reset-progress" @click="resetProgress">Reset all progress…</button>
    </div>
    <p class="message status-bad" role="status" data-testid="reset-message">{{ resetMessage }}</p>
  </section>
</template>

<style scoped>
.ridge {
  margin: 1rem 0 1.75rem;
}
.ridge p {
  max-width: 55%;
  margin: 0.55rem 0 0;
  font-weight: 500;
}
.empty {
  margin-block: 1.5rem;
  padding: 1.5rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  background: var(--surface);
}
.empty p {
  margin: 0 0 1rem;
}
.empty .next {
  margin-bottom: 0;
}
@media (max-width: 44rem) {
  .ridge::before {
    mask-image: linear-gradient(to right, transparent 40%, black 95%);
  }
  .ridge h1 {
    font-size: 1.65rem;
  }
}
h2 {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  font-size: 1.2rem;
  margin: 1.5rem 0 0.6rem;
}
.n {
  font-weight: 500;
  color: var(--muted);
  font-size: 0.85rem;
}
.work ul {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
}
.work li {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) auto 9.5rem;
  align-items: center;
  gap: 0.75rem;
  padding: 0.95rem 1.15rem;
}
.work li + li {
  border-top: 1px solid var(--border);
}
.work :deep(.challenge-icon) {
  width: 2rem;
  height: 2rem;
  border-radius: 9px;
}
.name {
  color: var(--text);
  font-weight: 600;
  text-decoration: none;
}
.name:hover {
  text-decoration: underline;
}
.lang,
.muted {
  color: var(--muted);
}
.lang {
  font-size: 0.85rem;
}
.state {
  font-size: 0.85rem;
  font-weight: 600;
  text-align: right;
}
/* Backups matter, but they aren't what this page is for: smaller and quieter. */
.backup,
.reset {
  margin-top: 2rem;
  padding: 1.35rem;
  font-size: 0.92rem;
}
.reset {
  margin-top: 1rem;
}
.backup h2,
.reset h2 {
  font-size: 1rem;
  margin-top: 0;
}
.backup p,
.reset p {
  margin: 0.4rem 0;
}
.danger {
  color: var(--bad);
}
.danger:hover:not(:disabled) {
  border-color: var(--bad);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.notice {
  padding: 0.4rem 0.7rem;
  border-left: 3px solid var(--border-strong);
  background: var(--surface-2);
  border-radius: 0 var(--radius) var(--radius) 0;
}
.next {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.button {
  display: inline-block;
  font-weight: 600;
  border-radius: var(--radius);
  padding: 0.5rem 1rem;
  text-decoration: none;
  background: var(--accent);
  color: var(--bg);
}
.button:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
/* Reserve the line so a message never pushes anything around. */
.message {
  min-height: 1.5em;
  margin-bottom: 0;
}
@media (max-width: 40rem) {
  .work li {
    grid-template-columns: 2rem minmax(0, 1fr) auto;
  }
  .lang {
    grid-column: 2;
    grid-row: 2;
  }
  .work li {
    gap: 0.1rem 0.55rem;
    padding: 0.8rem;
  }
  .state {
    grid-column: 3;
    grid-row: 1 / 3;
    max-width: 6rem;
  }
}
</style>
