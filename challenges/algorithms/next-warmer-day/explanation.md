Walk the days in order and keep a stack of the days still waiting for a warmer reading. A day only joins the stack after every cooler waiting day has been answered, so readings on the stack never increase from bottom to top. When a new day arrives, it's the answer for every waiting day with a lower reading, and those are all at the top of the stack: pop them and record each wait as the difference in positions. Then push the new day. Days left on the stack at the end keep a wait of `0`.

Each day is pushed once and popped at most once, so it's O(n) time and O(n) space. This is a monotonic stack.

Comparing each day with every later one is O(n²), up to 50 million comparisons for 10,000 days.

The tests catch these mistakes:

- Treating an equal reading as warmer (`equal-not-warmer`, `ties-then-warmer`).
- Recording the position of the warmer day instead of how many days later it is (`warm-day-later`).
- Only looking at the next day, instead of the next warmer one (`dip-before-warmer`).
