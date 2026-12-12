<script setup lang="ts">
import { computed } from 'vue'
import MarkdownIt from 'markdown-it'

// Raw HTML disabled; markdown-it's link validation blocks javascript:/data: URLs.
const md = new MarkdownIt({ html: false, linkify: false, typographer: false })
const defaultLink = md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx]!.attrSet('rel', 'noopener noreferrer')
  tokens[idx]!.attrSet('target', '_blank')
  return defaultLink(tokens, idx, options, env, self)
}

const props = defineProps<{ source: string }>()
const html = computed(() => md.render(props.source))
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- sanitised: markdown-it with html disabled -->
  <div class="markdown" v-html="html"></div>
</template>

<style scoped>
.markdown :deep(code) {
  background: var(--surface);
  padding: 0 0.25em;
  border-radius: 3px;
}
.markdown :deep(p:first-child) {
  margin-top: 0;
}
</style>
