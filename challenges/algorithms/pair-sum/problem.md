# Pair sum

Find distinct positions i < j such that numbers[i] + numbers[j] equals target. Return the pair of zero-based indices with the smallest i, breaking ties by the smallest j. Return [] if none qualify. Keep the input intact. Aim for linear time.

- [4,8,1,6] and 10 return [0,3] because 4 + 6 = 10.
- [5] and 10 return [] because one entry cannot be reused.

Design for 0 to 100,000 entries. The tests use up to 1,000 entries, so a quadratic search can pass. All entries and target are integers from −100,000,000 to 100,000,000 inclusive.
