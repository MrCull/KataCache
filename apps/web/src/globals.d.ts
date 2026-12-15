declare const __RUNNER_ORIGIN__: string
declare const __APP_BUILD__: string
declare const __APP_BUILT_AT__: string
/** GA4 measurement id, or '' when analytics are off. */
declare const __GA_ID__: string

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
