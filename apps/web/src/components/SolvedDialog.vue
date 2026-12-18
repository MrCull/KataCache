<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

/** How long the fireworks go off over the dimmed page before the card appears. */
const FIREWORKS_MS = 1400

const props = defineProps<{ panel: HTMLElement | undefined; title: string; milestone: boolean }>()
const emit = defineEmits<{ dismiss: [] }>()
const dialog = ref<HTMLDialogElement>()
const summit = ref<HTMLImageElement>()
const closing = ref(false)
const revealed = ref(false)
let revealing: ReturnType<typeof setTimeout> | undefined

// Dim the page and let the fireworks go off first, then bring in the card. Without motion there are no fireworks to wait for.
onMounted(() => {
  dialog.value?.showModal()
  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : FIREWORKS_MS
  revealing = setTimeout(reveal, delay)
})
onBeforeUnmount(() => clearTimeout(revealing))

async function reveal() {
  revealed.value = true
  await nextTick()
  // The card was hidden when the dialog opened, so nothing in it could take focus then.
  if (!closing.value) dialog.value?.querySelector<HTMLElement>('.scene :is(a[href], button)')?.focus()
}

async function dismiss() {
  const el = dialog.value
  if (!el || closing.value) return
  closing.value = true
  clearTimeout(revealing)
  const panel = props.panel
  if (panel) {
    panel.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = el.getBoundingClientRect()
      const to = panel.getBoundingClientRect()
      const x = to.left - from.left + (to.width - from.width) / 2
      const y = to.top - from.top + (to.height - from.height) / 2
      const transform = `translate(${x}px,${y}px) scale(${Math.min(.9, to.width / from.width)})`
      // Collapse the illustration as the actions settle into the results pane.
      const art = summit.value
      art?.animate([{ height: art.getBoundingClientRect().height + 'px' }, { height: '0px', opacity: 0 }],
        { duration: 380, easing: 'ease-in-out', fill: 'forwards' })
      await el.animate([{ opacity: 1 }, { opacity: .9, offset: .56 }, { transform, opacity: 0 }], {
        duration: 440, easing: 'cubic-bezier(.35,0,.18,1)', fill: 'forwards',
      }).finished.catch(() => undefined)
    }
  }
  el.close()
  panel?.focus({ preventScroll: true })
  emit('dismiss')
}
</script>

<template>
  <dialog ref="dialog" class="journey" :class="{ closing }" aria-labelledby="win-title" @cancel.prevent="dismiss">
    <div class="scene" :class="{ waiting: !revealed }" data-testid="solved-card">
      <img ref="summit" class="summit" src="../summit.webp" width="1260" height="420" alt="The apprentice reaches the summit of Mount Fuji at sunrise." />
      <div class="caption">
        <h2 id="win-title">Challenge solved!</h2>
        {{ title }}
        <slot />
        <footer>
          <button @click="dismiss">Back to code</button>
          <RouterLink to="/challenges">All challenges</RouterLink>
        </footer>
      </div>
      <button class="close" aria-label="Close" @click="dismiss">×</button>
    </div>
    <div class="festival" aria-hidden="true" data-testid="fireworks">
      <div v-for="burst in milestone ? 3 : 2" :key="burst" class="firework">
        <i v-for="ray in 36" :key="ray" :style="{ rotate: ray * 10 + 'deg' }"></i>
      </div>
      <b
        v-for="i in milestone ? 68 : 42" :key="i" :style="{
          left: (i % 2 ? 100 : 0) + i * 37 % 42 - 21 + '%',
          top: i * 13 % 48 + '%', animationDelay: (i % 9) * 45 + 'ms',
          '--drift': (i * 83 % 160 - 80) + 'px',
        }"></b>
    </div>
  </dialog>
</template>

<style scoped>
dialog.journey { width: min(624px, 100% - 28px); overflow: visible; background: transparent; }
dialog.journey::backdrop { transition: opacity .44s; }
.closing .festival { display: none; }
.scene.waiting { visibility: hidden; }
.scene:not(.waiting) { animation: arrive .38s cubic-bezier(.2,.8,.3,1); }
.closing::backdrop { opacity: 0; }
.scene {
  position: relative; z-index: 1; border-radius: inherit; overflow: auto;
  max-height: 94dvh; background: #fffcf6;
}
[data-theme='dark'] .scene { background: var(--surface); }
.summit {
  display: block; width: 100%; height: auto; object-fit: cover;
  mask-image: linear-gradient(black 82%, transparent);
}
[data-theme='dark'] .summit { filter: brightness(.8); }
.caption { padding: 12px clamp(16px, 4vw, 30px) 20px; color: var(--muted); font-size: .94rem; }
h2 { font: normal clamp(28px, 8vw, 39px)/1.15 Georgia, serif; letter-spacing: -.03em; margin: 0 0 6px; color: var(--text); }
.caption :deep(.actions) { margin: 24px 0 15px; font-size: 1.06rem; }
footer { display: flex; justify-content: center; gap: 1.5rem; align-items: center; flex-wrap: wrap; }
footer :is(a, button) { padding: .65rem 0; font: inherit; font-weight: 550; }
footer :is(a, button):hover { color: var(--accent); }
button, footer a { color: var(--muted); text-decoration: underline; text-underline-offset: 4px; background: none; border: none; }
.close { position: absolute; top: 12px; right: 12px; background: #fffef5ed; color: #183d3a; text-decoration: none; font-size: 22px; border-radius: 50%; width: 36px; height: 36px; padding: 0; }
.festival { position: absolute; inset: -32px -12px; pointer-events: none; overflow: visible; }
.firework { position: absolute; left: 4%; top: 10%; --delay: 0s; }
.firework:nth-child(2) { left: 96%; top: 16%; --delay: .19s; }
.firework:nth-child(3) { left: 62%; top: -4%; --delay: .37s; }
.firework i { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: #ffe19b; box-shadow: -6px 0 #ffe19baa, -11px 0 #ffe19b66; animation: burst 1.35s ease-out var(--delay) both; }
.firework i:nth-child(even) { background: #ffab98; scale: .72; }
.festival b { position: absolute; width: 11px; height: 17px; background: #ffbdb7; clip-path: polygon(0 0,50% 17%,100% 0,100% 100%,0 100%); border-radius: 45% 45% 60% 60%; animation: petal 1.5s ease-out both; }
.festival b:nth-child(odd) { background: #fff0e4; }
@keyframes arrive { from { opacity: 0; transform: translateY(16px) scale(.96); } }
@keyframes burst {
  from { transform: translateX(0); opacity: 0; }
  18% { opacity: 1; }
  to { transform: translateX(150px); opacity: 0; }
}
@keyframes petal {
  from { transform: scale(.1); opacity: 0; }
  35% { transform: translate(var(--drift), -160px) rotate(165deg); opacity: 1; }
  to { transform: translate(0, 95px) rotate(430deg); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .festival { display: none; }
  dialog.journey::backdrop { transition: none; }
  .scene:not(.waiting) { animation: none; }
}
</style>
