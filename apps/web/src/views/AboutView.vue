<script setup lang="ts">
import { ABOUT_POINTS, ABOUT_WHY } from '../about.ts'
import { siteConfig } from '../config.ts'
</script>

<template>
  <h1>About {{ siteConfig.displayName }}</h1>
  <p v-for="(line, i) in ABOUT_WHY" :key="i" class="why">{{ line }}</p>
  <ul class="points" data-testid="about-points">
    <li v-for="p in ABOUT_POINTS" :key="p.title" class="card">
      <h2>{{ p.title }}</h2>
      <p>{{ p.text }}</p>
    </li>
  </ul>
  <p>
    <RouterLink to="/challenges">Browse the challenges</RouterLink>
    · <a :href="siteConfig.repoUrl" target="_blank" rel="noopener noreferrer">Source on GitHub</a>
    · <RouterLink to="/licences">Open-source licences</RouterLink>
  </p>
</template>

<style scoped>
.why {
  font-size: 1.1em;
}
.points {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
  margin: 1.5rem 0;
  padding: 0;
  list-style: none;
}
.points h2 {
  margin-top: 0;
  font-size: 1.05rem;
}
.points p {
  margin-bottom: 0;
}
</style>
