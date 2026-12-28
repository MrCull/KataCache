Keep a `Map` in the closure. Make a key from the arguments, return the saved result if the map has that key, and otherwise call `fn`, save the result and return it.

The key is where it goes wrong. `args[0]` ignores the other arguments. `args.join()` loses types and boundaries: `['a,b']` and `['a', 'b']` both become `a,b`. `JSON.stringify(args)` keeps the quotes and brackets, so these stay apart: `["a,b"]`, `["a","b"]`, `[1]` and `["1"]`.

It suits the simple values used here, but not everything: `JSON.stringify` turns `undefined` and `NaN` into `null`, ignores functions, and treats two different objects with the same contents as equal. A general version nests one `Map` per argument instead, which compares by identity.

Check with `has`, not by looking at the value, or a saved `undefined` or `0` is worked out again. If `fn` throws, the line that saves the result never runs, so errors aren't remembered.

Memory is the price: results are kept for as long as the function is. Real caches usually limit their size or age (see LRU cache).
