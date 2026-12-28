Create one promise, listen to every entry at the same time, and count down. Each result goes into `results[i]`, and when none are left, resolve with the array. Pass `reject` as each entry's failure handler: a promise settles only once, so the first rejection wins and later calls do nothing.

`Promise.resolve(entry)` returns a promise as it is and wraps anything else, so plain values need no special case. The empty array does: nothing will ever count down, so resolve at once.

The mistakes the tests catch:

- **Pushing results as they arrive** puts them in finishing order.
- **Awaiting in a loop** gives the right results, and takes no longer when all goes well. But if the first promise is slow and the second fails quickly, the failure isn't noticed until the first is done.
- **Checking `results.length`** to see whether all have arrived goes wrong, because setting `results[4]` makes the length 5 straight away.
- **Forgetting the empty array** leaves a promise that never settles.
