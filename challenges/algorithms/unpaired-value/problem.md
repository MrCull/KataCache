# Unpaired value

`numbers` holds an odd number of integers. Every value in it appears exactly twice, except one value that appears exactly once. Return that unpaired value.

- `[7,3,5,3,7]` returns `5`: `7` and `3` each appear twice.
- `[-4]` returns `-4`.

The two copies of a value can be anywhere in the list, not necessarily next to each other. The list holds 1 to 9,999 entries, and each entry is a 32-bit signed integer. You may reorder `numbers` if that helps.

Aim for linear time and constant extra space. A set or a count per value passes the tests too, so the constant-space part is up to you.
