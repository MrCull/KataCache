/**
 * Node only: Lucide icons by name, read from the `lucide` package at build
 * time. Only the icons challenges use reach the browser, as data in the
 * catalogue index (see `IconNode` in format.ts).
 */
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { IconNode } from './format.ts'

const iconsDir = join(dirname(createRequire(import.meta.url).resolve('lucide/package.json')), 'dist', 'esm', 'icons')
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function iconExists(name: string): boolean {
  return NAME.test(name) && existsSync(join(iconsDir, `${name}.mjs`))
}

export async function loadIcon(name: string): Promise<IconNode> {
  if (!iconExists(name)) throw new Error(`Unknown icon "${name}"`)
  const mod = (await import(pathToFileURL(join(iconsDir, `${name}.mjs`)).href)) as { default: IconNode }
  return mod.default
}
