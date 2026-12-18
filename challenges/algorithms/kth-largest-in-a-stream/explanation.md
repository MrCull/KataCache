Keep a **min-heap** holding the `k` largest numbers seen so far. Its smallest element, at the top, is exactly the `k`th largest overall.

To add a number, push it onto the heap, and if the heap now holds more than `k` numbers, pop the smallest. Feed the constructor's `values` through the same step. `add` then returns the heap's top. Each `add` is O(log k), the constructor is O(n log k) for n initial values, and the heap uses O(k) space.

JavaScript has no built-in heap, so write a small binary heap on an array: push by sifting the new last element up, pop by moving the last element to the root and sifting it down. C# has `PriorityQueue<TElement, TPriority>`, which is a min-heap by priority.

Sorting all the numbers on every `add` also gives the right answer, in O(n log n) per call. A set drops repeated numbers (`duplicates-count`). Ignoring the initial values gives the wrong rank even on the first call (`third-largest`). In JavaScript, sorting as descending text ranks `9` above `10` (`third-largest`).
