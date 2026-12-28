1. Each function you return needs to know which arguments have been collected so far. Where can it keep them?
2. Write an inner function that takes the arguments collected so far. If there are enough, call `fn`. If not, return a function that takes more and calls the inner one again.
3. Make a new array each time (`[...collected, ...more]`) rather than pushing to a shared one. Otherwise two uses of `add(1)` see each other's arguments.
