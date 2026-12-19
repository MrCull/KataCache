import { START_LOCATION, createRouter, createWebHistory } from 'vue-router'

// Keep Progress available to an open solve tab even if a deployment replaces
// the versioned JS and CSS files before the learner clicks the link.
import ProgressView from './views/ProgressView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** How wide the page may grow (docs/decisions/2026-12-16-page-widths.md). Unset means reading width. */
    width?: 'browse' | 'workspace'
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'challenges', component: () => import('./views/ChallengesView.vue'), meta: { width: 'browse' } },
    // The catalogue's old address. The host answers it with a 301 (scripts/swa-config.ts);
    // this catches a tab opened before the move, and keeps its search and filters.
    { path: '/challenges', redirect: '/' },
    {
      path: '/solve/:id/:language',
      name: 'solve',
      component: () => import('./views/SolveView.vue'),
      props: true,
      meta: { width: 'workspace' },
    },
    { path: '/progress', name: 'progress', component: ProgressView },
    { path: '/about', name: 'about', component: () => import('./views/AboutView.vue') },
    { path: '/licences', name: 'licences', component: () => import('./views/LicencesView.vue') },
    { path: '/diagnostics', name: 'diagnostics', component: () => import('./views/DiagnosticsView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue') },
  ],
  scrollBehavior(_to, _from, saved) {
    return saved ?? { top: 0 }
  },
})

/**
 * A deployment replaces the hashed JS and CSS files, so a tab opened before it
 * can't fetch a page it hasn't loaded yet, and the link does nothing. Open that
 * page afresh instead. The first navigation is a fresh load already: its error
 * shows, rather than reloading forever.
 */
export const STALE_ASSETS = /dynamically imported module|Importing a module script failed|Unable to preload CSS/

router.onError((error: unknown, to, from) => {
  if (from !== START_LOCATION && error instanceof Error && STALE_ASSETS.test(error.message)) window.location.assign(to.fullPath)
})
