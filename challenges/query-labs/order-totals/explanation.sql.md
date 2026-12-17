`SELECT o.Id, c.Name, COALESCE(SUM(l.Quantity * l.UnitPricePence), 0) FROM Orders AS o JOIN Customers AS c ON c.Id = o.CustomerId LEFT JOIN OrderLines AS l ON l.OrderId = o.Id GROUP BY o.Id, c.Name ORDER BY 3 DESC, o.Id DESC`. The `LEFT JOIN` keeps orders with no lines, and `COALESCE` turns their `NULL` sum into 0. A correlated subquery in the select list, `(SELECT SUM(…) FROM OrderLines WHERE OrderId = o.Id)`, works too, with the same `COALESCE`.

In EF Core this lab is about N+1 queries. In SQL you write the one query yourself, so the lesson is the outer join.

The tests catch these mistakes:

- An inner `JOIN` to the lines, which drops orders with no lines (`small-store`, `orders-without-lines`).
- Leaving out `COALESCE`, so an order with no lines totals `NULL` (`small-store`).
- Leaving out the tie-break, or breaking ties by the lower ID (`equal-totals`).
