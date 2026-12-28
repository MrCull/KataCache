# Adding a challenge

Start with `npm run challenge:new` (see Commands). It creates the whole folder with typed placeholders and TODO markers, and the checker refuses any TODO until you've replaced them all.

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
    ├── wrong-*.js        plausible mistakes that the tests must catch
    └── accepted-*.js     other correct approaches that must pass
```

Starter code for every language comes from the signature in `challenge.json`, so you don't write starters yourself. Each starter returns a placeholder (`0`, `false`, `""`, `[]` or `null`) so it compiles and runs as written.

Give the challenge an icon with `"icon"` in `challenge.json`: any [Lucide](https://lucide.dev/icons) name, such as `"coins"`. The checker rejects names Lucide doesn't have. Without one, the challenge gets its main topic's icon. Its colour always comes from its first topic, set once per topic in `packages/content/src/topics.ts`, so add a new topic there.

Difficulty runs `tutorial`, `basics`, `easy`, `medium`, `hard`, `boss`, judged by the insight needed more than the code's length:

- `tutorial`: reserved for the tutorial's challenge, one per language: Add up two numbers, and List every customer for SQL (see `apps/web/src/workspace/introduction.ts`).
- `basics`: one well-known idea with nothing tricky, such as a hash set or a single pass. A function that returns a function (a closure) is `easy` at least.
- `easy`: one standard technique or structure, applied directly.
- `medium`: a technique you have to recognise, or several combined.
- `hard`: a non-obvious insight, or a design with several moving parts.
- `boss`: the hardest problems, which need the insight and careful edge cases together. Don't promote a challenge here to fill the tier.

C# references start with their own `using` lines, as a learner's code does. Nothing is imported implicitly, and the C# starter has only `using System;`.

To stop learners using a namespace (for example, "implement it without LINQ"), add `"bannedNamespaces": ["System.Linq"]` to `challenge.json`. The C# reference must not use it either. `System` can't be banned.

Content is also reviewed against [CODING_STANDARDS.md](../CODING_STANDARDS.md#challenge-content): originality, a complete contract, bounds that match the tests, and honest promises.

## Query labs (EF Core)

A query lab lives under `challenges/query-labs/<id>/`, is written in C# (and may add SQL, below), and has a `query` entry instead of a function signature:

```json
"entry": { "kind": "query", "name": "highestSpenders", "model": "shop-v1", "returns": "CustomerSpend", "startFrom": null }
```

The learner writes `public IQueryable<CustomerSpend> HighestSpenders(ShopContext db)`. `startFrom` is the `DbSet` the starter's placeholder query starts from. Name it when the brief does (`"Products"` for a page of products), so the scaffold never points at the wrong table. Use `null` when choosing the source is part of the exercise: the starter then lists the sets to choose from and throws until the learner writes the query. Models and their result types are defined, and reviewed, in `packages/judge/src/query.ts`. Each case's `args` is one dataset for the model (for `shop-v1`: `{ "customers": [{ "id", "name" }], "orders": [{ "id", "customerId", "status", "totalPence" }] }`) and `expected` is the rows in order, as objects with camelCase keys. `store-v1` adds products and order lines: `{ "customers": [{ "id", "name", "city" }], "products": [{ "id", "name", "category", "pricePence" }], "orders": [{ "id", "customerId", "status" }], "orderLines": [{ "id", "orderId", "productId", "quantity", "unitPricePence" }] }`. Datasets are checked against the model's schema (types, enum values, unique keys, foreign keys that exist), so a bad case fails `challenge:check` with its path. A case passes when EF Core's own query ran as exactly one `SELECT` and returned those rows; every case shows the learner the SQL.

### SQL on a query lab

A lab whose task is "return these rows" can also offer plain SQL: add `"sql"` to its `languages` (`["csharp", "sql"]`). Labs about EF Core behaviour itself, such as N+1, stay C# only. The SQL learner writes one SQLite `SELECT` against the same model, datasets and expected rows, so `cases.json` doesn't change.

- Tables and columns are named as EF Core creates them: tables after the `DbSet`s (`Customers`, `OrderLines`), columns after the properties (`CustomerId`, `TotalPence`), and enums as text (`'Paid'`). The schema is generated from the model in `query.ts`, so it never drifts from the C# version.
- Result columns are matched **by position**: names and aliases don't matter, but the count and order do. Integers must come back whole, so a query that needs `AVG` must round or cast.
- Exactly one statement may run, and it must be a `SELECT` (or `WITH … SELECT`). The database is read-only.
- The starter is generated: a comment naming the columns in order, then a `SELECT` of blank values from `startFrom` (or no table, with the tables listed, when `startFrom` is `null`).
- Write `reference/solution.sql`, and the SQL learner's own wording in `problem.sql.md`, `hints.sql.md` and `explanation.sql.md`. The main files describe the EF Core task; the checker refuses a lab offering both languages without all three. Say in `problem.sql.md` that the database is SQLite and read-only, and that columns are matched by position. SQL learners read the summary in `challenge.json` and the `*.sql.md` files, so keep EF Core, LINQ, `DbSet`, `IQueryable` and Skip and Take out of them; `content:build` refuses those words there.
- Put SQL mistakes in `checks/wrong-*.sql` and other correct queries in `checks/accepted-*.sql`. `npm run challenge:check` runs them on sql.js, the engine the browser uses. Good mistakes to catch: `LIKE` or `lower()` where the brief asks for an exact match (`=` on text is case-sensitive in SQLite, `LIKE` isn't), a missing tie-break, and columns in the wrong order.

A **list lab** adds `"returnsList": true` to the entry. The learner then writes `public List<CustomerOrderCount> OrdersPerCustomer(StoreContext db)` and may load data and loop in C#, but materialising the result must still run exactly one `SELECT`. Every command the method runs is counted, so a query inside a loop fails with the N+1 explanation. Use it only to teach mistakes that a method returning a query can't make, such as N+1 (see `orders-per-customer`); otherwise keep the `IQueryable` signature, which also catches filtering in memory.

Put the mistakes learners make in `checks/wrong-*.cs` and other correct queries in `checks/accepted-*.cs`, written like a learner's code. `npm run challenge:check:csharp` runs them. Vary insertion order in the datasets, and include an empty result. SQLite returns `GROUP BY` rows in key order, so a tie-break by ascending ID passes without any `ORDER BY`: when a lab breaks ties, pick an order the database won't produce by accident (by name, or by ID descending), and put a query without the tie-break in `checks/wrong-*.cs`.

## Guided paths

A guided path is a short list of challenges to solve in order, in one language, each teaching one skill. The catalogue leads with it, and Continue takes learners to the first step they haven't solved. Write one as `challenges/paths/<id>.json`:

```json
{
  "schemaVersion": 1,
  "id": "ef-core",
  "title": "EF Core queries",
  "summary": "One or two sentences on what the learner will practise and why.",
  "language": "csharp",
  "steps": [
    { "skill": "Filter and sort", "challenge": "customers-in-london" },
    { "skill": "Build a report", "challenge": "customer-spending-report" }
  ]
}
```

`skill` is a short label for what the step teaches, shown beside the challenge's title. Every step must be an existing challenge that offers the path's `language`, and appear once. A step counts as solved when the learner's best score on its current revision, in that language, is 100, so revising a step's challenge makes it unsolved again. End a path with a challenge that combines its skills, and give that one the tests that catch what the earlier steps only hint at.

## Class challenges (design exercises)

When the learner should write a class with state, such as a cache or a prefix tree, use a `class` entry instead of a function signature:

```json
"entry": {
  "kind": "class",
  "name": "LruCache",
  "constructor": [{ "name": "capacity", "type": "int32" }],
  "methods": [
    { "name": "get", "parameters": [{ "name": "key", "type": "int32" }], "returns": "int32" },
    { "name": "put", "parameters": [{ "name": "key", "type": "int32" }, { "name": "value", "type": "int32" }], "returns": "void" }
  ]
}
```

The class name is PascalCase. Method names are camelCase; C# learners write them in PascalCase (`Get`, `Put`). Parameters and results are plain value types only (no lists or trees), and a method that returns nothing has `"returns": "void"`. A class has one starter: the style toggle doesn't apply.

Each case constructs the class once, then makes its calls in order. `args` is `[constructorArgs, calls]`, each call is `["method", ...args]`, and `expected` has one result per call, `null` for a void method:

```json
{ "id": "evicts-least-recent", "group": "example", "args": [[2], [["put", 1, 10], ["put", 2, 20], ["get", 1]]], "expected": [null, null, 10] }
```

A case may make up to 20,000 calls, but keep the whole `cases.json` well under 2 MiB. Learners see each case as a table of calls, so say in `problem.md` that each test creates one object and calls its methods in order, and only call methods in states the statement allows (for example, never `pop` an empty stack unless the statement says what happens). Generate long random cases from a simple model of the class, and put the big-O you're asking for in the statement: the checker doesn't time individual calls.

## JavaScript and TypeScript challenges (tested by code)

Closures, callbacks, promises, timers and objects don't fit a plain-value signature. These challenges live under `challenges/javascript/<id>/`, offer only `javascript` and `typescript`, and use a `script` entry. `challenge:new` doesn't make them: copy the nearest one.

```json
"entry": {
  "kind": "script",
  "name": "debounce",
  "typeParameters": "<A extends unknown[]>",
  "parameters": [{ "name": "fn", "type": "(...args: A) => void" }, { "name": "ms", "type": "number" }],
  "returns": "(...args: A) => void",
  "placeholder": "() => {}"
}
```

Types are TypeScript, exactly as the starter shows them. `placeholder` is what the starter returns. For a class, give `methods` (each with `name`, `parameters`, `returns` and, unless it returns `void`, `placeholder`) instead of `parameters`. `disabled` lists built-ins the learner is asked to write, such as `["Promise.all"]`: calling one throws an error that says so.

Each case is a short test, written as a list of lines, that uses the learner's function or class and returns a value:

```json
{
  "id": "two-pauses",
  "group": "submit",
  "args": [["const log = []", "const save = debounce((n) => log.push(n), 100)", "save(1)", "save(2)", "await wait(150)", "return log"]],
  "expected": [2]
}
```

- Learners read this code, in the examples and beside each result, so write it to be read. Use plain JavaScript: it's shown as it is to TypeScript learners too.
- `await wait(ms)` moves a pretend clock on. `setTimeout`, `setInterval`, `Date` and `performance.now()` follow the same clock, so tests are instant and identical on every device. At the same moment, timers run in the order they were set. Never measure real time.
- The result must be JSON. Anything JSON would lose shows as text, such as `"‹undefined›"`, so a missing value never passes as `null`.
- Callbacks passed to built-ins (`every`, `reduce`, `flatMap`) use more of the stack than plain calls: keep nesting within 100.

**Type puzzles** (TypeScript only) use a `types` entry. The learner writes a type, and TypeScript's checker does the marking, in the app rather than the runner:

```json
"entry": { "kind": "types", "name": "MyPick", "typeParameters": "<T, K extends keyof T>", "banned": ["Pick", "Omit"] }
```

A case's argument is a type that uses the learner's, and `expected` is the type it must be exactly, or `null` when it must not compile. `{ a: 1 } & { b: 2 }` and `{ a: 1; b: 2 }` count as different, so avoid tasks where both are natural answers. Mistakes and other answers go in `checks/wrong-*.ts` and `checks/accepted-*.ts`.

## Rules the checker enforces

- `id` is kebab-case and matches the folder name. The folder sits under its `track`.
- Unknown fields are errors, so a typo can't pass silently.
- Every case argument and expected value is checked against the signature (see Value types below).
- Markdown must not contain raw HTML.
- Every reference solution must pass every case. The generated starter must compile and must *not* pass every case. Each `checks/wrong-*.js` or `checks/wrong-*.cs` must fail at least one case, and each `checks/accepted-*.js` or `checks/accepted-*.cs` (another correct approach, such as the natural recursive one) must pass every case.
- No list or tree in a case may be longer or deeper than 1,000 (the recursion budget).
- With `scaling` in challenge.json, the references and each `checks/accepted-*.js` must not get the scaling note, and there must be at least one `checks/slow-*.js` (correct but too slow) that does. See Scaling note below.
- `provenance` is `original`, or `adapted` with an `https://` source and notes. The licence must be MIT or CC-BY-4.0. Never copy text, examples or tests from interview sites.

