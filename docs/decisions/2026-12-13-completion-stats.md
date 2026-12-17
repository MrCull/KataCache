# 13 December 2026: completion stats

- **A passing Submit shows a completion panel** (owner request): time, example runs, submits, language and personal best, plus **Next challenge**, which opens the next challenge in catalogue order (difficulty, then title, as the catalogue lists them) that offers the same language. After the last one it links back to the catalogue. This fills the brief's "After success" row (`03-interface.md`).
- **Time is active time**, not wall-clock time. It adds up the gaps between the learner's actions on that challenge and language (opening it, edits, runs, submits) and leaves out any gap over 5 minutes. Wall-clock time from first opening would report "3 days" for a learner who came back after a weekend; first-keystroke time would ignore reading the problem. Reading counts when the learner starts typing within 5 minutes.
- **A solve runs from the first visit, or the last Reset, to the first pass.** The pass freezes the counters, so resubmitting solved code shows the same stats and can't set a 2-second personal best. Reset starts a fresh timed solve. The fastest solve is kept on the progress record (`fastestSolveMs`).
- **Storage:** a new `activity` store keyed like drafts (schema version 2), updated in the same transaction as the attempt and progress on submit. Everything stays on the device. No speed is compared across devices or people (`07-progress.md`).

Reversed in part on 14 December 2026: there is one Run tests button and one runs count, with no separate submits ([one Run tests button](2026-12-14-one-run-button.md)).

Updated in part on 17 December 2026 by [first challenge and next steps](2026-12-17-first-challenge.md).
