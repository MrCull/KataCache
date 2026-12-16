<script setup lang="ts">
/**
 * A horizontal divider that shares the height between two panes: drag it, or
 * focus it and use the arrow keys. The value is the first pane's share of the
 * height both panes have together (their flex-grow ratio).
 */
const props = withDefaults(
  defineProps<{
    modelValue: number
    label: string
    /** The two panes, measured when a drag starts. */
    panes: () => [HTMLElement | null | undefined, HTMLElement | null | undefined]
    min?: number
    max?: number
  }>(),
  { min: 0.15, max: 0.85 },
)
const emit = defineEmits<{ 'update:modelValue': [value: number]; commit: [value: number] }>()

const STEP = 0.05
const clamp = (v: number) => Math.min(props.max, Math.max(props.min, v))

let drag: { y: number; first: number; both: number } | null = null

function down(event: PointerEvent) {
  const [a, b] = props.panes()
  if (!a || !b || event.button !== 0) return
  const first = a.getBoundingClientRect().height
  drag = { y: event.clientY, first, both: first + b.getBoundingClientRect().height }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  event.preventDefault()
}

function move(event: PointerEvent) {
  if (!drag || drag.both <= 0) return
  emit('update:modelValue', clamp((drag.first + event.clientY - drag.y) / drag.both))
}

function up() {
  if (!drag) return
  drag = null
  emit('commit', props.modelValue)
}

function key(event: KeyboardEvent) {
  const next = { ArrowUp: props.modelValue - STEP, ArrowDown: props.modelValue + STEP, Home: props.min, End: props.max }[event.key]
  if (next === undefined) return
  event.preventDefault()
  const value = clamp(next)
  emit('update:modelValue', value)
  emit('commit', value)
}
</script>

<template>
  <div
    class="split-handle"
    role="separator"
    tabindex="0"
    aria-orientation="horizontal"
    :aria-label="label"
    :aria-valuenow="Math.round(modelValue * 100)"
    :aria-valuemin="Math.round(min * 100)"
    :aria-valuemax="Math.round(max * 100)"
    data-testid="split-handle"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="up"
    @keydown="key"
  ></div>
</template>

<style scoped>
.split-handle {
  flex: none;
  height: 0.75rem;
  cursor: row-resize;
  touch-action: none;
  display: grid;
  place-items: center;
  border-radius: 6px;
}
.split-handle::before {
  content: '';
  width: 3rem;
  height: 4px;
  border-radius: 2px;
  background: var(--border);
}
.split-handle:hover::before,
.split-handle:focus-visible::before {
  background: var(--accent);
}
</style>
