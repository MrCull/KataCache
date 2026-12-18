declare const __APP_ORIGINS__: string
declare const __RUNNER_BUILD__: string
/** The patched TeaVM loader's file name, which changes with its content (scripts/java-runtime.ts). */
declare const __JAVA_LOADER__: string

declare module '@jitl/quickjs-wasmfile-release-sync/wasm?url' {
  const url: string
  export default url
}

declare module 'sql.js/dist/sql-wasm-browser.wasm?url' {
  const url: string
  export default url
}
