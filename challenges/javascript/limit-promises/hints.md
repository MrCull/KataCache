1. Picture `limit` workers sharing one queue. Each takes the next job, waits for it to finish, and comes back for another.
2. A worker is an `async` function with a loop: while there are jobs left, take the next index and `await` that job. All the workers share the variable that says which index is next.
3. Start the workers with `Promise.all`, which also rejects as soon as one of them fails. Then deal with the workers that are still going: when a job fails, make sure they find nothing left to take.
