# 18 December 2026: an unfinished best reads as tests still failing

On a phone, "20% passed" on a challenge card read like a pass rate across everyone, not the learner's own run, and its tooltip can't show without hover. The owner chose counts, framed as what's left to do.

- **The label is "4 of 5 tests failing"**, everywhere the best shows: the catalogue, Progress, the Solve header and the last-run summary. Counts need no arithmetic and name what failed; percentages are odd on small suites (1 of 3 is 33%).
- **Tests a run never reached count as failing.** The results panel still lists failed and unrun separately.
- **The counts come from the best run's attempt** (`bestAttemptId`, which pruning keeps). If it's missing, the label falls back to "40% of tests passed". The stored score is unchanged.
- **The last-run summary adds the best only when it beats the last run**: "Last run 0/2 passed · best run 1 of 2 tests failing". When they match, that's the same numbers twice.
- **It stays amber, not red.** Red on a list reads as an error, not as nearly there.

Amends [Catalogue and Progress hierarchy](2026-12-16-catalogue-and-progress-hierarchy.md).
