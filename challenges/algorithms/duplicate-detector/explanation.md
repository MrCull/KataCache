Walk the list once, keeping a set of values already seen. For each value, check the set first: if the value is present, a repeat exists, so return `true` straight away. Otherwise add it and carry on. Reaching the end means every value was new, so return `false`. That's O(n) average time and O(n) extra space.

Sorting is the alternative: after sorting, equal values sit side by side, so one pass comparing neighbours finds a repeat. That's O(n log n) time and little extra space, but it reorders the input.

Comparing every pair also works, but it's O(n²) and slows down sharply on long lists.

Watch out for checks that test whether a stored *index* is truthy. The first position is index 0, which is falsy, so a repeat of the very first value goes unnoticed.
