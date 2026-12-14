<script setup lang="ts">
import type { Language } from '@practice/judge'
import LanguageBadge from './LanguageBadge.vue'
import { LANGUAGE_NAMES } from '../content/languages.ts'

/** "I'm practising …": the first control learners see (docs/decisions/2026-12-14-visual-design.md). */
const props = defineProps<{ languages: readonly Language[]; modelValue: Language; label?: string }>()
const emit = defineEmits<{ 'update:modelValue': [Language] }>()

// A radio group: arrow keys move the choice, Tab leaves the group.
function onKey(event: KeyboardEvent, at: number) {
  const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  event.preventDefault()
  const next = props.languages[(at + step + props.languages.length) % props.languages.length]!
  emit('update:modelValue', next)
  const group = (event.currentTarget as HTMLElement).parentElement
  requestAnimationFrame(() => group?.querySelector<HTMLElement>('[aria-checked=true]')?.focus())
}
</script>

<template>
  <div class="language-picker" role="radiogroup" :aria-label="label ?? 'Language you\'re practising'">
    <slot />
    <button
      v-for="(l, i) in languages"
      :key="l"
      type="button"
      role="radio"
      :aria-checked="l === modelValue"
      :tabindex="l === modelValue ? 0 : -1"
      :data-lang="l"
      @click="emit('update:modelValue', l)"
      @keydown="onKey($event, i)"
    >
      <LanguageBadge :language="l" /><span>{{ LANGUAGE_NAMES[l] }}</span>
    </button>
  </div>
</template>

<style scoped>
.language-picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}
button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  height: 2.5rem;
  padding: 0 0.9rem 0 0.55rem;
  border-radius: 12px;
  border-color: var(--border);
  color: var(--muted);
  font-weight: 600;
}
button:hover {
  color: var(--text);
}
button[aria-checked='true'] {
  color: var(--text);
  border-color: var(--text);
  box-shadow: 0 0 0 1px var(--text);
}
button:not([aria-checked='true']) .language-badge {
  filter: saturate(0.25);
  opacity: 0.7;
}
</style>
