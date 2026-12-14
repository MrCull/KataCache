1. You never need the numbers smaller than the `k`th largest again: once a number has `k` larger-or-equal numbers above it, it can't come back into the top `k`. So how many numbers do you really need to keep?
2. Keep only the `k` largest numbers seen so far. The answer is the smallest of them. Which data structure gives you the smallest item quickly and lets you remove it?
3. Use a min-heap of size at most `k`. Push each new number; if the heap grows past `k`, pop its smallest. The heap's top is the `k`th largest. Start by adding the initial `values` the same way.
