import { createRouter, createWebHistory } from 'vue-router'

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
    { path: '/', redirect: '/challenges' },
    { path: '/challenges', name: 'challenges', component: () => import('./views/ChallengesView.vue'), meta: { width: 'browse' } },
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
