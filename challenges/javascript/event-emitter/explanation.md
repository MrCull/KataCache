Keep a `Map` from each event's name to a `Set` of handlers. The `Set` gives you three of the rules for nothing: repeats are ignored, order is kept, and deleting something that isn't there is harmless. `on` and `off` take O(1) time, and `emit` takes O(h) for h handlers.

The trap is changing the list while going through it. If handlers sit in an array and one removes itself during `emit`, everything after it moves down a place and the next handler is skipped. If they sit in a `Set` and one adds another, the loop reaches the new one too. Copying first (`[...handlers]`) settles both: `emit` calls whoever was there at the start.

Storing events on a plain object `{}` breaks for a name like `constructor`, which every object already has.

Node's `EventEmitter` and the browser's `addEventListener` follow the same pattern. They differ in the details, such as whether a repeat is ignored, so it pays to check.
