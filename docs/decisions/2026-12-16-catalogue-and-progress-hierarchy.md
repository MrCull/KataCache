# 16 December 2026: a quieter catalogue and a Progress page about progress

A design review of the live site said: keep the look, fix the hierarchy. The catalogue repeated the same label on every row, mixed in challenges the learner can't do in their language, and spent orange on everything; the Progress page led with the backup buttons. Layout and emphasis change here, not the visual design (`2026-12-14-visual-design.md` still holds).

**Catalogue**

- **It lists the language you practise.** The count says so ("44 of 44 challenges in JavaScript"), so it agrees with "Solved in JavaScript". A **Show all languages** checkbox (`?all=1`, kept in the URL like the other filters) brings back the rest, still marked "C# only".
- **Difficulty is said once, on the group heading,** with its bars. Rows no longer repeat it, since the list is always grouped by difficulty.
- **"Not started" is silent on screen** (screen readers still hear it), so Solved and a best score are what stand out.
- **Flatter list rows:** one hairline-divided panel with the standard radius and no shadow.
- **Orange is for the main action.** Tags, the best score and the hover glow use neutrals and the text colour; the kata icons carry the colour. Nothing hard-codes the accent any more, so changing `--accent` changes it everywhere.

**Progress**

- **In progress and Solved come first,** each challenge in the language you ran it, newest edit first, linking back to it. With nothing run yet, a line points to the catalogue.
- **Backup & restore** follows in a smaller, quieter section. Export is no longer a primary button.
- **Diagnostics moved from the main nav to the footer,** beside the build version. It's for when something breaks, not a learner's next step.
