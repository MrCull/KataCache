# Course feasibility

There are `courseCount` courses, numbered `0` to `courseCount − 1`. Each entry of `prerequisites` is a pair `[course, before]`: you can't start `course` until you've finished `before`. You take one course at a time and finish each one you start. Return `true` if there's an order in which you can finish every course, and `false` if there isn't.

- `courseCount = 3`, `prerequisites = [[2,0],[1,2]]` returns `true`: take `0`, then `2`, then `1`.
- `courseCount = 3`, `prerequisites = [[0,1],[1,2],[2,0]]` returns `false`: each of the three courses waits for another one in a loop.

There are 1 to 1,000 courses and 0 to 5,000 pairs. Every number in a pair is a valid course. A pair may repeat, and a pair may name the same course twice (`[4,4]`), which means that course can never be started. Courses with no pairs can be taken at any time. You may reorder the pairs. Aim for O(courses + pairs) time.
