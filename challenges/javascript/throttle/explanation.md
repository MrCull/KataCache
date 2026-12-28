Remember when `fn` last ran. A call goes ahead if at least `ms` has passed, and records the new time. Otherwise it does nothing. Starting from `-Infinity` lets the first call through without a special case.

A timer works too: run `fn`, set `resting = true`, and use `setTimeout` to turn it off after `ms`.

The mistakes the tests catch:

- **Recording the time on ignored calls** turns the rule into "run after a gap in the calls". Steady calls then block it for ever.
- **Running at the end of the wait** is closer to Debounce, which waits for the calls to stop. Throttle is for things that should keep happening while the calls go on, such as updating a progress bar.
- **Using `>` rather than `>=`** loses the call that lands exactly on time.

Many libraries also run one more time at the end with the latest ignored arguments (a "trailing" call), so the final position isn't missed. This version leaves that out.
