Keep one timer id in the closure. Each call clears the old timer and starts a new one. While calls keep coming, every timer is cleared before it fires. When they stop, the last one survives, and it holds the arguments of the latest call.

`clearTimeout` ignores ids that are finished or `undefined`, so no special case is needed for the first call.

The mistakes the tests catch:

- **Not clearing the old timer** only delays every call. They all still run.
- **Running at once and then ignoring calls for a while** is throttling, which is a different tool (see Throttle).
- **Declaring the timer id inside the returned function** gives each call its own variable, so there's never an old timer to clear.
- **Declaring it outside `debounce`** makes every debounced function share one, so they cancel each other.

In a browser you may also want `this` passed on, or a way to cancel. Both are small additions to the same idea.
