# 14 December 2026: how help tags, the streak and reference solutions are stored

These details build on the [visual design](2026-12-14-visual-design.md) decisions ([issue 52](https://github.com/MrCull/KataCache/issues/52)).

- **Help tags live on the activity record:** `hintUsed` and `solutionRevealed` on the current solve of a challenge, revision and language.
  - Help after the solve has passed changes nothing, just as the counters freeze.
  - Reset already deletes the activity, so a clean re-solve carries no tag.
  - The fields are optional, so older records and backups read as untagged and need no migration.
- **Pass days live in a new `passDays` store (schema 4):** one row per local date with at least one pass. The streak is derived from them and never stored.
  - Attempts can't serve, because only the newest 20 per challenge and language are kept.
  - Dates use the learner's local calendar, and day arithmetic runs in UTC so clock changes can't skip a day.
  - The streak still shows yesterday's count until today ends.
- **Backups:** activity may carry the two tags, and records may carry `passDays`. A backup without them, from before this change, still imports. An import adds the other device's pass days, so a streak kept on two devices counts both.
- **Packs carry each language's reference solution** for the Solutions tab. The repository is public, so this exposes nothing new. It does change every pack's hash, which is fine because packs are content-addressed.
