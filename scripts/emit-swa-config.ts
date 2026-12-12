import type { Plugin } from 'vite'

/** Vite plugin: writes staticwebapp.config.json into the build output. */
export function emitSwaConfig(make: () => unknown): Plugin {
  return {
    name: 'emit-swa-config',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'staticwebapp.config.json',
        source: JSON.stringify(make(), null, 2) + '\n',
      })
    },
  }
}
