# 17 December 2026: no layout shift on load

A Lighthouse audit of the live site after the search-visibility work found a cumulative layout shift of 0.93 on every challenge page (Google counts above 0.1 as poor, and it's part of the Core Web Vitals ranking signal). It wasn't the static crawler text: hiding that changed nothing. Two things moved:

- **The app mounted before the first route resolved**, so the header and `main` rendered with the default page width, then jumped to the workspace layout. The app now mounts after `router.isReady()`.
- **The footer sat just under "Loading challenge…"**, then dropped as the workspace filled the screen. `main` now has a minimum height of the viewport less the header, so the footer starts below the fold on every page.

Measured on a local build: challenge page 0.93 → 0.01, catalogue 0.13 → 0.01, Lighthouse performance on a challenge page 0.55 → 0.8. An e2e test keeps both pages under 0.1. Layout shift is a Chromium-only API, so the test is meaningful in the Chromium job.

The same audit added the starter code to each language's static page, so the JavaScript, TypeScript and C# pages for a challenge differ in more than their title.
