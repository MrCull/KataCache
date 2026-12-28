Start `limit` workers. Each one loops: take the next index, run that job, store the result at that index, repeat until none are left. A worker holds only one job at a time, so no more than `limit` can be running, and it goes back for another the moment its job is done, so no time is wasted.

Sharing `next` between workers is safe because JavaScript runs one piece of code at a time. `const i = next++` can't be interrupted, only `await` lets another worker in.

`Promise.all` waits for every worker and rejects on the first failure. The other workers don't know about that, so without more care they'd carry on through the queue. Setting `next = jobs.length` when a job fails leaves them nothing to take.

The mistakes the tests catch:

- **Batches** (`Promise.all` on `limit` jobs, then the next `limit`) never go over the limit, but every batch waits for its slowest job.
- **Calling all the jobs first** starts them all. A promise is work already under way, which is why jobs are functions.
- **Pushing results** puts them in finishing order.
- **Carrying on after a failure** starts work nobody wants.
