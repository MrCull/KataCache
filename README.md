# KataCache

Free coding practice in the browser, with C# as a first-class language alongside JavaScript and TypeScript. No account, no install, no server: code runs on your device and your progress stays there.

> **Status:** live at [kata-cache.com](https://kata-cache.com), with algorithm challenges in JavaScript, TypeScript, Python, C# and Java, and query labs in SQL and C# (EF Core). See [docs/decisions/](docs/decisions/) for what's agreed and the order of work.

## How it fits together

```
app  (kata-cache.com)            runner  (run.kata-cache.com)
catalogue, editor, judge,  ──▶   compiles and runs learner code,
saved progress             ◀──   still inside the learner's browser
         hidden iframe + MessageChannel
```

Both are static sites. The runner lives on a different *origin* so the browser itself stops learner code reading the app's saved data (see [the runner's address](docs/decisions/2026-12-15-runner-subdomain-and-analytics.md)). The two sides talk over a versioned, validated protocol (`packages/contracts`).

[docs/architecture.md](docs/architecture.md) maps every package and folder, and follows one run from Run tests to the saved result.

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
