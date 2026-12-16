# 16 December 2026: reset all progress

Asked for by the owner: a way for a learner to wipe their progress and look like a brand new user, for example to start again or to hand the device to someone else.

- **Where:** a small "Start over" card on the Progress page, under Backup & restore, with a "Reset all progress…" button. It sits after the backup card on purpose, so the export button is the thing a learner passes on the way.
- **What it deletes:** every store this device holds for the site (drafts, attempts, progress, activity, pass days and settings, so the last opened challenge, preferred language and layout too) in one IndexedDB transaction, so a failure deletes nothing. It also forgets the theme choice in `localStorage`, so the site starts in light again.
- **Then it reloads the site at `/`.** Several parts of the app keep state in memory (the Continue link, the streak, the catalogue link, the warm C# worker); a full reload is the only simple way to be sure none of it survives.
- **Confirmation:** one browser `confirm()`, which says it can't be undone and suggests exporting first. No typed confirmation: it is the learner's own data on their own device, and they can export first.
- **Not reset:** the browser's persistent-storage grant and Google Analytics' own cookies, which are not the learner's progress. A `progress_reset` analytics event is sent, alongside `progress_export` and `progress_import`.
