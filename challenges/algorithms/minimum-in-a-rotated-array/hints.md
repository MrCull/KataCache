1. Split the list in the middle. If the smallest value is after the middle, how does the middle value compare with the last one?
2. Compare the middle value with the last value. If the middle is larger, the drop, and so the smallest value, is to the right of the middle.
3. Binary search with `low` and `high`. If `numbers[mid] > numbers[high]`, set `low = mid + 1`; otherwise set `high = mid`, because the middle itself might be the answer. Stop when `low == high`.
