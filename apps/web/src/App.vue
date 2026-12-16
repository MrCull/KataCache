<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { siteConfig } from './config.ts'
import { checkPersistence, persistence } from './storage/db.ts'
import ThemeToggle from './components/ThemeToggle.vue'
import QuickSearch from './shell/QuickSearch.vue'
import StreakBadge from './shell/StreakBadge.vue'
import { lastOpened, loadLastOpened } from './shell/lastOpened.ts'

// Shows which build is running, so a stale cache is easy to spot.
const version = `${siteConfig.build.slice(0, 7)} · ${siteConfig.builtAt.slice(0, 16).replace('T', ' ')} UTC`

const route = useRoute()
onMounted(() => {
  void checkPersistence()
  void loadLastOpened()
})
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <RouterLink to="/challenges" class="brand"><span class="brand-mark" aria-hidden="true">K</span><span class="brand-name">{{ siteConfig.displayName }}</span></RouterLink>
    <nav aria-label="Main">
      <RouterLink to="/challenges">Challenges</RouterLink>
      <RouterLink v-if="lastOpened" :to="`/solve/${lastOpened.id}/${lastOpened.language}`" class="continue" data-testid="continue">
        Continue: {{ lastOpened.title }}
      </RouterLink>
      <RouterLink to="/progress">Progress</RouterLink>
    </nav>
    <div class="header-tools">
      <StreakBadge />
      <ThemeToggle />
    </div>
  </header>
  <QuickSearch />
  <main id="main" tabindex="-1">
    <RouterView />
  </main>
  <!-- At the very bottom, so it never moves the page when it appears. -->
  <p v-if="persistence === 'refused' && route.name !== 'progress'" class="storage-warning" data-testid="storage-warning">
    This browser may clear your saved work. <RouterLink to="/progress">Back it up</RouterLink>
  </p>
  <!-- Diagnostics help when something breaks; they aren't a learner's next step, so they live down here, not in the main nav. -->
  <footer class="site-footer">
    <span data-testid="build-version" :title="`Build ${siteConfig.build}, built ${siteConfig.builtAt}`">{{ version }}</span>
    · <RouterLink to="/diagnostics" data-testid="diagnostics-link">Diagnostics</RouterLink>
  </footer>
</template>
