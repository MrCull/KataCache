import { describe, expect, it } from 'vitest'
import { iconExists, loadIcon } from './icons.ts'
import { DEFAULT_TOPIC_STYLE, TOPIC_STYLES, topicStyle } from './topics.ts'

describe('challenge icons', () => {
  it('knows Lucide names and rejects anything else', () => {
    expect(iconExists('coins')).toBe(true)
    expect(iconExists('not-an-icon')).toBe(false)
    expect(iconExists('../package')).toBe(false)
  })

  it('loads an icon as SVG elements', async () => {
    const node = await loadIcon('coins')
    expect(node.length).toBeGreaterThan(0)
    expect(node.every(([tag, attrs]) => typeof tag === 'string' && typeof attrs === 'object')).toBe(true)
  })

  it('has a real fallback icon for every topic', () => {
    for (const style of [...Object.values(TOPIC_STYLES), DEFAULT_TOPIC_STYLE]) expect(iconExists(style.icon), style.icon).toBe(true)
  })

  it('falls back to a default style for a topic without one', () => {
    expect(topicStyle('arrays').hue).toBe(TOPIC_STYLES.arrays!.hue)
    expect(topicStyle('quantum-annealing')).toEqual(DEFAULT_TOPIC_STYLE)
  })
})
