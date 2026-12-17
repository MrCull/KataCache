`SELECT CustomerId, SUM(TotalPence) FROM Orders WHERE Status = 'Paid' GROUP BY CustomerId ORDER BY 2 DESC, CustomerId LIMIT 3` filters, groups, sorts and limits in one statement, so SQLite reads each order once and returns at most three rows.

The tests catch these mistakes:

- Counting cancelled or pending orders (`paid-only-and-ties`, `pending-is-not-paid`).
- Breaking ties by the higher ID (`tie-at-the-cutoff`).
- `HAVING SUM(TotalPence) > 0`, which drops a customer who paid 0 (`zero-paid-total`).
- Forgetting `LIMIT 3` (`more-than-three`).

Sorting by total alone may still pass here, because SQLite happens to return groups in customer ID order. Don't rely on that: SQL gives no order unless you ask for one.
