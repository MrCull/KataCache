# Delivery plan and release checks

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

| Stage | Deliverable | Exit test |
|---|---|---|
| 0. Prove the risks | Three slices from the proof-of-concept guide | Publish evidence for each browser. Decide the EF path before bulk authoring. |
| 1. Contributor preview | Ten problems, all three required languages, editor, results, progress and CLI | An unfamiliar contributor can add a problem from the guide, and a release build picks it up. |
| 2. Public beta | 50 algorithms across all 18 topics, offline packs and first three EF labs if viable | Import/export round trip, failed download recovery, broken reference detection and isolation checks pass. |
| 3. Public v1 | Full list in the syllabus, verified solutions and explanations | CI confirms 450 algorithm variants plus 12 EF variants if enabled. No placeholders. Publish a compatibility matrix and known limitations. |

Recommended first ten in order: Duplicate detector, Pair sum, Normalised palindrome, Balanced brackets, Single-trade profit, Exact sorted lookup, Reverse a list, Tree depth, Count islands and Staircase counts.

**Performance targets to measure**, not benchmark claims. For warm desktop sessions aim at p95 below 100 ms for catalogue filtering, 300 ms for member completion and 2 seconds for small non-EF suites. Stop should return control in 500 ms. Test at least 30 warm samples per runtime. Record cold start separately on a throttled connection. No editor or compiler downloads on a first catalogue visit. Display large download sizes and runtime progress. Fail CI on unexpected new eager runtime assets.

**Release regression checklist**

- Verify search by description, aliases and mixed case. Combine JS, Hard and unsolved, navigate away and back, then clear. Check direct route refreshes on static hosting.
- Exercise dot completion and narrowing in all modes, overloads, rapid language switching, syntax errors and stale diagnostic cancellation. Verify warm and cold workers.
- Run known-good and known-bad solutions, duplicate inputs, cycles, invalid witnesses, output floods, loops and timeouts. Ensure the next run is clean. Verify no user code or test data leaves the device.
- Test 150 distinct core IDs against the approved list, per-language totals, lessons with revised grading and offline version rollback. Validate every reference against every required case. Check no answer depends on unstable input order.
- Reload offline after explicit pack install. Check progress after refresh, migration, corrupt import and quota failure. Test keyboard-only use, screen-reader announcements and small-screen fallback.
- Use static hosting with HTTPS, appropriate WASM MIME types, SPA fallback excluding missing assets, security headers and immutable hashed asset caching. Cloudflare Pages is a candidate for both origins. Static requests are free under current terms, with a 25 MiB individual file limit. Check emitted files, not compressed totals. Budget separately for a domain or oversized asset hosting.

## Release rehearsal

1. Branch from the last release. Add a fake local exercise to a test build and verify search, pack discovery and direct navigation. Remove it before publishing.
2. Run the full published-build browser suite. Shard by runtime and topic. Snapshot checksums, public paths, size budgets and reference results into an immutable release report.
3. Publish both origins in dependency order. Upload runner packs first, verify readiness, then deploy the SPA and index referencing those hashes. Refuse a mismatched protocol. Avoid caching HTML and manifest pointers indefinitely.
4. Stop a pack download halfway. The previous release must still grade locally. Retry on reconnect and switch only after the learner saves their draft.
5. Roll back the manifest and shell without downgrading the user's database destructively. Keep the previous compatible reader and offline assets for one full release window.

A challenge bug report should contain challenge ID, revision, runtime version and failing case ID. Provide a copyable report with code and personal notes excluded by default. Prioritise corrupted progress and unsafe execution over broken challenges, and broken challenges over cosmetic issues.
