1. You know exactly which numbers should be there. What can you compute about the full range without looking at the list?
2. The full range `0 … n` adds up to `n × (n + 1) / 2`. Or think of XOR, where a number XORed with itself gives `0`.
3. Subtract the list's sum from the range's sum, or XOR every number in the range with every number in the list. What's left is the missing number.
