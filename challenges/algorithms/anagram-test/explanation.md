If the lengths differ, return `false`. Otherwise count letters: add one for each letter of `first` and take one away for each letter of `second`, using an array of 26 counts or a map. Subtracting the code of `a` from a letter’s code gives an array index from 0 to 25. The strings are anagrams exactly when every count ends at zero. That's O(n) time and O(1) extra space, because there are only 26 letters.

Sorting both strings and comparing them also works, in O(n log n) time.

The tests catch these mistakes:

- Checking only that every letter of one string appears in the other ignores how many times it appears (`same-letters-different-counts`).
- Checking only one direction, without comparing lengths, accepts a shorter string whose letters all appear in the longer one (`one-is-prefix`).
- Comparing the sums of character codes accepts different letters that add up to the same total (`same-code-sum`).
