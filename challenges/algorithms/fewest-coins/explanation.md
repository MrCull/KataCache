Build up the answer for every amount from `0` to `amount`. Let `fewest[a]` be the fewest coins that make `a`, or "impossible". `fewest[0] = 0`. For each larger `a`, the last coin used is one of the coin values `c ≤ a`, and the rest makes `a − c` as cheaply as possible, so `fewest[a]` is the minimum of `fewest[a − c] + 1` over the coins where `a − c` is possible. If no coin gives a possible remainder, `a` is impossible.

That's O(amount × coins) time, up to 120,000 steps here, and O(amount) space. Return `-1` if `fewest[amount]` is impossible.

You can also loop over coins first. For each coin, visit amounts in increasing order from its value up to `amount`. That way the smaller amount may already use the same coin, so it can be used again. Since each coin is worth at least 1, `amount + 1` is a safe marker for an impossible total.

Breadth-first search over amounts gives the same answer: amounts reachable with one coin, then two, and so on.

The tests catch these mistakes:

- Taking the largest coin that fits, again and again. That's right for some coin systems but not all (`largest-first-trap`), and it can also give up when a smaller coin would have worked (`largest-first-gives-up`).
- Returning `-1` for an amount of `0` (`zero-amount`).
- Treating "impossible" as a large number and returning it, or adding one to it and wrapping around, instead of returning `-1` (`impossible`).
