import { createApp } from 'vue'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import App from './App.vue'
import { router } from './router.ts'
import { initTheme } from './theme.ts'
import { initAnalytics, trackPageViews } from './analytics.ts'
import { PAGE_TITLES } from './seo.ts'
import './styles.css'

initTheme()
initAnalytics()
trackPageViews(router)
// Keep the tab title right on client-side navigation. The solve page sets its own once the challenge loads.
router.afterEach((to) => {
  const title = PAGE_TITLES[String(to.name)]
  if (title) document.title = title
})
// Mount once the first route (and its lazy view) has resolved, so the first render
// already has the right header and page width and nothing jumps (layout shift is a
// Core Web Vitals score). A failed navigation still mounts, to show the error.
const app = createApp(App).use(router)
void router.isReady().catch(() => undefined).then(() => app.mount('#app'))
