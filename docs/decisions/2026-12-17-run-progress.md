# 17 December 2026: run progress that looks nearly done

The owner watched a C# run on the solve page: the bar swept back and forth and the label counted "1s, 2s, 3s" until the results appeared at once. It read as the start of a long wait, and a learner might leave. The owner asked for it to look like good progress, nearly done. This amends the "UI shows elapsed seconds" and "Only completed cases count towards determinate test progress" parts of `2026-12-16-practice-workspace.md`.

- **One bar for the whole run, from Run to results.** It starts at 30%, then eases towards 99%: about 50% after one second, 74% after three and 94% after eight (`runProgress` in `apps/web/src/workspace/runProgress.ts`). A warm compile ends in the steep part of the curve; a first run that loads .NET spends its extra seconds creeping through the 90s, never sitting still.
- **It never claims to be done.** The bar stops short of 100% until the results replace it, and it never moves backwards. Once tests start running it jumps to at least 90%, and each completed case moves it towards 99%.
- **A percentage replaces the seconds counter,** in the results and beside Run tests. Elapsed seconds still decide when to offer "You can stop this run". The trade-off: the percentage is an estimate from time, not a measurement, because the runner can't report how far a .NET download or a compile has got.
