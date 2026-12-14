# LRU cache

Write a class `LruCache` that stores up to `capacity` key–value pairs and, when it's full, makes room by evicting the **least recently used** key.

- `new LruCache(capacity)` creates an empty cache.
- `get(key)` returns the value stored for `key`, or `-1` if the cache doesn't hold it.
- `put(key, value)` stores `value` for `key`, replacing any value it already had. If that adds a key to a cache that already holds `capacity` keys, first remove the key that was used least recently.

A key is **used** whenever `get` finds it or `put` stores it. A `get` that finds nothing uses nothing.

Each test creates one cache and calls its methods in order. The results table shows every call with what it should return (`put` returns nothing).

- With capacity 2: `put(7, 70)`, `put(3, 30)`, `get(7)` returns `70`. Then `put(9, 90)` evicts key 3, because key 7 was used more recently, so `get(3)` returns `-1`.
- Calling `put` on a key the cache holds updates its value and counts as a use, without evicting anything.

`capacity` is 1 to 1,000. Keys are 0 to 10,000 and values 0 to 10⁹. A test makes up to 5,000 calls. Aim for O(1) time per call. The tests can't tell, so a slower solution passes, but it misses the point of the exercise.
