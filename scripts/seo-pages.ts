/**
 * Static pages for search engines and AI crawlers (docs/decisions/2026-12-17-search-visibility.md).
 *
 * The app is a single-page app: without JavaScript every URL is an empty
 * `<div id="app">`. Google runs JavaScript, but most AI crawlers and many
 * link previews don't. So the build writes one HTML file per catalogue page and
 * per challenge language (and the About page), with its own title, description, canonical URL, social
 * card and structured data, and the page's real text (the catalogue, or the
 * problem statement) inside #app. Vue replaces that text when it mounts, so
 * learners see the app as before and crawlers see what learners see.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import MarkdownIt from 'markdown-it'
import type { Plugin } from 'vite'
import { textFor, type ChallengePack, type ContentIndex, type IndexEntry } from '../packages/content/src/format.ts'
import type { Language } from '../packages/judge/src/challenge.ts'
import { LANGUAGE_NAMES, LANGUAGE_ORDER } from '../apps/web/src/content/languages.ts'
import { siteName } from '../apps/web/src/site.ts'
import { ABOUT_DESCRIPTION, ABOUT_POINTS, ABOUT_WHY } from '../apps/web/src/about.ts'
import {
  HOME_DESCRIPTION, HOME_TITLE, PAGE_TITLES, SITE_URL, challengeDescription, challengeHeading, challengeTitle,
} from '../apps/web/src/seo.ts'

export const OG_IMAGE = { path: '/og.png', width: 1200, height: 630 }

/** Pages that hold only the learner's own data: nothing to index. */
const PRIVATE_PATHS = ['/progress', '/diagnostics']

/**
 * The app's other routes (apps/web/src/router.ts), with their route names. There
 * is no SPA fallback, so each needs a file or it's a 404; Vue fills it in.
 */
export const APP_ONLY_ROUTES: Record<string, string> = { '/progress': 'progress', '/licences': 'licences', '/diagnostics': 'diagnostics' }

const TRACK_NAMES: Record<IndexEntry['track'], string> = { algorithms: 'Coding challenges', 'query-labs': 'EF Core query labs' }

// Same settings as the app's MarkdownBlock: raw HTML off, so content can't inject markup.
const md = new MarkdownIt({ html: false, linkify: false, typographer: false })

type Page = { path: string; html: string }
type Head = { title: string; description: string; path: string; jsonLd: object[] }

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

