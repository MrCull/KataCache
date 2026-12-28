1. Go through the array one entry at a time. There are only two kinds of entry: arrays and everything else.
2. An entry that is an array is the same problem again, only smaller. What could you call to flatten it?
3. Use `Array.isArray(entry)` to tell them apart (`typeof` says `'object'` for both arrays and `null`). Push plain values onto the result, and push everything from `flatten(entry)` for an array.