## Engine limits to design around

- **Recursion:** the browser runner allows only about **2,000 nested calls** (QuickJS on WASM, limited by the host's stack). The checker enforces **1,000** as the maximum list length and tree depth, and a unit test pins the engine at 2,000 or more. Add the natural recursive solution as `checks/accepted-recursive.js` so it stays passing. For other structures (such as grids), keep recursion depth within 1,000 yourself, or say so in the bounds. If you deliberately exceed it, as Count islands does, the problem or hints must tell learners to use an explicit stack.
- **Time:** 5 seconds for the whole suite, measured from engine start.

## Value types

- `boolean`, `int32` and `string`, plus arrays of them (`int32[]`, `string[]`, `int32[][]`, …).
- `list<int32>`: a singly linked list. Learners get `ListNode { val, next }` objects. In `cases.json` a list is written as its values from head to tail (`[]` is empty).
- `tree<int32>`: a binary tree. Learners get `TreeNode { val, left, right }`. In `cases.json` it's written in level order with `null` for missing children and trailing nulls trimmed (`[]` is empty). The checker rejects non-canonical arrays.

Returned lists and trees are encoded the same way, and cycles or shared nodes are reported as errors.

## Commands

```powershell
npm run challenge:new -- my-id --title "My title" --signature "solve(nums: int32[], k: int32): int32" --difficulty easy
npm run challenge:check                  # everything
npm run challenge:check -- --id pair-sum # one challenge
npm run content:build                    # what the web app loads (also part of npm run build)
```

JavaScript and TypeScript references run on QuickJS, the same engine learners' code runs on in the browser. TypeScript is strictly type-checked first. C# references and C# checks run with `npm run challenge:check:csharp`, which needs the .NET SDK.

For large or structured cases, generate the JSON with the helpers in `packages/content/src/cases.ts`: `encodeTree`, `chainTree`, `fullTree`, and `seededInts` for reproducible random data. Don't hand-write a 1,000-node tree.

## Scaling note

When the statement asks for a complexity ("Aim for O(n) time"), you can opt in to the scaling note: JavaScript and TypeScript runs then tell the learner when their work grows clearly faster than the goal (see `docs/decisions/2026-12-17-scaling-note.md`). It never changes the score. Add to challenge.json:

```json
"scaling": { "goal": "n", "small": { "case": "growth-250-random", "n": 250 }, "large": { "case": "growth-2000-random", "n": 2000 } }
```

- `goal` is `log n`, `n`, `n log n` or `n^2`.
- `small` and `large` name two `submit` cases with the same kind of input, and `n` is each one's input size. `large.n` must be at least 4 times `small.n`. 8 times is better.
- Make the input adversarial, so the slow approach does all its work: Next warmer day uses temperatures that never get warmer, so scanning ahead never stops early.
- Size the large case so a slow solution makes about 2 million loop iterations (200 steps): too few and the note stays silent, too many and the slow solution may time out. Put both cases before the challenge's biggest cases, so a slow solution reaches them before the time limit.
- Add a `checks/slow-<name>.js`: a correct but too slow solution. `npm run challenge:check` shows how much its work grew, and fails if it doesn't get the note.
- The note can't see work done inside built-ins (`includes`, `slice`, spread), so don't write a slow check that hides its loop there.

## Python algorithms

Include `python` in every algorithm's languages and write `reference/solution.py`. Use the generated snake_case function or method names and type hints. Keep class names as declared. The runner provides ListNode(val, next) and TreeNode(val, left, right). Use only the bundled Python standard library. The browser suite checks every Python reference in the real worker with the shared judge. Run `npm run build` followed by `npx playwright test algorithm-runtimes.spec.ts --project=chromium`.

## Java algorithms

Include `java` in every algorithm's languages and write `reference/solution.java`: a `Solution` class with the generated camelCase method (or, for a class challenge, the class as declared), after `import java.util.*;`. The runner provides `ListNode(val, next)` and `TreeNode(val, left, right)`. Java compiles with teavm-javac, whose class library is smaller than the JDK's: there is no `getClass()`, `Throwable.getMessage()`, `Map.Entry` or `Integer::sum`, so use `keySet()` with `get`, and plain lambdas. TeaVM can't compile a method that never returns (`while (true) {}` with no return after it), so give such loops a condition or a return. The browser suite checks every Java reference in the real worker under the deployed CSP: run `npm run build` followed by `npx playwright test algorithm-runtimes.spec.ts --project=chromium`.
