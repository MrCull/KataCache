# 18 December 2026: Warm-up becomes Tutorial, and the catalogue opens it as the tutorial

The owner asked for the Warm-up level to be called Tutorial in every language, and for the tutorial's question and guided run to happen whenever someone opens that challenge from the Challenges page, not only on a first visit.

- **The difficulty is `tutorial`, not `warm-up`,** in `challenge.json`, the catalogue's level heading and filter, the workspace's level chip and the page description. It's still one challenge per language: Add up two numbers, and List every customer for SQL. Progress is keyed by challenge id and revision, so nobody loses a solve; an old `?difficulty=warm-up` link just shows no challenges until the filter is changed.
- **Opening the tutorial challenge from the catalogue shows the tutorial's second step** (which answer is right) for the language being practised, then the same guided run. "Write my own" opens it as before. A modified click (new tab) opens the page as a normal link.
- **It's practice only when the learner already has work on it,** so the lesson's code never replaces their draft or changes their best. A first try counts like the welcome's.

Amends [Tutorial warm-ups](2026-12-18-tutorial-warm-ups.md).