/** JSON inside <script>: `<` escaped so no string can close the element. */
const jsonScript = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`

export const solvePath = (id: string, language: Language) => `/solve/${id}/${language}`

/** The languages a challenge offers, in the site's order (JavaScript first). */
export const languagesOf = (entry: Pick<IndexEntry, 'languages'>) => LANGUAGE_ORDER.filter((l) => entry.languages.includes(l))

function head({ title, description, path, jsonLd }: Head): string {
  const url = SITE_URL + path
  const image = SITE_URL + OG_IMAGE.path
  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${siteName}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="${OG_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${OG_IMAGE.height}" />`,
    `<meta property="og:image:alt" content="${siteName}: coding challenges in the browser" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...jsonLd.map(jsonScript),
  ].join('\n    ')
}

function fill(template: string, h: Head, body: string): string {
  if (!/<title>[^<]*<\/title>/.test(template)) throw new Error('index.html has no <title> to replace')
  if (!template.includes('<div id="app"></div>')) throw new Error('index.html has no empty <div id="app"></div>')
  return template
    .replace(/<title>[^<]*<\/title>/, head(h))
    .replace('<div id="app"></div>', `<div id="app">${body}</div>`)
}

const languageLinks = (entry: IndexEntry) =>
  languagesOf(entry).map((l) => `<a href="${solvePath(entry.id, l)}">${LANGUAGE_NAMES[l]}</a>`).join(', ')

function catalogueBody(index: ContentIndex): string {
  const sections = (Object.keys(TRACK_NAMES) as IndexEntry['track'][]).map((track) => {
    const entries = index.challenges.filter((e) => e.track === track)
    if (!entries.length) return ''
    const items = entries.map((e) => {
      const first = languagesOf(e)[0]
      if (!first) return ''
      return `<li><h3><a href="${solvePath(e.id, first)}">${escapeHtml(e.title)}</a></h3>`
        + `<p>${escapeHtml(e.summary)}</p><p>${escapeHtml(e.difficulty.replace('-', ' '))} · ${languageLinks(e)}</p></li>`
    })
    return `<section><h2>${TRACK_NAMES[track]}</h2><ul>${items.join('')}</ul></section>`
  })
  return `<main id="main"><h1>${escapeHtml(HOME_TITLE.replace(`${siteName}: `, ''))}</h1>`
    + `<p>${escapeHtml(HOME_DESCRIPTION)}</p>${sections.join('')}</main>`
}

function catalogueJsonLd(index: ContentIndex): object[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteName,
      url: `${SITE_URL}/`,
      description: HOME_DESCRIPTION,
      inLanguage: 'en',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Coding challenges',
      itemListElement: index.challenges.flatMap((e, i) => {
        const first = languagesOf(e)[0]
        return first ? [{ '@type': 'ListItem', position: i + 1, name: e.title, url: SITE_URL + solvePath(e.id, first) }] : []
      }),
    },
  ]
}

function challengePage(template: string, entry: IndexEntry, pack: ChallengePack, language: Language): Page {
  const path = solvePath(entry.id, language)
  const title = challengeTitle(entry, language)
  const description = challengeDescription(entry, language)
  const others = languagesOf(entry).filter((l) => l !== language)
  const body = `<main id="main"><nav aria-label="Breadcrumb"><a href="/challenges">Challenges</a></nav><article>`
    + md.render(textFor(pack, language).problem)
    + `<h2>Starter code</h2><pre><code>${escapeHtml(pack.starters[language] ?? '')}</code></pre>`
    + `<p>${escapeHtml(entry.difficulty.replace('-', ' '))} · ${escapeHtml(LANGUAGE_NAMES[language])}`
    + `${entry.topics.length ? ` · ${entry.topics.map((t) => escapeHtml(t.replaceAll('-', ' '))).join(', ')}` : ''}</p>`
    + (others.length ? `<p>Also in ${others.map((l) => `<a href="${solvePath(entry.id, l)}">${LANGUAGE_NAMES[l]}</a>`).join(', ')}</p>` : '')
    + '<noscript><p>Turn on JavaScript to write and run your solution on this page.</p></noscript>'
    + `</article></main>`
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: challengeHeading(entry, language),
      description,
      url: SITE_URL + path,
      learningResourceType: 'Coding exercise',
      educationalLevel: entry.difficulty,
      teaches: entry.topics,
      programmingLanguage: LANGUAGE_NAMES[language],
      isAccessibleForFree: true,
      inLanguage: 'en',
      provider: { '@type': 'Organization', name: siteName, url: `${SITE_URL}/` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Challenges', item: `${SITE_URL}/challenges` },
        { '@type': 'ListItem', position: 2, name: challengeHeading(entry, language), item: SITE_URL + path },
      ],
    },
  ]
  return { path: `${path}/index.html`, html: fill(template, { title, description, path, jsonLd }, body) }
}

/** The About page, with its text for crawlers: why the site exists is worth finding. */
function aboutPage(template: string): Page {
  const body = `<main id="main"><h1>About ${siteName}</h1>`
    + ABOUT_WHY.map((line) => `<p>${escapeHtml(line)}</p>`).join('')
    + `<ul>${ABOUT_POINTS.map((p) => `<li><h2>${escapeHtml(p.title)}</h2><p>${escapeHtml(p.text)}</p></li>`).join('')}</ul>`
    + '<p><a href="/challenges">Browse the challenges</a></p></main>'
  const jsonLd = [{
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `About ${siteName}`,
    url: `${SITE_URL}/about`,
    description: ABOUT_DESCRIPTION,
    inLanguage: 'en',
  }]
  return { path: '/about/index.html', html: fill(template, { title: PAGE_TITLES['about'] ?? siteName, description: ABOUT_DESCRIPTION, path: '/about', jsonLd }, body) }
}

/** The bare app with its title set: Vue renders the page, crawlers get nothing to index. */
function appShell(template: string, title: string | undefined, body = ''): string {
  const titled = title ? template.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`) : template
  return body ? titled.replace('<div id="app"></div>', `<div id="app">${body}</div>`) : titled
}

