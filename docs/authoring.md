# Adding a challenge

Every challenge is a folder under `challenges/<track>/<id>/`. Adding a folder is all it takes: the content build discovers it and it appears in the catalogue on the next release. You don't need to edit any routes, menus or registries.

```
challenges/algorithms/pair-sum/
├── challenge.json        metadata and the function signature
├── problem.md            the statement: precise contract, examples, bounds
├── hints.md              a numbered list, from gentle to explicit
├── explanation.md        the approach and its complexity
├── cases.json            ≥ 2 "example" cases + ≥ 8 "submit" cases
├── reference/
│   ├── solution.cs       one per language in challenge.json "languages"
│   ├── solution.js
│   └── solution.ts
└── checks/               optional but encouraged
    └── wrong-*.js        plausible mistakes that the tests must catch
```

Starter code for every language comes from the signature in `challenge.json`, so you don't write starters yourself.

## Rules the checker enforces

- `id` is kebab-case and matches the folder name. The folder sits under its `track`.
- Unknown fields are errors, so a typo can't pass silently.
- Supported types are `boolean`, `int32` and `string`, plus arrays of them (`int32[]`, `string[][]`, …). Every case argument and expected value is checked against the signature.
- Markdown must not contain raw HTML.
- Every reference solution must pass every case. The generated starter must *not* pass every case. Each `checks/wrong-*.js` must fail at least one case.
- `provenance` is `original`, or `adapted` with an `https://` source and notes. The licence must be MIT or CC-BY-4.0. Never copy text, examples or tests from interview sites.

## Commands

```powershell
npm run challenge:check                  # everything
npm run challenge:check -- --id pair-sum # one challenge
npm run content:build                    # what the web app loads (also part of npm run build)
```

JavaScript and TypeScript references run on QuickJS, the same engine learners' code runs on in the browser. TypeScript is strictly type-checked first. C# references are listed but not run until the .NET pipeline lands.
