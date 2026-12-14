Think of the courses as a directed graph, with an arrow from `before` to `course` for each pair. Every course can be finished exactly when the graph has no cycle.

Kahn's algorithm checks this by doing the courses. Count, for each course, how many prerequisites it still needs. Put every course with a count of `0` in a queue. Take courses from the queue one at a time; each time, lower the count of every course that waits for it, and queue any course whose count reaches `0`. If you take every course this way, there's no cycle. If some are never taken, each of them sits on, or waits for, a cycle. It's O(courses + pairs) time and space.

Depth-first search works too. Mark each course as unvisited, on the current path, or done. Reaching a course that's on the current path means a cycle. With at most 1,000 courses, a recursive search stays within the browser runner's recursion limit.

The tests catch these mistakes:

- Looking only for two courses that wait for each other misses longer loops (`three-course-loop`) and a course that waits for itself (`waits-for-itself`).
- In a depth-first search, using a single "visited" mark for both "on the current path" and "done" reports a cycle when two courses share a prerequisite (`shared-prerequisite`).
- Counting a repeated pair twice on one side but not the other leaves a course stuck (`repeated-pair`).
