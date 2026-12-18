Combine a dictionary with a doubly linked list. The dictionary maps each key to its node, so `get` finds a key in O(1). The list holds the nodes in order of use, least recent at the head and most recent at the tail.

- `get(key)`: look up the node. If it's there, unlink it and append it at the tail, then return its value. Otherwise return `-1`.
- `put(key, value)`: if the node exists, update its value and move it to the tail. Otherwise, if the cache is full, remove the head node from the list and its key from the dictionary, then append a new node at the tail.

Sentinel head and tail nodes remove the special cases for an empty list. Every operation touches a constant number of nodes, so each call is O(1) and the cache uses O(capacity) space.

In JavaScript, deleting a key from a `Map` and setting it again moves it to the end. But finding the first key with `map.keys().next()` can require scanning past deleted entries. Keeping a separate list avoids that scan.

C# provides `LinkedList` and lets you store each `LinkedListNode` in a dictionary. Java's `LinkedHashMap` can maintain access order automatically. In Python, use `OrderedDict.move_to_end` on each hit or write and `popitem(last=False)` to evict the oldest entry.

Common mistakes: forgetting that `get` counts as a use, evicting on a `put` that only updates an existing key, and evicting the most recently *inserted* key instead of the least recently *used* one.
