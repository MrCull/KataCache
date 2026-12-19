# 19 December 2026: the catalogue lives at `/`

The owner asked for the challenges page to be `https://kata-cache.com` rather than `https://kata-cache.com/challenges`. Until now `/` redirected to `/challenges` in the router, and the static `/index.html` named `/challenges` as canonical (`2026-12-17-search-visibility.md`, `2026-12-18-real-404s.md`).

- **`/` is the catalogue's address**, replacing the brief's "Land on `/challenges`" (`docs/brief/03-interface.md`). Filters stay in the query string (`/?difficulty=easy&q=pair`). The route keeps its name, `challenges`, so code that checks `route.name` is unchanged.
- **`/` is canonical and in the sitemap; `/challenges` is not.** A bare domain is the address people type and share, and the one Google tends to show for a site's home page anyway.
- **The host answers `/challenges` (and anything under it) with a 301 to `/`** (`MOVED_ROUTES` in `scripts/swa-config.ts`, emulated in `scripts/serve-dist.mjs`). Google and Bing already have the old URL from the submitted sitemap; a permanent redirect moves its standing to `/` and drops the old one from results. No static page is written for `/challenges` any more.
- **The redirect may lose the query string.** Static Web Apps documents no way to carry it over, and Microsoft said in 2022 that it doesn't ([Q&A](https://learn.microsoft.com/en-us/answers/questions/818441/static-web-app-how-to-carry-over-query-strings-on)). So an old shared link like `/challenges?difficulty=easy` lands on the whole catalogue. Few such links exist, and the app no longer makes them. The local server drops it too, so no test depends on it.
- **The router still redirects `/challenges` to `/`**, keeping the query, for a tab opened before the move that navigates without a page load.
