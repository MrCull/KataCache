# 17 December 2026: the scaling note

Statements give a complexity goal ("Aim for O(n) time"), but nothing checked it: an O(n²) solution passed and got no hint that it missed the point. The owner asked for efficiency feedback, with one rule: add only what is useful and reliable.

- **Step counts, not milliseconds.** QuickJS calls the runner's interrupt handler about every 10,000 loop iterations and function calls, and the runner already uses it for the time limit. Counting those calls during the learner's call gives a step count that is the same on every device and every run (checked: the same O(n²) solution gave 2,402 steps three runs out of three, and 601, 2,402 and 9,603 steps as n doubled). Milliseconds change with the device and the first run, so they aren't shown or scored.
- **The note only ever says "this grows too fast".** Work inside built-ins (`includes`, `slice`, `sort` without a comparator) and spread isn't counted, so a count can miss work but never invents it. `includes()` in a loop is O(n²) but counts as O(n). So the note never says a solution is efficient, and stays silent when unsure: it needs at least 20 steps on the large case (about 200,000 iterations) and work growth more than 2.5 times what the goal predicts.
- **Opt-in per challenge.** `scaling` in challenge.json names the goal and two cases with the same kind of input at two sizes, at least 4 times apart. Only challenges whose statement states a goal use it. The first five: Maximum subarray, Next warmer day, Longest consecutive run, Minimum rooms and Zero-sum triples. Longest distinct substring was planned, but every natural brute force there is bounded by the 95-character alphabet, so it is linear in practice and the note would never fire.
- **The check proves it works.** `challenge:check` fails if a reference or `checks/accepted-*.js` gets the note, or if a `checks/slow-*.js` (a correct but too slow solution) doesn't.
- **It never changes a verdict, the score or Progress.** The note is shown after the run and isn't saved. It appears only when both scaling cases passed.
- **JavaScript and TypeScript only.** C# has no step count, so it never gets the note. Roslyn could add one later, if the note proves useful.
- **Revisions don't change.** The new cases are smaller than each challenge's largest existing case and within its constraints, so every solution that passed before still passes.

Parked: a step count to beat, with the reference's count as a target. It would need counting work inside built-ins (wrapping them in the guest), which changes JavaScript behaviour in small ways, so the owner held off.

Trade-off: two more cases per challenge (up to 2,000 values each) make those packs bigger and runs slightly longer. A slow solution's large case takes about 2 million loop iterations (200 steps), well under a second on a laptop.
