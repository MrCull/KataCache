# Single-trade profit

`prices[i]` is the price of something on day `i`. You may buy once and sell once, on a strictly later day. Return the largest profit you can make, or `0` if no trade makes money.

- `[9,4,6,2,8,5]` returns `6`: buy at 2 on day 3, sell at 8 on day 4.
- `[8,6,5,1]` returns `0`: prices only fall, so don't trade.

`prices` holds 0 to 10,000 entries, each from 0 to 1,000,000,000. With fewer than two prices, return `0`. Leave `prices` unchanged and aim for one pass.
