declare const __APP_ORIGINS__: string
declare const __RUNNER_BUILD__: string
/** The Pyodide release served under /pyodide/<version>/. */
declare const __PYODIDE_VERSION__: string

declare module '@jitl/quickjs-wasmfile-release-sync/wasm?url' {
  const url: string
  export default url
}

declare module 'sql.js/dist/sql-wasm-browser.wasm?url' {
  const url: string
  export default url
}
