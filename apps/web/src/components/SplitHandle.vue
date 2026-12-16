<script setup lang="ts">
/**
 * A divider that shares the space between two panes: drag it, or
 * focus it and use the arrow keys. The value is the first pane's share of the
 * space both panes have together.
 */
const props = withDefaults(
  defineProps<{
    modelValue: number
    label: string
    /** The two panes, measured when a drag starts. */
    panes: () => [HTMLElement | null | undefined, HTMLElement | null | undefined]
    vertical?: boolean
    min?: number
    max?: number
  }>(),
  { min: 0.15, max: 0.85 },
)
const emit = defineEmits<{ 'update:modelValue': [value: number]; commit: [value: number] }>()

const STEP = 0.05
const clamp = (v: number) => Math.min(props.max, Math.max(props.min, v))

const pointer = (event: PointerEvent) => props.vertical ? event.clientX : event.clientY
const size = (element: HTMLElement) => element.getBoundingClientRect()[props.vertical ? 'width' : 'height']
let drag: { origin: number; first: number; both: number } | null = null

function down(event: PointerEvent) {
  const [a, b] = props.panes()
  if (!a || !b || event.button !== 0) return
  const first = size(a)
  drag = { origin: pointer(event), first, both: first + size(b) }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  event.preventDefault()
}

function move(event: PointerEvent) {
  if (!drag || drag.both <= 0) return
  emit('update:modelValue', clamp((drag.first + pointer(event) - drag.origin) / drag.both))
}

function up() {
  if (!drag) return
  drag = null
  emit('commit', props.modelValue)
}

function key(event: KeyboardEvent) {
  const next = {
    [props.vertical ? 'ArrowLeft' : 'ArrowUp']: props.modelValue - STEP,
    [props.vertical ? 'ArrowRight' : 'ArrowDown']: props.modelValue + STEP,
    Home: props.min,
    End: props.max,
  }[event.key]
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
    :aria-orientation="vertical ? 'vertical' : 'horizontal'"
    :aria-label="label"
    :aria-valuenow="Math.round(modelValue * 100)"
    :aria-valuemin="Math.round(min * 100)"
    :aria-valuemax="Math.round(max * 100)"
    :data-testid="vertical ? 'column-handle' : 'split-handle'"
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
.split-handle[aria-orientation='vertical'] {
  cursor: col-resize;
  height: 100%;
}
.split-handle[aria-orientation='vertical']::before {
  height: 3rem;
  width: 4px;
}
.split-handle:hover::before,
.split-handle:focus-visible::before {
  background: var(--accent);
}
</style>
