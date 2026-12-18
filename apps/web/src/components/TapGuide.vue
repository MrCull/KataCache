<script setup lang="ts">
import { onMounted, ref } from 'vue'

/**
 * The tutorial's pretend finger: a dot that appears in the middle of the screen (or on `from`), glides to `target`
 * and taps it, so the learner's eye starts where they were looking and ends where the tutorial wants it.
 * Decoration only, and skipped when the learner asks for less motion.
 */
const props = defineProps<{ target: HTMLElement | undefined, from?: HTMLElement | undefined }>()
const style = ref<Record<string, string>>()

onMounted(() => {
  const box = props.target?.getBoundingClientRect()
  if (!box) return
  const [x, y] = tapPoint(box)
  const [fromX, fromY] = props.from ? tapPoint(props.from.getBoundingClientRect()) : [window.innerWidth / 2, window.innerHeight / 2]
  style.value = { left: x + 'px', top: y + 'px', '--from-x': fromX - x + 'px', '--from-y': fromY - y + 'px' }
})

/** A little right of and below an element's middle, where a thumb would press. */
function tapPoint(box: DOMRect): [number, number] {
  return [box.left + Math.min(box.width * 0.65, box.width / 2 + 40), box.top + Math.min(box.height * 0.6, 28)]
}
</script>

<template>
  <Teleport to="body">
    <span v-if="style" class="tap-guide" :style="style" aria-hidden="true"></span>
  </Teleport>
</template>

<style scoped>
.tap-guide { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .tap-guide {
    display: block; position: fixed; z-index: 50; width: 22px; height: 22px; margin: -11px 0 0 -11px;
    background: white; border: 2px solid var(--accent); border-radius: 50%;
    box-shadow: 0 2px 10px #0004; pointer-events: none; animation: glide 2s both;
  }
  @keyframes glide {
    0% { opacity: 0; transform: translate(var(--from-x), var(--from-y)) scale(1.6); }
    14% { opacity: 1; transform: translate(var(--from-x), var(--from-y)); }
    24% { transform: translate(var(--from-x), var(--from-y)); animation-timing-function: ease-in-out; }
    62% { opacity: 1; transform: none; }
    72% { opacity: 1; transform: scale(.7); }
    100% { opacity: 0; transform: scale(2); }
  }
}
</style>
