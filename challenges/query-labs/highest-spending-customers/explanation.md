Filter `Orders` to `OrderStatus.Paid`, group by `CustomerId`, and project each group to `CustomerSpend { CustomerId = g.Key, TotalPence = g.Sum(o => o.TotalPence) }`. Then order by the total descending, then by `CustomerId` ascending, and `Take(3)`. EF Core turns the whole chain into one `SELECT … WHERE … GROUP BY … ORDER BY … LIMIT`, so SQLite reads each order once and sends back at most three rows.

Starting from `Customers` also works: keep customers where `c.Orders.Any(o => o.Status == OrderStatus.Paid)` and sum only their paid orders. EF Core translates that into correlated subqueries in the same single `SELECT`.

The tests catch these mistakes:

- Counting cancelled or pending orders (`paid-only-and-ties`, `pending-is-not-paid`).
- Breaking ties by the higher ID (`tie-at-the-cutoff`).
- Filtering on a total above zero, which drops a customer who paid 0 (`zero-paid-total`).
- Calling `ToList()` or `AsEnumerable()` before grouping. The rows can be right, but the work happens in memory, so the Query contract check fails.

Sorting by total alone may still pass here, because SQLite happens to return groups in customer ID order. Don't rely on that: SQL gives no order unless you ask for one.

The tests can't measure speed, and timings in an in-browser SQLite database say little about a production server. What they check is the shape: one query, with the limit inside it.
