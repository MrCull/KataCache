# 14 December 2026: e2e in Chromium only, for now

While the site is being built quickly, CI runs the Playwright e2e suite in Chromium only. The owner asked for this to keep PRs fast during early development.

- **What changed.** The `e2e` job's matrix is `[chromium]`. `playwright.config.ts` keeps all three projects, so `npx playwright test --project=firefox` or `--project=webkit` still works locally.
- **Trade-off.** The browser jobs ran in parallel, so dropping two saves little wall time but removes two jobs that can fail or need a retry (WebKit retried a test on main the day this was decided), and two browser installs per PR. In exchange, bugs that only show in Firefox or Safari (phone emulation, Monaco shortcuts, the C# runtime, IndexedDB) can land unnoticed.
- **Reversal.** Firefox and WebKit come back before the project is considered finished: [issue 56](https://github.com/MrCull/KataCache/issues/56). This overrides "All three browsers still run on every PR" in `2026-12-13-faster-ci.md` until then.
