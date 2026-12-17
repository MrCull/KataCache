import { siteName } from './site.ts'

export const siteConfig = {
  displayName: siteName,
  repoUrl: 'https://github.com/MrCull/KataCache',
  runnerOrigin: __RUNNER_ORIGIN__,
  build: __APP_BUILD__,
  builtAt: __APP_BUILT_AT__,
} as const
