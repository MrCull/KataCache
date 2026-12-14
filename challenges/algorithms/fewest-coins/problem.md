# Fewest coins

`coins` lists the coin values you have, and you can use as many coins of each value as you like. Return the smallest number of coins whose values add up to exactly `amount`. If no combination adds up to `amount`, return `-1`. An `amount` of `0` needs no coins, so it returns `0`.

- `coins = [1,4,6]`, `amount = 8` returns `2`: `4 + 4`. Taking the largest coin first gives `6 + 1 + 1`, which is 3 coins.
- `coins = [5,10]`, `amount = 7` returns `-1`.

`coins` holds 1 to 12 different values, each between 1 and 10,000, in any order. `amount` is between 0 and 10,000. Don't change `coins`. Aim for O(amount × coins) time.
