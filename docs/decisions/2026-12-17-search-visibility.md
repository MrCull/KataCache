# 17 December 2026: search and AI visibility

The owner wants KataCache to come up in web search and in AI assistants' answers. The app was a single-page app: every URL returned the same 510-byte page titled "KataCache" with an empty `<div id="app">`. Google runs JavaScript and could eventually see more, but most AI crawlers (GPTBot, ClaudeBot, PerplexityBot) and link previews don't run it, so to them the site had no content at all. `/robots.txt` was a 404 and `/sitemap.xml` fell back to the app's HTML.

- **One static page per URL, written at build time** (`scripts/seo-pages.ts`, a Vite plugin). `/` and `/challenges` get the catalogue; each `/solve/<id>/<language>` gets its own title, meta description, canonical URL, Open Graph and Twitter card, JSON-LD and the problem statement. That text sits inside `#app`, and Vue replaces it when it mounts, so learners get the app as before and crawlers get the text learners read. No hidden or extra text: hints, explanations and reference solutions stay out, because the app hides them behind a click.
- **Not a full prerender of the app.** Rendering the real Vue pages at build time would need Monaco, the runner iframe and IndexedDB in a headless browser, which is slow and fragile. The static text is the same content in plain HTML.
- **Azure Static Web Apps serves `/solve/a/b/index.html` at `/solve/a/b` with a 200 and no redirect** when `trailingSlash` is unset (checked in Microsoft's configuration docs), and `scripts/serve-dist.mjs` does the same. Those pages get `Cache-Control: no-cache` like `/index.html`, because they name hashed assets that a deploy replaces.
- **Every language is its own page with its own canonical URL.** "Two sum in C#" and "two sum in JavaScript" are different searches, and the pages differ in language, title and starter code. The first alias goes in the title ("Pair sum (two sum) in C#"), because the common name is often what people search for.
- **`/` names `/challenges` as canonical**, since the router redirects there. The sitemap lists `/challenges` and every challenge page; it has no `lastmod`, because we have no accurate date and Google ignores inaccurate ones.
- **robots.txt allows everything, AI crawlers included, except `/progress` and `/diagnostics`**, which hold only the learner's own data. The runner (`run.kata-cache.com`) disallows everything: it's an iframe with nothing to read.
- **llms.txt** lists every challenge with a link and summary, generated from the catalogue. It costs nothing to keep, but no major AI search engine has said it reads it; coding agents sometimes do. Don't expect ranking from it.
- **Titles stay right on client-side navigation**: the router sets `document.title` per page, and the solve page sets the challenge's once it loads (`apps/web/src/seo.ts` holds the strings, shared with the build).
- **The social card** (`apps/web/public/og.png`, 1200×630) is drawn from `scripts/og-card/card.html` with the ridge banner.

Outside the code, and only the owner can do these: verify the domain in Google Search Console and Bing Webmaster Tools (Bing's index feeds Copilot and is one of ChatGPT search's sources) and submit the sitemap there; get real links from places programmers read (the GitHub README, dev.to, Reddit, newsletters). Links and usage move rankings far more than any tag.

Unknown URLs stopped falling back to `/index.html` on 18 December 2026: see [2026-12-18-real-404s.md](2026-12-18-real-404s.md).

The catalogue moved to `/`, with `/challenges` redirecting there, on 19 December 2026: see [2026-12-19-catalogue-at-root.md](2026-12-19-catalogue-at-root.md).

The home page started saying "LeetCode-style" on 20 December 2026: see [2026-12-20-search-terms.md](2026-12-20-search-terms.md).
