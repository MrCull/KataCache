# Rainwater between bars

A row of solid bars stands on level ground. Each bar is one unit wide. `heights` gives their heights from left to right. Rain fills every hollow and spills off the ends. Return the total number of square units of water left in this side view.

- `[4,1,3,0,2]` returns `4`. The second bar holds 2 units above it and the fourth holds another 2.
- `[1,2,3,1]` returns `0`. Water can drain off either end.

The row contains 0 to 10,000 bars with integer heights from 0 to 100,000 inclusive. An empty row holds no water. You may change `heights`. Aim for O(n) time and O(1) extra space. The tests check the amount of water, not the space you use.
