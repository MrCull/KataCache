# Flatten a nested array

Write `flatten(values)`. Return a new array with every value that isn't an array, in the order you'd read them from left to right, however deeply they're nested.

- An empty array adds nothing, so `flatten([[], [[]]])` is `[]`.
- Only arrays are opened up. Strings, objects and `null` are values, and go in as they are.
- Don't change `values` or any array inside it.

There are up to 10,000 values in all, nested up to 100 deep. `flat` is switched off here, because the point is to write it.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
