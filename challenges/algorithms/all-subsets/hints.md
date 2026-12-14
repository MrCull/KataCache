1. Sort the values first. Then think about each value in turn: every subset either includes it or doesn't.
2. Backtracking builds subsets by choosing, for each value, to take it or skip it. Counting from 0 to 2ⁿ − 1 in binary does the same, with each bit saying take or skip.
3. Once you have all 2ⁿ subsets with sorted values, sort the list of subsets by length, then compare equal-length subsets value by value.
