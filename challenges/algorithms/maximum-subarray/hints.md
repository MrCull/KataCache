1. Suppose you know the best sum of a run that ends at the previous position. What are the only two choices for the best run that ends here?
2. A run ending here either continues the run ending just before, or starts fresh at this value. Continue only if that sum helps.
3. Keep two numbers as you walk: the best sum of a run ending at the current value, and the best sum seen anywhere. Start both from the first value, not from `0`.
