/**
 * The one place the product name lives. Routes, storage keys and package
 * names are deliberately brand-neutral so a rename never loses saved work.
 */
export const siteConfig = {
  displayName: 'KataCache',
  repoUrl: 'https://github.com/MrCull/KataCache',
  runnerOrigin: __RUNNER_ORIGIN__,
  build: __APP_BUILD__,
  builtAt: __APP_BUILT_AT__,
} as const
