<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Language } from '@practice/judge'
import { LANGUAGE_NAMES, LANGUAGE_ORDER } from '../content/languages.ts'
import { expressions, introId, startLesson } from '../workspace/introduction.ts'
import LanguageBadge from './LanguageBadge.vue'

const props = defineProps<{ replay?: boolean }>()
const emit = defineEmits<{ dismiss: []; choose: [Language] }>()
const router = useRouter()
const dialog = ref<HTMLDialogElement>()
const title = ref<HTMLElement>()
const selected = ref<Language>()
onMounted(() => dialog.value?.showModal())

function choose(language?: Language) {
  selected.value = language
  if (language) emit('choose', language)
  void nextTick(() => title.value?.focus())
}

function begin(choice?: 0 | 1) {
  const language = selected.value
  if (!language) return
  startLesson({ language, replay: props.replay, ...(choice === undefined ? {} : { choice }) })
  emit('dismiss')
  void router.push('/solve/' + introId + '/' + language)
}
</script>

<template>
  <dialog ref="dialog" class="journey" aria-labelledby="intro-title" @cancel="emit('dismiss')">
    <div v-if="!selected" class="art"></div>
    <div class="words" :class="{ lesson: selected }">
      <div v-if="selected" class="top"><button @click="choose()">← Back</button>{{ LANGUAGE_NAMES[selected] }}</div>
      <h2 id="intro-title" ref="title" tabindex="-1">{{ selected ? 'Biggest value' : 'Welcome, challenger.' }}</h2>
      <template v-if="!selected">
        <p>Choose your language.</p>
        <div class="langs">
          <button v-for="language in LANGUAGE_ORDER" :key="language" @click="choose(language)">
            <LanguageBadge :language="language" />{{ LANGUAGE_NAMES[language] }}
          </button>
        </div>
      </template>
      <template v-else>
        <p>Which returns the largest number?</p>
        <pre>[3, 9, 4] → 9</pre>
        <button v-for="i in ([0, 1] as const)" :key="i" class="pick" @click="begin(i)">
          <small>{{ i ? 'B' : 'A' }}</small>
          <code><span>return</span> {{ expressions[selected][i] }};</code>
        </button>
      </template>
      <footer>
        <button v-if="selected" @click="begin()">Write my own</button>
        <button @click="emit('dismiss')">Skip introduction</button>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.art {
  height: clamp(110px, 32vw, 164px);
  background: url('../charcoal-journey.webp') 67% center / cover;
  filter: saturate(.62) contrast(.9) brightness(1.03);
  mask-image: linear-gradient(black 74%, #000c 85%, transparent);
}
[data-theme='dark'] .art { filter: brightness(.66) hue-rotate(22deg); }
.words { padding: 12px clamp(14px, 4vw, 32px) 22px; }
h2 { font: normal clamp(26px, 7vw, 38px)/1.14 Georgia, serif; letter-spacing: -.03em; margin: 6px 0 9px; outline: none; }
p { color: var(--muted); margin: 0 0 22px; }
button { background: none; color: var(--accent); font-weight: 600; border: none; padding: 6px 0; }
.langs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(29%, 112px), 1fr)); gap: 8px; }
.langs button, .pick {
  display: flex; align-items: center; gap: 10px; padding: 16px 2px;
  border: 1px solid var(--border-strong); border-radius: 12px;
  background: var(--surface); color: var(--text); font-size: clamp(12px, 3.3vw, 15px);
}
.langs button { flex-direction: column; }
.langs button:hover, .pick:hover { border-color: var(--accent); background: var(--accent-soft); }
.language-badge { width: 37px; height: 37px; font-size: 16px; }
.lesson { text-align: left; padding-top: 22px; }
.top, footer { display: flex; justify-content: space-between; align-items: center; margin: 0 0 16px; color: var(--muted); }
footer { margin: 18px 0 0; }
footer button:last-child { color: var(--muted); text-decoration: underline; text-underline-offset: 4px; }
footer button:only-child { margin: auto; }
pre { background: var(--surface-2); border-radius: 9px; padding: 12px; }
.pick { width: 100%; padding: 17px 10px; margin-top: 12px; text-align: left; }
small { color: var(--accent); background: var(--accent-soft); padding: 5px 9px; border-radius: 7px; }
code { background: none; font: 500 clamp(12px, 3.45vw, 16px) var(--mono); overflow-wrap: anywhere; padding: 0; }
code span { color: color-mix(in srgb, #c052ba, var(--text) 40%); }
</style>
