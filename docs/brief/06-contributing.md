# Challenges as repository content

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

### Repository contract

| Path | Responsibility |
|---|---|
| `apps/web/` | Catalogue, editor, progress, parent judge and offline shell |
| `apps/runner/` | Isolated frame, worker bootstraps and runtime asset manifests |
| `src/dotnet/{Analysis,Execution,QueryModels}/` | Roslyn workspace, compiler harness, EF models and fixtures |
| `packages/{contracts,judge,content-cli}/` | Versioned schemas, type adapters, comparators, scaffolding and validation |
| `challenges/<track>/<id>/` | One folder per problem, reviewed like source code |
| `catalogue/v1.json` | Frozen release coverage ledger generated from the approved launch list |
| `docs/authoring.md` and `THIRD-PARTY-NOTICES` | Worked tutorial and provenance |

Each challenge contains `challenge.json`, `problem.md`, `cases.json`, `hints.md`, `explanation.md`, `reference/solution.{cs,js,ts}` and optional `starter/` overrides. EF needs only C# plus `datasets.json`. Generate starters and typed harnesses from the signature by default. The CLI gathers folders recursively. No manual route, menu, database or central registration edits for normal additions.

### Example challenge.json

```json
{
  "schemaVersion": 1,
  "id": "pair-sum",
  "revision": 1,
  "track": "algorithms",
  "title": "Pair sum",
  "summary": "Find two different positions whose values add up to the target.",
  "aliases": ["two sum"],
  "difficulty": "easy",
  "topics": ["arrays", "hashing"],
  "languages": ["csharp", "javascript", "typescript"],
  "entry": {
    "kind": "function",
    "name": "pairSum",
    "parameters": [
      {"name": "numbers", "type": "int32[]"},
      {"name": "target", "type": "int32"}
    ],
    "returns": "int32[]"
  },
  "comparison": {"kind": "exact"},
  "provenance": {"kind": "original", "licence": "MIT"}
}
```

Define the contract precisely in problem.md. Use zero-based increasing indices, return the lexicographically first pair if several qualify and an empty array if none qualify. No index reuse. Define integer bounds to avoid overflow. Generate `int[] PairSum(int[] numbers, int target)`, `pairSum(numbers: number[], target: number): number[]` and the equivalent JS with JSDoc.

Example cases.json excerpt, deliberately shorter than the release suite.

```json
[
  {"id":"usual","group":"example","args":[[4,8,1,6],10],"expected":[0,3]},
  {"id":"duplicates","group":"submit","args":[[5,5],10],"expected":[0,1]},
  {"id":"single","group":"submit","args":[[5],10],"expected":[]},
  {"id":"tie","group":"submit","args":[[1,2,3,4],5],"expected":[0,3]}
]
```

### Type and judging rules

- Define JSON Schema and generate TypeScript and C# contracts. Reject unknown fields, invalid paths, duplicate IDs/aliases that collide with IDs, unsupported signatures, undeclared languages and missing provenance.
- Start with booleans, int32, safe integers, strings, nullable values, arrays, tuples, matrices and records. Encode larger integers as decimal strings with language-specific adapters. Specify Unicode unit, rounding, overflow, mutation and input ordering. Prefer ASCII where text semantics are incidental.
- Register codecs for binary trees (level order with nulls), linked lists (node IDs and links, including cycles), graphs (nodes and edges), random pointers and grids. Use operation traces for LRU caches, tries and other design problems. Seed randomised tasks deterministically.
- Use named, centrally tested comparators for exact values, unordered multisets retaining duplicate counts, nested unordered groups, absolute/relative tolerances, mutated arguments, exception categories and valid witnesses such as a topological ordering. Validate witness constraints independently. No arbitrary judge code in challenge JSON.
- Require at least two worked examples and eight additional tests for algorithm tasks, including boundaries, a typical wrong approach and a meaningful larger case. EF requires at least three distinct datasets. Include complexity guidance and a tested reference solution for each language. Generate deterministic extra cases in CI when useful.

### Contributor workflow

The following PowerShell commands specify the CLI to implement. A contributor should be able to add a conventional problem without editing the SPA.

```powershell
npm ci
npm run challenge:new -- --id first-duplicate --track algorithms --difficulty easy
npm run challenge:check -- --id first-duplicate
npm run dev
```

1. Scaffold an example folder with a schema reference, required files and TODOs. Explain language prerequisites. Provide an automated draft PR check for contributors without all SDKs.
2. Author the prompt, constraints, cases, hints, reference solutions and licence metadata. Preview the local route. Use a template for EF datasets. Optional new challenges may declare a subset of languages. The core 150 must support all three.
3. On PR, validate schema and Markdown, verify examples, compile and run all changed references, check starter signatures, run deliberately wrong implementations and check judge determinism. Test affected browser runtimes. Report errors with path, case and language. Shared engine changes trigger the full matrix.
4. Use disposable hosted runners, read-only permissions, no deployment secrets, no privileged checkout of untrusted PR code, pinned actions and job timeouts. Treat contributed solutions as untrusted. Require maintainer review of attribution, explanation quality, tests and duplicated content.
5. On a release from protected main, run the complete suite in the published browser build. Generate the compact search index, immutable content packs, checksums, licence notices and version manifest. New folders become discoverable on this release without a manual UI edit. No runtime GitHub dependency.
6. Upload versioned assets before switching manifests. Keep the previous working version for rollback. Update offline clients atomically after verification. Never interrupt an active solve. Show an update prompt with new and revised counts.

Use stable IDs. Increment revision for altered grading, data contracts or semantics. Preserve old attempts, mark earlier passes as “solved on vN” and offer revalidation. Cosmetic copy edits leave scores untouched. Keep aliases for renamed slugs and archive removed problems without deleting history.

## Pull request review sheet

- [ ] A unique kebab-case ID matches the folder. Existing IDs stay stable after a title change.
- [ ] The prompt defines missing results, tie handling, duplicates, bounds and input mutation. Examples can be parsed from the same fixtures displayed by the UI.
- [ ] Reference solutions pass in every declared runtime. At least one plausible wrong solution fails for the intended reason. Record the failing case ID in the PR.
- [ ] All model and comparator IDs exist. Fixtures contain finite numbers and unique case IDs. Validate the full output type before comparison.
- [ ] Attribution is complete. Do not copy an interview site's prose, assets, sample datasets or tests.
- [ ] Content-only changes cannot introduce executable build hooks, arbitrary network imports, raw HTML or custom comparator scripts.
- [ ] A maintainer previews the generated problem and verifies the difficulty, misleading hints and keyboard flow.

The [algorithm example](../../challenges/algorithms/pair-sum/problem.md) is a worked folder. C# methods are inserted into a generated Solution class with standard imports. JS and TS modules export the named function. Query challenges declare a registered model instead of parameter codecs. The [EF example](examples/highest-spending-customers/problem.md) includes an independent SQL oracle for maintainers. Keep these examples out of the release catalogue until browser validation passes.

For a change to a shared codec run every affected problem against both current and previous fixture formats. For a changed judge require a second reviewer, rerun all golden outputs, publish any scoring differences and bump affected challenge revisions. Persist a mapping from catalogue release to pack hashes for reproducible reports.
