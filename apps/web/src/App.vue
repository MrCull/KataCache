<script setup lang="ts">
import { siteConfig } from './config.ts'

// Shows which build is running, so a stale cache is easy to spot.
const version = `${siteConfig.build.slice(0, 7)} · ${siteConfig.builtAt.slice(0, 16).replace('T', ' ')} UTC`
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <RouterLink to="/challenges" class="brand">{{ siteConfig.displayName }}</RouterLink>
    <nav aria-label="Main">
      <RouterLink to="/challenges">Challenges</RouterLink>
      <RouterLink to="/diagnostics">Diagnostics</RouterLink>
    </nav>
  </header>
  <main id="main" tabindex="-1">
    <RouterView />
  </main>
  <footer class="site-footer" data-testid="build-version" :title="`Build ${siteConfig.build}, built ${siteConfig.builtAt}`">{{ version }}</footer>
</template>
