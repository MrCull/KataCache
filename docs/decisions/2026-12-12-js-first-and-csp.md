# 12 December 2026, afternoon

- **Claude merges its own PRs** once the work is done and CI is green.
- **JS/TS first.** JavaScript and TypeScript Pair sum ship before C#, because QuickJS comes from npm and the agent workspace can't reach .NET yet. C# plugs into the same runner protocol, judge and storage.
- **TypeScript is checked and emitted in the app**, by Monaco's TS worker (TypeScript 5.9.3, bundled with Monaco 0.58). Only plain JavaScript crosses into the runner. The content checker uses the repo's TypeScript 6.0 with the same strict options. Analysis never executes code.
- **Inline styles allowed in the app's CSP** (`style-src 'self' 'unsafe-inline'`), because Monaco creates styles at runtime. `script-src`, `img-src`, `font-src` and `connect-src` stay `'self'`, so injected CSS can't send data anywhere else. The runner's CSP is unchanged.
- **The default language is JavaScript** until C# is runnable. The brief's default of C# applies once C# works. *(C# became the default on 13 December 2026, and JavaScript again on 14 December 2026.)*
- **Phones** get Problem and Code tabs and a plain editor. JS runs as typed; TypeScript needs the desktop editor for type checks.
- **`npm audit`** reports DOMPurify via monaco-editor. Monaco vendors its own copy and never uses the affected `SAFE_FOR_TEMPLATES` mode. Re-check on each Monaco upgrade.

Partly reversed 28 December 2026: TypeScript is checked and runs on phones too ([JavaScript and TypeScript challenges](2026-12-28-javascript-challenges.md)).
