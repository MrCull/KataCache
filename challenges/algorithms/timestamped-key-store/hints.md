1. Keep each key's history separately. Because `set` times only ever increase, what order is a key's history already in when you append to it?
2. Each key's list of (time, value) is sorted by time. `get` needs the last entry with a time at or before the one asked for. Which search finds that in O(log n)?
3. Binary search for the first entry whose time is greater than `time`. The entry just before it is the answer, and if there's none before it, return `""`.
