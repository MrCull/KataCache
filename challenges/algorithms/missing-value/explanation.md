The numbers `0 … n` add up to `n × (n + 1) / 2`. Every one of them is in the list except the missing one, so the missing number is that total minus the sum of the list. For `n = 10,000` the total is 50,005,000, which fits easily in a 32-bit integer. That's O(n) time and O(1) space.

XOR works the same way without any risk of overflow: XOR together every index `0 … n − 1`, `n` itself and every value in the list. Each number that's present appears twice and cancels out, leaving the missing one.

Sorting and finding the first position `i` where the value isn't `i` is O(n log n), and a set of the values is O(n) time but O(n) space.

The tests catch these mistakes:

- Assuming the list is sorted and looking for the first position whose value doesn't match (`unsorted`).
- Forgetting that the missing number can be `n`, the top of the range (`missing-is-n`, `empty`).
- Using JavaScript's `sort()` with no comparator, which orders numbers as text, so `10` sorts before `2` (`text-sort-trap`).