/**
 * Every static page: `/` and `/challenges` (the catalogue; `/` redirects there,
 * so both name it as canonical), one page per challenge and language, About, the app's
 * other routes, and `/404.html`, which the host serves with a 404 status for
 * any other URL (scripts/swa-config.ts). It is the app too, so the router shows
 * its not-found page.
 */
export function seoPages(template: string, index: ContentIndex, packs: ReadonlyMap<string, ChallengePack>): Page[] {
  const catalogue = fill(template, {
    title: HOME_TITLE, description: HOME_DESCRIPTION, path: '/challenges', jsonLd: catalogueJsonLd(index),
  }, catalogueBody(index))
  const pages: Page[] = [{ path: '/index.html', html: catalogue }, { path: '/challenges/index.html', html: catalogue }]
  for (const entry of index.challenges) {
    const pack = packs.get(entry.id)
    if (!pack) throw new Error(`No pack for ${entry.id}`)
    for (const language of languagesOf(entry)) pages.push(challengePage(template, entry, pack, language))
  }
  pages.push(aboutPage(template))
  for (const [path, name] of Object.entries(APP_ONLY_ROUTES)) pages.push({ path: `${path}/index.html`, html: appShell(template, PAGE_TITLES[name]) })
  pages.push({
    path: '/404.html',
    html: appShell(template, PAGE_TITLES['not-found'], '<main id="main"><h1>Page not found</h1><p><a href="/challenges">Browse challenges</a></p></main>'),
  })
  return pages
}

export function sitemap(index: ContentIndex): string {
  const urls = ['/challenges', '/about', ...index.challenges.flatMap((e) => languagesOf(e).map((l) => solvePath(e.id, l)))]
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>\n`).join('')
    + '</urlset>\n'
}

export function robots(): string {
  return ['User-agent: *', ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`), '', `Sitemap: ${SITE_URL}/sitemap.xml`, ''].join('\n')
}

/** https://llmstxt.org: a plain summary and link list for language models and coding agents. */
export function llmsTxt(index: ContentIndex): string {
  const lines = [
    `# ${siteName}`,
    '',
    `> ${HOME_DESCRIPTION}`,
    '',
    'Each challenge has a problem statement, examples, hidden test cases, hints and a worked explanation. '
      + 'Code runs in the learner\'s browser (QuickJS for JavaScript and TypeScript, .NET WebAssembly for C#), '
      + 'and progress is saved on their device. The site is free and open source (MIT).',
    '',
  ]
  for (const track of Object.keys(TRACK_NAMES) as IndexEntry['track'][]) {
    const entries = index.challenges.filter((e) => e.track === track)
    if (!entries.length) continue
    lines.push(`## ${TRACK_NAMES[track]}`, '')
    for (const e of entries) {
      const langs = languagesOf(e)
      if (!langs[0]) continue
      const alias = e.aliases.length ? ` Also known as ${e.aliases.join(', ')}.` : ''
      lines.push(`- [${e.title}](${SITE_URL}${solvePath(e.id, langs[0])}): ${e.summary}${alias} Difficulty: ${e.difficulty}. Languages: ${langs.map((l) => LANGUAGE_NAMES[l]).join(', ')}.`)
    }
    lines.push('')
  }
  lines.push('## Optional', '', `- [About](${SITE_URL}/about): why the site exists`, '- [Source code](https://github.com/MrCull/KataCache): the app, the runner and every challenge', '')
  return lines.join('\n')
}

/** Vite plugin: after the build, writes the static pages, sitemap.xml, robots.txt and llms.txt into the output. */
export function seoPagesPlugin(): Plugin {
  let outDir = ''
  return {
    name: 'seo-pages',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir)
    },
    async writeBundle() {
      const template = await readFile(join(outDir, 'index.html'), 'utf8')
      const index = JSON.parse(await readFile(join(outDir, 'content/index.json'), 'utf8')) as ContentIndex
      const packs = new Map<string, ChallengePack>()
      for (const e of index.challenges) packs.set(e.id, JSON.parse(await readFile(join(outDir, 'content', e.pack), 'utf8')) as ChallengePack)
      const files = [
        ...seoPages(template, index, packs),
        { path: '/sitemap.xml', html: sitemap(index) },
        { path: '/robots.txt', html: robots() },
        { path: '/llms.txt', html: llmsTxt(index) },
      ]
      for (const f of files) {
        const file = join(outDir, f.path)
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, f.html)
      }
    },
  }
}
