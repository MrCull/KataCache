1. The answer is the largest number of meetings running at the same moment. When can that number go up?
2. The count of running meetings only changes at a start or an end. Sort the start times and the end times separately.
3. Walk the starts in order. Before each start, let every meeting that has ended by then (`end ≤ start`) leave. Count the meetings still running, and keep the largest count.
