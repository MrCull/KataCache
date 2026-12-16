<script setup lang="ts">
// Switches the entry point between its language's function styles (e.g. a
// JS function declaration and an arrow function). Shows the style the code
// is in now; neither is pressed when the entry point can't be found.
import { computed } from 'vue'
import { detectStyle, FUNCTION_STYLES, type FunctionStyle, type Language } from '@practice/judge'

const props = defineProps<{ source: string; language: Language; entry: string; disabled?: boolean }>()
const emit = defineEmits<{ choose: [style: FunctionStyle] }>()

const options = computed(() => FUNCTION_STYLES[props.language])
const current = computed(() => detectStyle(props.source, props.language, props.entry))
</script>

<template>
  <div v-if="options.length > 1" class="styles" role="group" aria-label="Function style" data-testid="function-style">
    <button
      v-for="o in options"
      :key="o.style"
      type="button"
      :aria-pressed="current === o.style"
      :title="o.description"
      :disabled="disabled"
      :data-testid="`function-style-${o.style}`"
      @click="current !== o.style && emit('choose', o.style)"
    >
      <code>{{ o.label }}</code>
    </button>
  </div>
</template>

<style scoped>
.styles {
  display: inline-flex;
}
.styles button {
  border-radius: 0;
  border-color: var(--border);
  font-size: 0.82rem;
  padding: 0.32rem 0.62rem;
  color: var(--muted);
}
.styles button:first-child {
  border-radius: var(--radius) 0 0 var(--radius);
}
.styles button:last-child {
  border-radius: 0 var(--radius) var(--radius) 0;
}
.styles button + button {
  margin-left: -1px;
}
.styles button[aria-pressed='true'] {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
  font-weight: 600;
  position: relative;
}
</style>
