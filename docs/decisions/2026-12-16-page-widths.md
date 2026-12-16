# 16 December 2026: each page grows as far as its content uses the room

On a 2560px monitor at 100% zoom every page sat in one 72rem (about 1150px) column, leaving more than half the screen empty. Worst was the solve page: the editor was about 700px wide beside 1,400px of nothing. Every page now has one of three widths, set by `meta.width` on its route and applied to `<main>` in `styles.css`:

- **Reading** (72rem, unchanged): Progress, Diagnostics, Not found. Prose wants a short line.
- **Browse** (100rem, about 1600px): the catalogue. From 87.5rem (1400px) each difficulty group's list rows flow into **two columns, read across**, so Tab order and screen readers match what you see. Rows keep their tags; descriptions cut off with "…" as before. The card view already fills any width.
- **Workspace** (no cap): the solve page. The problem keeps its share up to **40rem** (56rem for query labs, which need room for the schema diagram), and the editor and Results take the rest, however wide the screen.

Also decided:

- The header stays full-bleed (logo far left, tools far right) instead of following each page's width, so it doesn't jump between pages.
- Text doesn't grow on big screens. Browser zoom already does that, and auto-scaling would fight it.
- Phones and tablets don't change.
- Not yet: putting In progress and Solved side by side on Progress, and moving Results into a third column beside the editor on very wide screens.

Amended on 16 December 2026 by [Browsing and solving challenges](2026-12-16-practice-workspace.md).
