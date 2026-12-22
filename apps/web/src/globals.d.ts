declare const __RUNNER_ORIGIN__: string
declare const __APP_BUILD__: string
declare const __APP_BUILT_AT__: string
/** GA4 measurement id, or '' when analytics are off. */
declare const __GA_ID__: string

/** The Java class library's classes and methods (scripts/java-api.ts). */
declare module 'virtual:java-api' {
  const classes: import('./editor/java/api.ts').ApiClass[]
  export default classes
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
