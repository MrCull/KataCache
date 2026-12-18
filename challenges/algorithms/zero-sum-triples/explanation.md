Sort the values. Then, for each position `i`, look for two later values that add up to `−numbers[i]`. Because the rest of the list is sorted, two pointers find them in one pass: start `low` just after `i` and `high` at the end. If the three values add up to less than `0`, move `low` up; if more, move `high` down; if exactly `0`, record the triple and move both.

To report each triple once, skip a fixed value that equals the previous fixed value, and after recording a match, move `low` past every copy of its value. Sorting first also means every triple comes out with its values in non-decreasing order, and the triples come out in the required order.

Sorting is O(n log n), and the two-pointer pass for each fixed value is O(n), so the total time is O(n²). The scan uses O(1) space besides the triples. The sort may need extra memory, and converting a list of triples to an array in C# or Java also copies one reference per triple. You can also stop early once the fixed value is above `0`.

A set of values seen so far can replace the two pointers, but then removing duplicate triples needs a set of the triples found.

The tests catch these mistakes:

- Not skipping repeated values, which reports the same triple more than once (`repeats-everywhere`, `many-zeros`).
- Skipping every copy of a value before using it, which loses triples like `[-1,-1,2]` that use one value twice (`value-used-twice`).
- Letting `low` start at `i` instead of `i + 1`, which uses one position twice: in `[-1,2]`, `-1 + -1 + 2` is not a triple (`one-position-twice`).
