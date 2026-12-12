1. Looking at the middle entry tells you more than just "is this it?" What else does it tell you?
2. If the middle entry is smaller than the target, the target can only be to its right. Discard the left half.
3. Keep a range `[low, high]` that must contain the target if it exists, and halve it each step until it is empty.
