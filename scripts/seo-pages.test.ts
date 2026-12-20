import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { ChallengePack, ContentIndex, IndexEntry } from '../packages/content/src/format.ts'
import { llmsTxt, robots, seoPages, sitemap } from './seo-pages.ts'

const TEMPLATE = '<!doctype html><html><head><title>KataCache</title><script type="module" src="/assets/main.js"></script></head><body><div id="app"></div></body></html>'

const entry = (id: string, over: Partial<IndexEntry> = {}): IndexEntry => ({
  id, revision: 1, track: 'algorithms', title: `Title ${id}`, summary: `Summary of ${id}.`, aliases: [], difficulty: 'easy',
  topics: ['arrays'], languages: ['csharp', 'javascript'], icon: { name: 'x', hue: 0, node: [] }, pack: `packs/${id}.json`, ...over,
})
const index: ContentIndex = {
  format: 1,
  challenges: [entry('pair-sum', { title: 'Pair sum', aliases: ['two sum'] }), entry('order-totals', { track: 'query-labs', languages: ['csharp'] })],
  paths: [],
}
const packs = new Map(index.challenges.map((e) => [e.id, { problem: `# ${e.title}\n\nUse <script>alert(1)</script> & co.`, starters: { csharp: 'int[] PairSum() { }', javascript: 'function pairSum() {\n}', typescript: '' } } as ChallengePack]))
const pages = seoPages(TEMPLATE, index, packs)
const page = (path: string) => pages.find((p) => p.path === path)?.html ?? ''

