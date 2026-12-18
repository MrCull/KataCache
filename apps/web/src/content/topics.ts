import type { Language } from '@practice/judge'

/** Tags about C# itself. A SQL learner never sees them, so nothing on a SQL lab mentions EF Core. */
const CSHARP_ONLY = new Set(['ef-core', 'linq'])

/** A topic tag as shown on screen: "ef-core" is "EF Core", other hyphens become spaces. */
export function topicLabel(topic: string): string {
  if (topic === 'ef-core') return 'EF Core'
  if (topic === 'linq') return 'LINQ'
  return topic.replaceAll('-', ' ')
}

/** The tags to show a learner working in this language, in order, without the tutorial tag. */
export function shownTopics(topics: readonly string[], language: Language): string[] {
  return topics.filter((t) => t !== 'tutorial' && !(language === 'sql' && CSHARP_ONLY.has(t)))
}
