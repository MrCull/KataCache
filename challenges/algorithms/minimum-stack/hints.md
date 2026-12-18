1. Keeping one "current minimum" variable works for `push`, but what should it become after you `pop` the minimum?
2. The minimum after a `pop` is the minimum of what was underneath, which was already known when that value was pushed. Can you save it then?
3. Push a pair: the value and the minimum of the stack up to and including it (the smaller of the value and the previous pair's minimum). `minimum()` reads the top pair; `pop()` removes it and returns its value.
