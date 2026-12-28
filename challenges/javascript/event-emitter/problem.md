# Event emitter

Write a class `EventEmitter`. Code that wants to know about an event registers a function for it, called a handler. Code that makes it happen calls `emit`.

- `on(event, handler)` registers `handler` for `event`. Registering the same function again for the same event does nothing.
- `off(event, handler)` removes it. Removing one that isn't registered does nothing.
- `emit(event, ...args)` calls each of that event's handlers with `args`, in the order they were registered, and returns how many it called.

A handler may call `on` or `off` itself. That never affects an `emit` already under way: it calls exactly the handlers that were registered when it started.

Event names can be any text, including words such as `constructor`. Handlers never throw. A test registers up to 1,000 handlers.

Each test is a short piece of code that uses your class and returns a value to compare. The results show the code, what it should return and what it returned with yours.
