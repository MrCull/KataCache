Combine every value with exclusive or (XOR), starting from `0`. XOR is commutative and associative, so the order doesn't matter. A value XORed with itself gives `0`, and `0` XORed with a value gives that value, so every pair cancels out and only the unpaired value is left. That's O(n) time and O(1) extra space, and it works for negative numbers too, because XOR works on all 32 bits.

A set also works: add a value the first time you see it and remove it the second time. The one value left in the set is the answer. That's O(n) time but O(n) space.

Sorting and comparing neighbours in pairs works in O(n log n), but only if you check every pair. The tests catch these mistakes:

- Comparing only with the next value, without sorting, misses copies that are far apart.
- Assuming the unpaired value is the last one, after stepping through sorted pairs, fails when it sorts first or in the middle.
- Starting the XOR from the first value and then XORing every value counts the first value twice.
