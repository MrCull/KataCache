/**
 * Browser-safe: each topic's colour (a hue) and fallback icon. A challenge
 * takes its colour from its first topic, so a colour always means the same
 * kind of problem. Add a topic here once and every challenge using it
 * matches. Icons are Lucide names (ISC licence).
 */
export type TopicStyle = { hue: number; icon: string }

export const TOPIC_STYLES: Record<string, TopicStyle> = {
  'warm-up': { hue: 42, icon: 'sparkles' },
  arithmetic: { hue: 42, icon: 'calculator' },
  arrays: { hue: 255, icon: 'brackets' },
  strings: { hue: 22, icon: 'type' },
  hashing: { hue: 190, icon: 'hash' },
  stacks: { hue: 335, icon: 'layers' },
  'linked-lists': { hue: 172, icon: 'link' },
  trees: { hue: 120, icon: 'git-fork' },
  'binary-search-trees': { hue: 120, icon: 'git-fork' },
  graphs: { hue: 228, icon: 'waypoints' },
  heaps: { hue: 275, icon: 'triangle' },
  intervals: { hue: 205, icon: 'calendar-range' },
  matrices: { hue: 150, icon: 'grid-3x3' },
  bits: { hue: 95, icon: 'binary' },
  greedy: { hue: 60, icon: 'zap' },
  backtracking: { hue: 300, icon: 'undo-2' },
  'dynamic-programming': { hue: 8, icon: 'table' },
  'ef-core': { hue: 262, icon: 'database' },
  design: { hue: 78, icon: 'blocks' },
}

export const DEFAULT_TOPIC_STYLE: TopicStyle = { hue: 220, icon: 'code' }

export function topicStyle(topic: string | undefined): TopicStyle {
  return (topic && TOPIC_STYLES[topic]) || DEFAULT_TOPIC_STYLE
}
