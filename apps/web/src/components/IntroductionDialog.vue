<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { LANGUAGE_NAMES, LANGUAGE_ORDER } from '../content/languages.ts'
import type { Language } from '@practice/judge'
import { lessons, startLesson } from '../workspace/introduction.ts'
import LanguageBadge from './LanguageBadge.vue'

/** `language` skips the language step: the learner picked the tutorial challenge from the catalogue. */
const props = defineProps<{ replay?: boolean, language?: Language | undefined }>()
const emit = defineEmits<{ dismiss: []; choose: [Language] }>()
const router = useRouter()
const dialog = ref<HTMLDialogElement>()
const title = ref<HTMLElement>()
const selected = ref<Language | undefined>(props.language)
const answer = ref<0 | 1>()
let departure: number | undefined
onBeforeUnmount(() => clearTimeout(departure))
onMounted(() => dialog.value?.showModal())

function cancel() {
  clearTimeout(departure)
  emit('dismiss')
}

function choose(language?: Language) {
  selected.value = language
  if (language) emit('choose', language)
  void nextTick(() => title.value?.focus())
}

function begin(choice?: 0 | 1) {
  const language = selected.value
  if (!language || answer.value !== undefined) return
  if (choice === undefined) return openChallenge(language)
  answer.value = choice
  departure = window.setTimeout(() => openChallenge(language, choice), 1100)
}

function openChallenge(language: Language, choice?: 0 | 1) {
  startLesson({ language, replay: props.replay, ...(choice === undefined ? {} : { choice }) })
  emit('dismiss')
  void router.push('/solve/' + lessons[language].id + '/' + language)
}
</script>

<template>
  <dialog ref="dialog" class="journey" aria-labelledby="intro-title" @cancel="cancel">
    <div v-if="!selected" class="art"></div>
    <div class="words" :class="{ lesson: selected, departing: answer !== undefined }">
      <div v-if="selected" class="top"><button :disabled="answer !== undefined" @click="choose()">← Back</button>{{ LANGUAGE_NAMES[selected] }}</div>
      <div id="step" class="step">Tutorial · Step {{ selected ? 2 : 1 }} of 3</div>
      <h2 id="intro-title" ref="title" tabindex="-1" aria-describedby="step">{{ selected ? lessons[selected].title : 'Welcome, new apprentice.' }}</h2>
      <template v-if="!selected">
        <p class="pitch">Free coding challenges that run in your browser. No account, nothing to install.</p>
        <p>Which path will you walk?</p>
        <div class="langs">
          <button v-for="l in LANGUAGE_ORDER" :key="l" @click="choose(l)">
            <LanguageBadge :language="l" />{{ LANGUAGE_NAMES[l] }}
          </button>
        </div>
      </template>
      <template v-else>
        <p>{{ lessons[selected].question }}</p>
        <pre>{{ lessons[selected].sample }}</pre>
        <button v-for="i in ([0, 1] as const)" :key="i" class="pick" :class="{ chosen: answer === i }" :disabled="answer !== undefined" @click="begin(i)">
          <small>{{ i ? 'B' : 'A' }}</small>
          <code><span>{{ lessons[selected].keyword }}</span> {{ lessons[selected].answers[i] }}</code>
        </button>
      </template>
      <div role="status">
        <div v-if="answer !== undefined" class="departure">Taking you to the challenge area…</div>
      </div>
      <footer v-if="answer === undefined">
        <button v-if="selected" @click="begin()">Write my own</button>
        <button @click="emit('dismiss')">Skip the tutorial</button>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.art {
  height: clamp(118px, 34vw, 182px);
  background: url('../sensei.webp') center / cover;
  mask-image: linear-gradient(black 82%, #000c 91%, transparent);
}
[data-theme='dark'] .art { filter: brightness(.8); }
.words { padding: 12px clamp(14px, 4vw, 32px) 22px; }
h2 { font: normal clamp(26px, 7vw, 38px)/1.14 Georgia, serif; letter-spacing: -.03em; margin: 6px 0 9px; outline: none; }
p { color: var(--muted); margin: 0 0 22px; }
.pitch { color: var(--text); margin-bottom: 10px; text-wrap: balance; }
button { background: none; color: var(--accent); font-weight: 600; border: none; padding: 6px 0; }
/* Six languages: three across (3 + 3), or two across (2 + 2 + 2) when three won't fit. */
.langs { display: grid; grid-template-columns: repeat(auto-fit, minmax(max(30%, 92px), 1fr)); gap: 8px; }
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
.step { color: var(--accent); font-size: .8rem; font-weight: 650; letter-spacing: .06em; text-transform: uppercase; }
.departing button:disabled { opacity: .52; }
.departing .chosen:disabled { opacity: 1; border-color: var(--accent); background: var(--accent-soft); }
.chosen small { background: var(--accent); color: var(--surface); }
.departure {
  position: relative; margin-top: 18px; padding: 6px 0; color: var(--accent); font-weight: 600;
}
.departure::after {
  content: ''; position: absolute; inset: auto 0 -3px; height: 3px;
  border-radius: 2px; background: currentColor; transform-origin: left;
}
@media (prefers-reduced-motion: no-preference) {
  .lesson { animation: arrive .44s ease-out; }
  .pick { transition: opacity .22s, background-color .22s, border-color .22s; }
  .departure::after { animation: trace 1.1s ease-in-out; }
  @keyframes arrive { from { opacity: 0; transform: translateY(10px); } }
  @keyframes trace { from { transform: scaleX(0); } }
}
</style>
