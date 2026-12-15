<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { siteConfig } from '../config.ts'
import { buildBackup, isEmptyPlan, parseBackup, planImport, type MergePlan } from '../storage/backup.ts'
import { allRecords, importRecords, persistence, requestPersistence, storageAvailable } from '../storage/db.ts'
import { dayStreak, refreshStreak } from '../shell/streak.ts'
import { track } from '../analytics.ts'

const solved = ref<number | null>(null)
const saving = ref(true)
const message = ref<{ ok: boolean; text: string } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

async function count() {
  const records = await allRecords()
  saving.value = storageAvailable
  solved.value = new Set(records.progress.filter((p) => p.best === 100).map((p) => p.challengeId)).size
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
</script>

<template>
  <h1>Your progress</h1>
  <p data-testid="progress-summary">
    <template v-if="solved !== null">
      You've solved {{ solved }} challenge{{ solved === 1 ? '' : 's' }}<template v-if="dayStreak">, and you're on a {{ dayStreak }}-day streak</template>.
    </template>
    Your code and progress are saved in this browser only, on this device.
  </p>

  <section class="card" aria-labelledby="keep-heading">
    <h2 id="keep-heading">Keeping your work</h2>
    <p v-if="!saving" class="status-bad" role="alert" data-testid="storage-status">
      This browser isn't letting the site save, so your work lasts only until you close the tab. Export it before you go.
    </p>
    <p v-else-if="persistence === 'persisted'" class="status-ok" data-testid="storage-status">This browser has agreed to keep your work.</p>
    <p v-else-if="persistence === 'refused'" class="status-bad" data-testid="storage-status">
      This browser may clear your work, for example Safari after 7 days without a visit, or when space runs low. Export a backup now and then.
    </p>
    <p v-else data-testid="storage-status">Clearing this site's data in your browser deletes your work, so export a backup now and then.</p>
    <p>A backup is a small file. Import it here, or in another browser or on another device, to get your work back.</p>
    <div class="actions">
      <button type="button" class="primary" data-testid="export-progress" @click="exportProgress">Export progress</button>
      <button type="button" data-testid="import-progress" @click="fileInput?.click()">Import progress…</button>
      <input ref="fileInput" type="file" accept="application/json,.json" class="visually-hidden" tabindex="-1" aria-hidden="true" data-testid="import-file" @change="importProgress" />
    </div>
    <p class="message" :class="message && (message.ok ? 'status-ok' : 'status-bad')" role="status" data-testid="progress-message">{{ message?.text }}</p>
  </section>
</template>

<style scoped>
.card {
  max-width: 44rem;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.primary {
  background: var(--accent);
  color: var(--bg);
  border-color: var(--accent);
}
/* Reserve the line so a message never pushes anything around. */
.message {
  min-height: 3em;
  margin-bottom: 0;
}
</style>
