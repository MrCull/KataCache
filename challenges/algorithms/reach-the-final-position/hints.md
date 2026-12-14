1. Always taking the longest jump can land you on a `0` that a shorter jump would have avoided. Think about how far you could get instead.
2. Track the furthest position you can reach so far. Any position up to it is reachable.
3. Walk left to right. If the current position is beyond the furthest reach, you're stuck. Otherwise update the reach with `i + jumps[i]`.
