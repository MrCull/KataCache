<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { siteConfig } from './config.ts'
import { checkPersistence, persistence } from './storage/db.ts'
import ThemeToggle from './components/ThemeToggle.vue'
import QuickSearch from './shell/QuickSearch.vue'
import StreakBadge from './shell/StreakBadge.vue'
import { hasSolved } from './shell/streak.ts'
import { continueTo, loadLastOpened, refreshResume } from './shell/lastOpened.ts'

// Shows which build is running, so a stale cache is easy to spot.
const version = `${siteConfig.build.slice(0, 7)} · ${siteConfig.builtAt.slice(0, 16).replace('T', ' ')} UTC`

const route = useRoute()
onMounted(() => {
  void checkPersistence()
  void loadLastOpened()
})
// Continue follows the latest unfinished work, which changes as the learner edits and runs.
watch(() => route.path, () => void refreshResume(), { immediate: true })
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header" :class="{ solving: route.name === 'solve' }">
    <RouterLink to="/" class="brand"><img :src="'/favicon.svg'" width="35" height="35" alt=""><span class="brand-name">{{ siteConfig.displayName }}</span></RouterLink>
    <nav aria-label="Main">
      <RouterLink to="/">
        <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
        Challenges
      </RouterLink>
      <RouterLink to="/progress">
        <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V3m0 17h17M9 15v-4m5 4V5m5 10V8" /></svg>
        Progress
      </RouterLink>
      <RouterLink v-if="continueTo && route.path !== `/solve/${continueTo.id}/${continueTo.language}`" :to="`/solve/${continueTo.id}/${continueTo.language}`" class="continue" data-testid="continue">
        Continue: {{ continueTo.title }}
      </RouterLink>
    </nav>
    <div class="header-tools">
      <StreakBadge />
      <ThemeToggle />
    </div>
  </header>
  <QuickSearch />
  <main id="main" tabindex="-1" :data-width="route.meta.width ?? 'reading'">
    <RouterView />
  </main>
  <!-- Only once there's a solve to lose, and at the very bottom, so it never moves the page when it appears. -->
  <p v-if="hasSolved && persistence === 'refused' && route.name !== 'progress'" class="storage-warning" data-testid="storage-warning">
    This browser may clear your saved work. <RouterLink to="/progress">Back it up</RouterLink>
  </p>
  <!-- Diagnostics help when something breaks; they aren't a learner's next step, so they live down here, not in the main nav. -->
  <footer class="site-footer">
    <span data-testid="build-version" :title="`Build ${siteConfig.build}, built ${siteConfig.builtAt}`">{{ version }}</span>
    · <RouterLink to="/about" data-testid="about-link">About</RouterLink>
    · <RouterLink to="/diagnostics" data-testid="diagnostics-link">Diagnostics</RouterLink>
    · <RouterLink to="/licences" data-testid="licences-link">Licences</RouterLink>
    · <a :href="siteConfig.repoUrl" target="_blank" rel="noopener noreferrer" data-testid="repo-link">GitHub</a>
  </footer>
</template>
