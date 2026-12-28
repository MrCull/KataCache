# Group items by key

Write `groupBy(items, keyOf)`. Call `keyOf(item)` to find each item's group, and return an object with one property per group: the key, and an array of the items that gave it.

- Items stay in their original order inside each group.
- No items gives `{}`.
- A key can be any text, including the empty string and words such as `constructor`. The one exception is `__proto__`, which is never used.
- Call `keyOf` once for each item, with the item. Don't change `items`.

`items` has up to 1,000 entries of any kind. `Object.groupBy` does this job in modern JavaScript. It's switched off here, because the point is to write it.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
