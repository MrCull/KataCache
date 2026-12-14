/** Shortcut labels that match the learner's keyboard: ⌘ on Apple devices, Ctrl elsewhere. */
export function isApple(platform = navigator.platform, agent = navigator.userAgent): boolean {
  return /Mac|iPhone|iPad|iPod/.test(platform) || /Mac OS X|iPhone|iPad/.test(agent)
}

/** "⌘K" or "Ctrl+K". */
export function shortcut(key: string, apple = isApple()): string {
  return apple ? `⌘${key}` : `Ctrl+${key}`
}
