<script setup lang="ts">
import type { Completion } from '../storage/db.ts'
import type { IndexEntry } from '../content/catalogue.ts'
import { formatDuration } from '../workspace/activity.ts'

defineProps<{ completion: Completion; languageName: string; language: string; next: IndexEntry | null }>()
</script>

<template>
  <section class="completion" aria-labelledby="completion-heading" data-testid="completion">
    <h3 id="completion-heading">
      {{ completion.repeat ? 'Solved again' : completion.firstPass ? 'Solved!' : 'Solved' }}
      <span v-if="completion.personalBest && !completion.firstPass" class="pb" data-testid="personal-best">New personal best</span>
    </h3>
    <dl class="stats">
      <div>
        <dt>Time</dt>
        <dd data-testid="solve-time">{{ formatDuration(completion.activeMs) }}</dd>
      </div>
      <div>
        <dt>Runs</dt>
        <dd data-testid="solve-runs">{{ completion.runs }}</dd>
      </div>
      <div>
        <dt>Submits</dt>
        <dd data-testid="solve-submits">{{ completion.submits }}</dd>
      </div>
      <div>
        <dt>Language</dt>
        <dd>{{ languageName }}</dd>
      </div>
      <div v-if="!completion.firstPass">
        <dt>Your fastest</dt>
        <dd data-testid="solve-fastest">{{ formatDuration(completion.fastestMs) }}</dd>
      </div>
    </dl>
    <p class="muted">
      {{ completion.repeat ? 'These are your stats from when you first solved it. Reset the code to time a fresh solve.' : 'Time counts editing and running, not pauses over 5 minutes.' }}
    </p>
    <p class="actions">
      <RouterLink v-if="next" :to="`/solve/${next.id}/${language}`" class="button primary" data-testid="next-challenge">
        Next challenge: {{ next.title }} →
      </RouterLink>
      <template v-else>
        <span>That was the last challenge in {{ languageName }}.</span>
        <RouterLink to="/challenges" class="button" data-testid="next-challenge">Back to challenges</RouterLink>
      </template>
    </p>
  </section>
</template>

<style scoped>
.completion {
  border: 1px solid var(--border);
  border-left: 4px solid var(--accent);
  border-radius: var(--radius);
  padding: 0.5rem 0.75rem;
  margin: 0.5rem 0;
}
h3 {
  font-size: 1.05rem;
  margin: 0 0 0.5rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: baseline;
}
.pb {
  font-size: 0.85rem;
  border: 1px solid var(--accent);
  border-radius: 999px;
  padding: 0 0.5rem;
}
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin: 0;
}
dt {
  color: var(--muted);
  font-size: 0.85rem;
}
dd {
  margin: 0;
  font-weight: 600;
}
.muted {
  color: var(--muted);
  font-size: 0.85rem;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 0;
}
.button {
  display: inline-block;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.4rem 0.9rem;
  text-decoration: none;
}
.primary {
  background: var(--accent);
  color: var(--bg);
  border-color: var(--accent);
  font-weight: 600;
}
</style>
