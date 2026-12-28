# Agent notes

- **What we're building:** `docs/brief/` (the owner's spec; start at `OUTCOMES.md`). **`docs/decisions/` overrides it**: read it before changing scope, hosting, security headers or language order.
- **Finding your way around:** `docs/architecture.md` (what lives where, and one run end to end). Keep it true when you move things.
- **Work spanning several PRs:** keep `docs/handover.md` (what's done, what's next) up to date with each push, and delete it with the last PR. If it exists, read it first.
- **Adding or editing a challenge:** `docs/authoring.md`.
- **Reviewing a PR:** `CODING_STANDARDS.md` (judgement calls the checks can't make).
- **Checks:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run challenge:check`, `npm run challenge:check:csharp`, `npm run challenge:check:java-safari` (needs `jsc`: `apt-get install libjavascriptcoregtk-bin`), `npm run build:dotnet`, `npm run build`, then `npm run e2e`. CI runs the same checks in parallel jobs (`checks`, two `e2e` shards per browser, for now Chromium only, `csharp`, `java-safari`); the required `test` check passes only when all of them pass. On main they are skipped when the PR already passed them on the same tree (`docs/decisions/2026-12-17-main-skips-tested-trees.md`).
- **Switching branches:** the post-checkout hook warns when `package-lock.json` differs; run `npm ci` then, or tests fail on missing packages.
- **Merging:** the owner merges nothing by hand. When you open a PR, review its diff against `CODING_STANDARDS.md` and fix what you find, then turn on squash auto-merge, so it merges once the required checks pass. Turn auto-merge on only for PRs you opened. Right after a push GitHub may refuse it with "clean status" because the new checks haven't registered yet: retry once they show as pending.

## Gotchas

- e2e serves `dist/` with the deployed headers (`scripts/serve-dist.mjs`), on fixed ports: app `localhost:5173`, runner `127.0.0.1:5174`, stranger `localhost:5175`. It refuses a stale build, so run `npm run build` first, and stop `npm run dev` or `npm run serve` (yours included), which use the same ports. `npm run serve` serves the build on those ports for checking by hand.
- To see a UI change, `npm run shot -- <path> [--both] [--element <css>]` screenshots the build (serving it if nothing is on 5173) and prints the files. Put scratch scripts in `tmp/` (gitignored): an ES module under `/tmp` can't import `playwright`.
- In a sandbox that can't download Playwright browsers, run `PW_CHANNEL=chrome npx playwright test --project=chromium` against the installed Chrome. Firefox and WebKit then only run in CI.
- Challenges in `challenges/javascript/` are tested by code on a pretend clock, and type puzzles by Monaco's TypeScript worker (`docs/authoring.md#javascript-and-typescript-challenges-tested-by-code`).
- Every e2e test fails on a console error or CSP violation. Opt out per test with `test.use({ allowConsoleErrors: true })`, and only for tests that provoke one on purpose. Unit and component tests fail on `console.error`/`warn`.
- Component tests (Vue Test Utils) start with `// @vitest-environment happy-dom` and sit next to the component. Prefer them to new e2e tests (see `docs/decisions/2026-12-14-component-tests.md`).
- Drive Monaco in e2e by seeding a draft in IndexedDB and reloading (see `setCode` in `e2e/workspace.spec.ts`). Typing long code triggers auto-closing brackets, and synthetic paste only works in Chromium.
- `.ts` files run directly in Node (type stripping): use only erasable syntax. `erasableSyntaxOnly` enforces this.
- Cloud sessions need the Node version in `.nvmrc` (the container ships an older one), .NET 11 (with the `wasm-tools` workload, which links SQLite into the runner) and npm packages: `.claude/hooks/session-start.sh` installs all three. It runs by itself when a session starts inside the repo, and the cloud environment's setup script runs it too. If `node -v` doesn't match `.nvmrc`, run `CLAUDE_CODE_REMOTE=true bash .claude/hooks/session-start.sh` (about a minute): it links `node`, `npm`, `npx` and `dotnet` onto `PATH` for later shells. Elsewhere, `bash scripts/install-dotnet.sh` installs the SDK from `mcr.microsoft.com` when `builds.dotnet.microsoft.com` is blocked.
- After pushing, `npm run ci:report` waits for CI and prints only the failures. It also says when the PR conflicts with main, because GitHub then runs no CI and sends no event.
- The C# checks need the .NET 11 SDK. Without it, `build:dotnet` prints a notice and the runner builds without C#, so the C# e2e tests skip instead of failing.
- `npm run smoke` solves Pair sum in JavaScript and C# on kata-cache.com (or `LIVE_URL`). CI runs it after each production deploy.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `MrCull/KataCache`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` (the glossary, created lazily), with `docs/decisions/` as the decision record. See `docs/agents/domain.md`.
