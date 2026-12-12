<script setup lang="ts">
import { siteConfig } from './config.ts'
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
</template>