describe('static pages for crawlers', () => {
  it('writes the catalogue and one page per challenge language, JavaScript first', () => {
    expect(pages.map((p) => p.path)).toEqual([
      '/index.html',
      '/solve/pair-sum/javascript/index.html', '/solve/pair-sum/csharp/index.html', '/solve/order-totals/csharp/index.html',
      '/about/index.html', '/progress/index.html', '/licences/index.html', '/diagnostics/index.html', '/404.html',
    ])
  })

  it('writes a page for every route the app has, since unknown URLs are 404s', () => {
    const router = readFileSync(new URL('../apps/web/src/router.ts', import.meta.url), 'utf8')
    // A redirect needs no page: the host answers it (scripts/swa-config.ts).
    const routes = [...router.matchAll(/path: '([^']+)', (?!redirect)/g)].map((m) => m[1] ?? '').filter((r) => !r.includes(':'))
    expect(routes).toContain('/')
    for (const route of routes) expect(pages.map((p) => p.path), route).toContain(route === '/' ? '/index.html' : `${route}/index.html`)
  })

  it('gives the app-only pages their title and no canonical URL or text to index', () => {
    const html = page('/progress/index.html')
    expect(html).toContain('<title>Your progress | KataCache</title>')
    expect(html).toContain('<div id="app"></div>')
    expect(html).not.toContain('canonical')
  })

  it('gives the About page its text, canonical URL and description for crawlers', () => {
    const html = page('/about/index.html')
    expect(html).toContain('<title>About | KataCache</title>')
    expect(html).toContain('<link rel="canonical" href="https://kata-cache.com/about" />')
    expect(html).toContain('<h1>About KataCache</h1>')
    expect(html).toContain('paywall')
    expect(html).toContain('"@type":"AboutPage"')
  })

  it('writes a not-found page that the app takes over', () => {
    const html = page('/404.html')
    expect(html).toContain('<title>Page not found | KataCache</title>')
    expect(html).toContain('<h1>Page not found</h1>')
    expect(html).toContain('src="/assets/main.js"')
    expect(html).not.toContain('canonical')
  })

  it('gives each challenge page its own title, description, canonical URL and social card', () => {
    const html = page('/solve/pair-sum/csharp/index.html')
    expect(html).toContain('<title>Pair sum (two sum) in C# | KataCache</title>')
    expect(html).toContain('<link rel="canonical" href="https://kata-cache.com/solve/pair-sum/csharp" />')
    expect(html).toContain('<meta name="description" content="Summary of pair-sum. A free C# coding challenge on arrays (easy level).')
    expect(html).toContain('<meta property="og:image" content="https://kata-cache.com/og.png" />')
    expect(html).toContain('<a href="/solve/pair-sum/javascript">JavaScript</a>')
    expect(html.match(/<title>/g)).toHaveLength(1)
  })

  it('puts the problem statement in #app with raw HTML escaped', () => {
    const html = page('/solve/pair-sum/javascript/index.html')
    expect(html).toContain('<div id="app"><main id="main">')
    expect(html).toContain('<h1>Pair sum</h1>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; co.')
    expect(html).not.toContain('<script>alert')
    expect(html).toContain('<h2>Starter code</h2><pre><code>function pairSum() {\n}</code></pre>')
    expect(html).toContain('<script type="module" src="/assets/main.js"></script>')
  })

  it('writes structured data that parses and cannot close its script element', () => {
    const html = page('/solve/pair-sum/javascript/index.html')
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]!) as { '@type': string })
    expect(blocks.map((b) => b['@type'])).toEqual(['LearningResource', 'BreadcrumbList'])
    const evil = seoPages(TEMPLATE, { ...index, challenges: [entry('x', { title: '</script><b>' })] }, new Map([['x', { problem: '', starters: { csharp: '', javascript: '', typescript: '' } } as unknown as ChallengePack]]))
    expect(evil[1]!.html).not.toContain('</script><b>')
  })

  it('puts the catalogue at /, its canonical address, linking every challenge', () => {
    const html = page('/index.html')
    expect(html).toContain('<link rel="canonical" href="https://kata-cache.com/" />')
    expect(html).toContain('<a href="/solve/pair-sum/javascript">Pair sum</a>')
    expect(html).toContain('<a href="/solve/order-totals/csharp">Title order-totals</a>')
    expect(html).toContain('<h2>EF Core query labs</h2>')
  })

  it('describes the home page in the words people search with, naming every language', () => {
    const html = page('/index.html')
    expect(html).toContain('<title>KataCache: free LeetCode-style coding challenges</title>')
    expect(html).toContain('<h1>Free LeetCode-style coding challenges and interview practice</h1>')
    const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? ''
    for (const name of ['JavaScript', 'TypeScript', 'Python', 'SQL', 'C#', 'Java']) expect(description).toContain(name)
  })

  it('fails the build if index.html no longer has the markers it fills', () => {
    expect(() => seoPages('<html></html>', index, packs)).toThrow(/title/)
  })
})

describe('sitemap, robots.txt and llms.txt', () => {
  it('lists every public page in the sitemap', () => {
    const xml = sitemap(index)
    expect(xml.match(/<loc>/g)).toHaveLength(5)
    expect(xml).toContain('<loc>https://kata-cache.com/</loc>')
    expect(xml).not.toContain('/challenges')
    expect(xml).toContain('<loc>https://kata-cache.com/about</loc>')
    expect(xml).toContain('<loc>https://kata-cache.com/solve/order-totals/csharp</loc>')
  })

  it('keeps crawlers off the private pages and points them at the sitemap', () => {
    expect(robots()).toContain('Disallow: /progress\n')
    expect(robots()).toContain('Sitemap: https://kata-cache.com/sitemap.xml')
    expect(robots()).not.toMatch(/Disallow: \/\n/)
  })

  it('summarises every challenge in llms.txt', () => {
    const text = llmsTxt(index)
    expect(text.startsWith('# KataCache\n\n> ')).toBe(true)
    expect(text).toContain('- [Pair sum](https://kata-cache.com/solve/pair-sum/javascript): Summary of pair-sum. Also known as two sum. Difficulty: easy. Languages: JavaScript, C#.')
  })
})
