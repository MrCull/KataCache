import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/challenges' },
    { path: '/challenges', name: 'challenges', component: () => import('./views/ChallengesView.vue') },
    {
      path: '/solve/:id/:language',
      name: 'solve',
      component: () => import('./views/SolveView.vue'),
      props: true,
    },
    { path: '/progress', name: 'progress', component: () => import('./views/ProgressView.vue') },
    { path: '/diagnostics', name: 'diagnostics', component: () => import('./views/DiagnosticsView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue') },
  ],
  scrollBehavior(_to, _from, saved) {
    return saved ?? { top: 0 }
  },
})
