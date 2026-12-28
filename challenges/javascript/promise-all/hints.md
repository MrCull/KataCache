1. Return `new Promise((resolve, reject) => …)`. When exactly should it call `resolve`, and how will you know that moment has come?
2. Listen to every promise at once rather than awaiting them one after another. Count how many are still to come, and resolve when the count reaches zero.
3. Put each result at its own index (`results[i] = value`) instead of pushing, so the order of finishing doesn't matter. Wrap each entry in `Promise.resolve(entry)` so plain values work too, and handle the empty array, which has nothing to count down.
