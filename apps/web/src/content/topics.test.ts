import { describe, expect, it } from 'vitest'
import { shownTopics, topicLabel } from './topics.ts'

describe('topic tags', () => {
  it('labels EF Core and LINQ by their names, and other tags with spaces', () => {
    expect(['ef-core', 'linq', 'top-n-per-group'].map(topicLabel)).toEqual(['EF Core', 'LINQ', 'top n per group'])
  })

  it('hides the C# tags from a SQL learner, and warm-up from everyone', () => {
    const topics = ['warm-up', 'ef-core', 'linq', 'grouping']
    expect(shownTopics(topics, 'sql')).toEqual(['grouping'])
    expect(shownTopics(topics, 'csharp')).toEqual(['ef-core', 'linq', 'grouping'])
  })
})
