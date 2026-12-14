1. Split the list in the middle. One half is in order and the other holds the drop from large to small, unless the whole list is in order.
2. Compare the middle value with the last value. If the middle is larger, the drop, and so the smallest value, is to the right of the middle.
3. Binary search with `low` and `high`. If `numbers[mid] > numbers[high]`, set `low = mid + 1`; otherwise set `high = mid`, because the middle itself might be the answer. Stop when `low == high`.
