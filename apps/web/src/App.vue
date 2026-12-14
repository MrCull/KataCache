<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { siteConfig } from './config.ts'
import { checkPersistence, persistence } from './storage/db.ts'
import ThemeToggle from './components/ThemeToggle.vue'

// Shows which build is running, so a stale cache is easy to spot.
const version = `${siteConfig.build.slice(0, 7)} · ${siteConfig.builtAt.slice(0, 16).replace('T', ' ')} UTC`

const route = useRoute()
onMounted(() => void checkPersistence())
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <RouterLink to="/challenges" class="brand"><span class="brand-mark" aria-hidden="true">K</span>{{ siteConfig.displayName }}</RouterLink>
    <nav aria-label="Main">
      <RouterLink to="/challenges">Challenges</RouterLink>
      <RouterLink to="/progress">Progress</RouterLink>
      <RouterLink to="/diagnostics">Diagnostics</RouterLink>
    </nav>
    <div class="header-tools">
      <ThemeToggle />
    </div>
  </header>
  <main id="main" tabindex="-1">
    <RouterView />
  </main>
  <!-- At the very bottom, so it never moves the page when it appears. -->
  <p v-if="persistence === 'refused' && route.name !== 'progress'" class="storage-warning" data-testid="storage-warning">
    This browser may clear your saved work. <RouterLink to="/progress">Back it up</RouterLink>
  </p>
  <footer class="site-footer" data-testid="build-version" :title="`Build ${siteConfig.build}, built ${siteConfig.builtAt}`">{{ version }}</footer>
</template>
