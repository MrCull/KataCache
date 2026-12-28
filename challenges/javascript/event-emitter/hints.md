1. Each event needs its own list of handlers. Which structure looks up a list by name, and which refuses to hold the same function twice?
2. A `Map` from event name to a `Set` of handlers covers most of it: a `Set` ignores repeats and keeps the order things were added.
3. In `emit`, copy the handlers into an array first (`[...handlers]`) and loop over the copy. Then it doesn't matter what a handler adds or removes.
