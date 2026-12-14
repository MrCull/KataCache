1. Always taking the largest coin that fits doesn't always give the fewest coins. Try `[1,4,6]` and `8`.
2. If you knew the fewest coins for every smaller amount, how would you get the answer for this one?
3. Let `fewest[a]` be the answer for amount `a`, with `fewest[0] = 0`. For each `a` from 1 up, try every coin `c ≤ a`: `fewest[a]` is the smallest `fewest[a − c] + 1` over the coins where `a − c` can be made.
