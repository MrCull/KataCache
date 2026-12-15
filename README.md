# KataCache

Free coding practice in the browser, with C# as a first-class language alongside JavaScript and TypeScript. No account, no install, no server: code runs on your device and your progress stays there.

> **Status:** Pair sum is playable end to end in **JavaScript and TypeScript**: search, read, code with completion, run the tests, Stop, and keep your draft and best score on your device. C# comes next. See [docs/decisions/](docs/decisions/) for what's agreed and the order of work.

## How it fits together

```
app  (kata-cache.com)            runner  (run.kata-cache.com)
catalogue, editor, judge,  ──▶   compiles and runs learner code,
saved progress             ◀──   still inside the learner's browser
         hidden iframe + MessageChannel
```

Both are static sites. The runner lives on a different *origin* so the browser itself stops learner code reading the app's saved data (see [the runner's address](docs/decisions/2026-12-15-runner-subdomain-and-analytics.md)). The two sides talk over a versioned, validated protocol (`packages/contracts`).

| Path | What |
|---|---|
| `apps/web` | Vue 3 app (catalogue, workspace, progress) |
| `apps/runner` | Isolated runner page; a disposable QuickJS worker per run (Roslyn later) |
| `packages/contracts` | Wire protocol (handshake + execution) and origin rules |
| `packages/judge` | Challenge schema, value types, comparators, scoring, generated starters |
| `packages/js-exec` | Runs one case in a fresh QuickJS runtime (browser worker and Node checker) |
| `packages/content` | Challenge loader, checker CLI and content build |
| `challenges` | One folder per challenge — see [docs/authoring.md](docs/authoring.md) |
| `scripts` | Static Web Apps config generation, local SWA emulator, dev runner |
| `e2e` | Playwright tests against the production build |

## Develop

Requires Node 26 (see `.nvmrc`).

```powershell
npm ci
npm run dev          # app on http://localhost:5173, runner on http://127.0.0.1:5174
```

## Test

```powershell
npm run typecheck
npm test             # unit tests (Vitest)
npm run build
npx playwright install
npm run e2e          # serves the build with the real deployed headers; Chromium, Firefox, WebKit
```

## Deploy

CI (`.github/workflows/ci.yml`) tests every PR, then deploys the runner followed by the app to Azure Static Web Apps. Owner PRs get a preview pair; fork PRs get CI only. Configuration:

| Name | Kind | Value |
|---|---|---|
| `AZURE_SWA_TOKEN_RUNNER` | secret | Deployment token of the `katacache-runner` Static Web App |
| `AZURE_SWA_TOKEN_APP` | secret | Deployment token of the `katacache-app` Static Web App |
| `APP_ORIGINS` | variable (optional) | Origins allowed to frame the production runner. Default `https://kata-cache.com` |

## Docs

- [docs/brief/](docs/brief/README.md): the original product brief
- [docs/decisions/](docs/decisions/): what we've agreed since (wins over the brief)
- [docs/authoring.md](docs/authoring.md): adding a challenge

## Licence

[MIT](LICENSE)
