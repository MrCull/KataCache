1. You want the customers for whom something does *not* exist in `Orders`.
2. `NOT EXISTS` with a subquery that looks for the customer's orders keeps exactly those customers. A `LEFT JOIN` that keeps the rows with no match works too.
3. Sort by two keys, `City` then `Name`.
