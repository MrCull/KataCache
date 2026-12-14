1. Sort the list first. That puts equal values together and lets you reason about "too small" and "too big".
2. Fix the first value of the triple. You then need two later values that add up to its negative: the pair sum problem on a sorted list.
3. Use two pointers from both ends of the rest of the list, moving the left one up if the sum is too small and the right one down if it's too big. Skip over repeated values, for the fixed value and after each match, so no triple is reported twice.
