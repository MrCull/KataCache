<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CaseVerdict, ChallengeMeta, Language } from '@practice/judge'
import { siteConfig } from '../config.ts'
import { reportUrl } from '../workspace/report.ts'
import { track } from '../analytics.ts'

/**
 * "Report a problem": a dialog that opens a prefilled GitHub issue.
 * The learner's code goes only if they tick the box. A dialog, so nothing on the page moves.
 */
const props = defineProps<{ meta: ChallengeMeta; language: Language; failing: CaseVerdict | null; source: string }>()

const dialog = ref<HTMLDialogElement | null>(null)
const includeCode = ref(false)

const url = computed(() =>
  reportUrl({
    challengeId: props.meta.id,
    title: props.meta.title,
    revision: props.meta.revision,
    language: props.language,
    build: siteConfig.build,
    failing: props.failing,
    ...(includeCode.value ? { code: props.source } : {}),
  }),
)

function open() {
  track('report_problem_open', { challenge_id: props.meta.id, language: props.language })
  includeCode.value = false
  dialog.value?.showModal()
}

function sent() {
  track('report_problem_sent', { challenge_id: props.meta.id, language: props.language, include_code: includeCode.value })
  dialog.value?.close()
}
</script>

<template>
  <button type="button" class="report" data-testid="report-problem" aria-label="Report a problem" title="Report a problem" @click="open">
    <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4c6-4 9 4 15 0v10c-6 4-9-4-15 0" /></svg>
    <span>Report a problem</span>
  </button>
  <dialog ref="dialog" aria-labelledby="report-heading" data-testid="report-dialog">
    <h2 id="report-heading">Report a problem</h2>
    <p>This opens a new issue on GitHub (you'll need a GitHub account), filled in with:</p>
    <ul>
      <li>the challenge, <code>{{ meta.id }}</code> revision {{ meta.revision }}</li>
      <li>your language</li>
      <li>{{ failing ? `the failing case, ${failing.caseId}` : 'no failing case (none in your last run)' }}</li>
    </ul>
    <label><input v-model="includeCode" type="checkbox" data-testid="report-include-code" /> Include my code</label>
    <p class="muted">You can check and edit everything on GitHub before you submit it.</p>
    <div class="actions">
      <a :href="url" target="_blank" rel="noopener noreferrer" class="primary" data-testid="report-open" @click="sent">Open GitHub issue</a>
      <button type="button" @click="dialog?.close()">Cancel</button>
    </div>
  </dialog>
</template>

<style scoped>
.report {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
  padding: 0.47rem 0.6rem;
  background: transparent;
  border-color: transparent;
  font-size: 0.87rem;
  color: var(--muted);
}
@media (max-width: 44rem) {
  .report span {
    display: none;
  }
}
dialog {
  max-width: min(32rem, calc(100vw - 2rem));
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
dialog::backdrop {
  background: rgb(0 0 0 / 0.4);
}
h2 {
  margin-top: 0;
  font-size: 1.15rem;
}
.muted {
  color: var(--muted);
  font-size: 0.9rem;
}
.actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.primary {
  background: var(--accent);
  color: var(--bg);
  border: 1px solid var(--accent);
  border-radius: var(--radius);
  padding: 0.3rem 0.8rem;
  text-decoration: none;
}
</style>
