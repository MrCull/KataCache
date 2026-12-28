This is recursion in its most natural form: a nested array is made of values and smaller nested arrays. Push each plain value, and for an array, flatten it and push what comes back.

Passing one result array down to a helper avoids copying values once per level. It takes O(n) time for n entries, and the call stack is as deep as the nesting. The version that builds a new array at each level is fine at these sizes, but copies a deeply nested value once for every level above it.

You can also avoid recursion with a stack: take the last entry off, and if it's an array put its contents back on. Values come out in reverse, so reverse the result at the end.

The tests catch opening only one level, testing `typeof value === 'object'` (which breaks on `null` and objects), and spreading strings into letters. Turning the array into text and splitting on commas looks clever, but it turns numbers into strings.
