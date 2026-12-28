# Compare by value

In JavaScript, `[1] === [1]` is `false`: `===` asks whether two arrays or objects are the same one, not whether they hold the same things. Write `deepEqual(a, b)`, which compares the contents.

- Strings, numbers, booleans and `null` are equal when `===` says so. Nothing is converted, so `1` and `'1'` differ.
- Arrays are equal when they have the same length and equal values in the same places.
- Objects are equal when they have the same property names with equal values. The order of the properties doesn't matter.
- An array never equals an object, even when both are empty.

`a` and `b` are the kind of value JSON can hold: strings, finite numbers, booleans, `null`, arrays and plain objects, with no `undefined` anywhere. They're nested up to 100 deep, and hold up to 200 values. Don't change them.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
