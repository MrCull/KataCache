# 12 December 2026, evening: agent environment

- **Guardrails:** ESLint (flat config with typescript-eslint and the Vue rules) runs in CI and in a pre-commit hook (husky + lint-staged, then typecheck). Unit tests fail on `console.error`/`warn`. Every e2e test fails on page console errors or CSP violations unless it opts out. e2e refuses to run against a stale build.
- **The deploy gate** is a job that decides up front whether to deploy, so a skipped deploy shows as skipped. Deploys now also build the challenge content. They didn't before, so the first real deploy would have shipped an empty catalogue.
- **The brief** is archived in `docs/brief/` so it versions with the code.
