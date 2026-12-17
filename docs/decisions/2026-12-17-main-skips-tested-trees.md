# 17 December 2026: main skips tests its PR already passed

A merge to main took about 8 minutes before production was live and smoke-tested: e2e (about 4 minutes), then the deploy (2 to 4 minutes), then smoke (about 1 minute). The e2e run repeated work: with squash auto-merge, main's new commit usually has exactly the tree the PR's last green run tested.

- **What CI does.** When a PR from this repo passes every check, its `test` job uploads an empty artifact named `tested-tree-<tree sha>`, where the tree is the PR merged into main as main stood then. On a push to main, the `already-tested` job looks for that artifact. If it finds one, `checks`, `e2e` and `csharp` are skipped and `test` passes straight away, so production deploys about 4 minutes sooner.
- **Why it's safe.** The same tree means the same files, so the same tests would give the same result. If main moved after the PR's run, the trees differ and everything runs as before. The same happens when the record has expired (7 days) or an API call fails. Only artifacts from runs on this repo's own branches count, because a fork PR can change the workflow and upload any name it likes.
- **The record is written in `test`, not a later job.** Auto-merge fires once `test` and `csharp` pass, so a later job could still be uploading when main's run looks. `test` now also waits for `csharp`, which is always done long before e2e.
- **Not done:** requiring branches to be up to date before merging. That would make every match exact, but each merge would then wait for another full PR run.
