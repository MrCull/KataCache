Map each key to a list of `(time, value)` entries. `set` appends to the key's list, and because times only increase, every list stays sorted by time without any extra work. Appending takes O(1) amortised time, including occasional list resizes.

`get(key, time)` binary-searches the key's list for the first entry whose time is greater than `time` (an *upper bound*). The entry just before it is the latest one at or before `time`; if the first entry is already too late, the key held nothing yet and the answer is `""`. A missing key also gives `""`. Each `get` is O(log n) for a key with n entries, and the store uses O(total sets) space.

Watch the boundaries: a `set` at exactly the requested time counts, so search for "greater than", not "greater than or equal". Scanning a key's list from the end also gives the right answers, but in O(n) time per call.
