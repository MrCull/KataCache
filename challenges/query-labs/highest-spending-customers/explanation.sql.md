Filter to paid orders before grouping by `CustomerId`. That keeps a customer who paid zero and excludes one who never paid. All the data you need is in `Orders`.

Use `SUM(TotalPence) AS TotalPence` for each customer's total. Sort by `TotalPence DESC, CustomerId` before applying `LIMIT 3`. In the second example, the ID tie-break decides which two of the three customers who paid 800 get the remaining places.

The tests catch these mistakes:

- Counting cancelled or pending orders (`paid-only-and-ties`, `pending-is-not-paid`).
- Breaking ties by the higher ID (`tie-at-the-cutoff`).
- `HAVING SUM(TotalPence) > 0`, which drops a customer who paid 0 (`zero-paid-total`).
- Forgetting `LIMIT 3` (`more-than-three`).

Sorting by total alone may still pass here, because SQLite happens to return groups in customer ID order. Don't rely on that: SQL gives no order unless you ask for one.
