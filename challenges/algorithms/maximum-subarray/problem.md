# Maximum subarray

`numbers` is a list of integers. A run is one or more values that sit next to each other in the list. Return the largest sum that any run can have.

- `[3,-5,4,-1,6,-8,2]` returns `9`, from the run `4,-1,6`.
- `[-7,-2,-9]` returns `-2`. A run holds at least one value, so when every value is negative the answer is the largest single value.

The list holds 1 to 10,000 values, each between −10,000 and 10,000, so every sum fits in a 32-bit signed integer. Don't change `numbers`. Aim for O(n) time and O(1) extra space. Checking every run also passes the smaller tests, but it is O(n²) and may run out of time on the largest one. In JavaScript and TypeScript, if your solution's work grows clearly faster than O(n), the results add a note. It doesn't change your score.
