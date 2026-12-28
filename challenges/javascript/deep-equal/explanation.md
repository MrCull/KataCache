If `a === b`, the answer is `true`. Otherwise, unless both are non-null objects, it's `false`. What's left is two arrays or two objects, or one of each, which are never equal. Compare the number of keys, then call `deepEqual` on each value. `Object.keys` works on arrays too, so one path handles both. Each value is visited once, so it takes O(n) time, and the call stack is as deep as the nesting.

Checking the number of keys matters: without it, `{ a: 1 }` equals `{ a: 1, b: 2 }`, because every key in the first is in the second. Checking that `b` has the key as its own matters too. `{ constructor: … }` shows why, since every object inherits a `constructor`.

Comparing `JSON.stringify(a)` with `JSON.stringify(b)` is tempting, and it's right until two objects list the same properties in a different order.

A general version has more to decide: `NaN`, dates, maps, sets, classes and objects that contain themselves. Libraries handle those, which is why most projects use one.
