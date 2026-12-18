# Timestamped key store

Write a class `TimestampedStore` that keeps the history of each key's value, so you can ask what a key held at any time.

- `new TimestampedStore()` creates an empty store.
- `set(key, value, time)` records that `key` took `value` at `time`.
- `get(key, time)` returns the value `key` held at `time`: the value from the `set` for that key with the latest time that is **at or before** `time`. If the key has no `set` at or before `time`, return the empty string `""`.

The times passed to `set` strictly increase from one call to the next, across all keys. `get` can ask about any time, earlier or later than the last `set`.

Each test creates one store and calls its methods in order. The results table shows every call with what it should return (`set` returns nothing).

- After `set("lamp", "off", 1)` and `set("lamp", "on", 5)`: `get("lamp", 4)` is `"off"`, `get("lamp", 5)` is `"on"`, `get("lamp", 9)` is `"on"`, and `get("lamp", 0)` is `""`.

Keys and values contain 1 to 20 ASCII letters or digits. Keys are case-sensitive. Times are 0 to 10⁹. A test makes up to 5,000 calls. Aim for O(log n) time per `get`, where n is the number of `set` calls for that key. Scanning a key's history passes the tests, but misses the point.
