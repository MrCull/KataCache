1. Keep a `Map` in the closure, from "the arguments of a call" to its result. What can you use as the key when there are several arguments?
2. Joining the arguments with commas makes `f('a,b')` and `f('a', 'b')` look the same, and `f(1)` and `f('1')` too. Which built-in turns an array into text without losing the difference?
3. Use `JSON.stringify(args)` as the key. Ask the map whether it **has** the key, rather than whether the value it gives back is truthy.
