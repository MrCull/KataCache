1. You don't need the whole list in order, only the value at one position.
2. A min-heap that never holds more than `k` values keeps the `k` largest seen so far, and its smallest is the answer at the end. Or partition the list around a pivot, as quicksort does, and look only at the side that holds position `k`.
3. With partitioning, split the values into larger than, equal to and smaller than the pivot. If position `k` falls among the equal values, the pivot is the answer; otherwise repeat on the one side that holds it.
