import { createApp } from 'vue'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import App from './App.vue'
import { router } from './router.ts'
import { initTheme } from './theme.ts'
import { initAnalytics, trackPageViews } from './analytics.ts'
import './styles.css'

initTheme()
initAnalytics()
trackPageViews(router)
createApp(App).use(router).mount('#app')
