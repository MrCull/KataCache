# 16 December 2026: results beside the code

A design review of the live site at 1363×936 found that on short katas (Biggest value) a tall editor pushed the run summary to the bottom of the window and every failure below the fold. The verdict of a run should never need a scroll. This changes the solve page's layout only; the look stays.

- **The verdict sits beside Run tests,** as a small chip: "✗ 1/10 passed · Starter not scored", "✓ 10/10 passed · Score 100", "✗ 2 errors", "Running… 3/10", "Stopped". Clicking it scrolls to Results. The full summary stays at the top of Results, and the first failure still opens by itself.
- **Wide screens (over 900px): Results share the code column's height with the editor.** The column fills the window below the header and doesn't scroll with the page; Results scroll on their own. A divider between them can be dragged or moved with the arrow keys (5% a step, the editor keeps 15–85%). The split starts at 60% editor and is kept in settings (`editorSplit`).
- **Reset, the function style toggle and Add using moved under the editor,** beside the save status. They change the code; Run, Stop and the verdict now fit on one row above it, where the eye starts.
- **Phones keep the page flow:** editor, then Results. The verdict rides in the fixed bottom bar above Run tests, with "Change your code to run again", so it stays in reach while the keyboard is open. There's no divider on narrow screens.

Trade-off: on wide screens the code column no longer grows with long results, so a long failure scrolls inside Results rather than the page. That keeps the editor and Run in place, which matters more.

Amended on 16 December 2026: the split starts at 50/50 (`2026-12-16-feedback-pass.md`).
