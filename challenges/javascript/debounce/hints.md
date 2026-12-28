1. `setTimeout` runs a function later, and returns an id. What can you do with that id when another call arrives before the time is up?
2. Keep the id in a variable inside `debounce` but outside the function it returns, so every call can see the last one's timer.
3. On each call, clear the old timer (`clearTimeout`), then start a new one that calls `fn` with this call's arguments. Clearing a timer that has already run, or was never set, does nothing.
