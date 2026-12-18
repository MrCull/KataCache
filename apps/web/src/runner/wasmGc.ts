/** The smallest module with a WebAssembly GC type (an empty struct). Browsers without GC refuse it. */
const GC_MODULE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 3, 1, 0x5f, 0])

/** Java runs on WebAssembly GC (Chrome and Edge 119, Firefox 120, Safari 18.2 and later). */
export function supportsWasmGc(): boolean {
  try {
    return WebAssembly.validate(GC_MODULE)
  } catch {
    return false
  }
}

export const UPGRADE_FOR_JAVA = 'Java needs a newer browser than this one. It’s time to upgrade: the latest Chrome, Edge, Firefox or Safari runs it.'
