# Feedback, scoring and local data

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

**Run examples** executes visible examples or custom inputs without affecting score. **Submit all** grades the full deterministic suite, including cases initially collapsed from the learner. Local assets are inspectable. Reveal failures for learning. A custom input can show actual output alone, or expected output if a verified reference is available.

Show passed/total, first failing test, inputs, expected, actual, structural diff and relevant error line. For example, a single 5 with target 10 returning [0,0] should prompt “You used position 0 twice. Can you check previously seen values before recording this one?” Use authored hints keyed to a failure where available, then progressive hints, a worked solution and complexity explanation. Track hints separately without penalising exploration.

- Score = floor(100 × passed / required). Count unrun required cases as failed on execution timeout. All mandatory constraints must pass to award 100. Where a constraint is graded, include it as a named required check in the denominator. Compile failures score 0. Stops and infrastructure faults never change scores.
- Retain latest and best per challenge, language and revision. Keep the first correct solution and latest 20 submissions, plus explicitly pinned attempts. A later failure cannot erase a pass. Solving in a second language counts once overall and once in each language view.
- Example: 8 of 10 gives 80. A later 10 of 10 gives 100 and marks solved. A subsequent 6 of 10 gives latest 60 and best 100. Exclude compilation and downloads from execution timing. No cross-device speed rankings.
- IndexedDB stores drafts, attempts, progress, bookmarks, notes, review dates, settings and schema version. Autosave after 400 ms idle and on language/navigation change. Show pending/saved/error. Detect competing tab revisions and preserve both drafts on conflict.
- Provide versioned JSON export/import, size and schema checks, conflict preview, merge without executing source, transactional migrations and confirmed local reset. Preserve pinned solutions under retention limits. Explain that clearing site data or changing origin/device can lose progress. Offer an export before large migrations and domain changes.
- A service worker caches the shell, index and selected packs. Let users explicitly download language support, including the runner origin's own cache, with size, readiness, removal and retry controls. Verify offline readiness by starting each selected runtime. Test cross-origin storage partitioning and blocked storage. If persistence fails show a clear session-only warning and offer export.

## Local data contract

| Store | Key | Important fields |
|---|---|---|
| drafts | [challengeId, revision, language] | source, contentHash, baseVersion, editedUtc, tabId |
| attempts | attemptId UUID | challengeId, revision, language, source snapshot, pack hash, outcome, score, per-case summary, submittedUtc, pinned |
| progress | [challengeId, revision, language] | best, latest, firstPassId, bestAttemptId, submittedCount |
| personal | challengeId | bookmark, notes, nextReviewUtc, interval |
| settings | key | schemaVersion, theme, split sizes, preferred language |
| installations | pack ID and version | expected hash, byte count, last successful boot, state |

Commit attempt and progress changes together. Protect first pass, best solution and pinned attempts from retention pruning. If a tab has a stale baseVersion, save a conflict copy and ask the learner which version to keep. Use BroadcastChannel for notifications and IndexedDB transactions for correctness.

Export a plain UTF-8 JSON envelope with format, schemaVersion, createdUtc, appBuild and records. Exclude compiled binaries, caches and derived progress. Recompute scores from retained summaries on import, preserving explicit historical counts separately. Reject unknown future versions before writing. Treat files as untrusted input. Validate structure, lengths and duplicate IDs, preview totals, stage changes and retain a pre-import backup. Never merge by local timestamp alone. Identical UUIDs with different source hashes require a conflict copy.

Offline installation states are absent, fetching, verified, ready, stale or failed. The runner validates its own cache from inside the embedded origin. Persist ready only after the selected runtime completes a trivial smoke test. Recheck when opening the workspace. If a browser blocks the runner cache, continue online with an accurate warning. A successful main service worker install alone does not prove offline execution.
