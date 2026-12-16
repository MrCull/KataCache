<script setup lang="ts">
// "Add using": the common .NET namespaces, one click to import. Nothing is imported implicitly.
import { computed, ref } from 'vue'
import { NAMESPACE_MENU, importedNamespaces } from '@practice/judge'

const props = defineProps<{ source: string; banned: readonly string[] }>()
const emit = defineEmits<{ add: [namespace: string] }>()
const menu = ref<HTMLDetailsElement>()

const imported = computed(() => importedNamespaces(props.source))

function add(ns: string) {
  emit('add', ns)
  if (menu.value) menu.value.open = false
}
</script>

<template>
  <details ref="menu" class="namespace-menu" data-testid="namespace-menu">
    <summary>Add using</summary>
    <ul>
      <li v-for="item in NAMESPACE_MENU" :key="item.namespace">
        <button
          type="button"
          :disabled="imported.has(item.namespace) || banned.includes(item.namespace)"
          :data-testid="`add-using-${item.namespace}`"
          @click="add(item.namespace)"
        >
          <code>{{ item.namespace }}</code>
          <span class="about">
            <template v-if="banned.includes(item.namespace)">Not allowed in this challenge</template>
            <template v-else-if="imported.has(item.namespace)">✓ Added</template>
            <template v-else>{{ item.about }}</template>
          </span>
        </button>
      </li>
      <li class="tip">Or put the cursor on a name like <code>List</code> in the editor and press Ctrl+. (Cmd+. on a Mac)</li>
    </ul>
  </details>
</template>

<style scoped>
.namespace-menu {
  position: relative;
}
summary {
  cursor: pointer;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.25rem 0.6rem;
  list-style: none;
  font-size: 0.87rem;
  color: var(--muted);
}
summary::after {
  content: ' ▾';
}
ul {
  position: absolute;
  z-index: 5;
  top: calc(100% + 0.25rem);
  right: 0;
  max-height: min(40vh, 18rem);
  box-shadow: var(--shadow);
  overflow-y: auto;
  margin: 0;
  padding: 0.25rem;
  list-style: none;
  width: min(30rem, 90vw);
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
/* Narrow screens: the list opens in place, full width, instead of floating off the edge. */
@media (max-width: 900px) {
  .namespace-menu[open] {
    flex-basis: 100%;
  }
  ul {
    position: static;
    width: auto;
    max-height: none;
  }
}
.tip {
  color: var(--muted);
  font-size: 0.85rem;
  border-top: 1px solid var(--border);
  margin-top: 0.25rem;
  padding: 0.4rem 0.5rem 0.2rem;
}
/* Phones have no Ctrl+. */
@media (pointer: coarse) {
  .tip {
    display: none;
  }
}
li button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  text-align: left;
  border: none;
  background: none;
  padding: 0.3rem 0.5rem;
}
li button:not(:disabled):hover {
  background: var(--surface);
}
li button:disabled {
  opacity: 0.65;
  cursor: default;
}
.about {
  color: var(--muted);
  font-size: 0.85rem;
}
</style>
