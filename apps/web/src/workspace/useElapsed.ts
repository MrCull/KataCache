import { ref, watch } from 'vue'

/** Milliseconds since `running` last turned true, updated four times a second while it stays true. */
export function useElapsed(running: () => boolean) {
  const elapsedMs = ref(0)
  watch(running, (now, _, onCleanup) => {
    if (!now) return
    const start = performance.now()
    elapsedMs.value = 0
    const timer = window.setInterval(() => {
      elapsedMs.value = performance.now() - start
    }, 250)
    onCleanup(() => clearInterval(timer))
  })
  return elapsedMs
}
