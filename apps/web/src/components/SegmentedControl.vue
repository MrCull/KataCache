<script setup lang="ts" generic="T extends string">
/** A row of radio buttons. Arrow keys move the choice; Tab leaves the group. */
const props = defineProps<{ options: readonly { value: T; label: string; icon?: string }[]; modelValue: T; label: string }>()
const emit = defineEmits<{ 'update:modelValue': [T] }>()

function onKey(event: KeyboardEvent, at: number) {
  const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  event.preventDefault()
  emit('update:modelValue', props.options[(at + step + props.options.length) % props.options.length]!.value)
  const group = (event.currentTarget as HTMLElement).parentElement
  requestAnimationFrame(() => group?.querySelector<HTMLElement>('[aria-checked=true]')?.focus())
}
</script>

<template>
  <div class="segmented" role="radiogroup" :aria-label="label">
    <button
      v-for="(o, i) in options"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="o.value === modelValue"
      :aria-label="o.icon ? o.label : undefined"
      :title="o.icon ? o.label : undefined"
      :tabindex="o.value === modelValue ? 0 : -1"
      :class="{ 'icon-only': o.icon }"
      @click="emit('update:modelValue', o.value)"
      @keydown="onKey($event, i)"
    >
      <svg v-if="o.icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="o.icon" /></svg>
      <template v-else>{{ o.label }}</template>
    </button>
  </div>
</template>

<style scoped>
.segmented {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface-2);
}
button {
  height: 2rem;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 9px;
  background: none;
  color: var(--muted);
  font-size: 0.85rem;
}
button:hover {
  color: var(--text);
}
button[aria-checked='true'] {
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 3px rgba(20, 20, 40, 0.12);
}
.icon-only {
  width: 2.2rem;
  padding: 0;
  display: grid;
  place-items: center;
}
svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
