Total each paid order first, then report on every customer:

```sql
WITH totals AS (
  SELECT o.Id, o.CustomerId, COALESCE(SUM(l.Quantity * l.UnitPricePence), 0) AS Total
  FROM Orders AS o LEFT JOIN OrderLines AS l ON l.OrderId = o.Id
  WHERE o.Status = 'Paid'
  GROUP BY o.Id, o.CustomerId
)
SELECT c.Id, c.Name, COUNT(t.Id), COALESCE(SUM(t.Total), 0), COALESCE(MAX(t.Total), 0)
FROM Customers AS c LEFT JOIN totals AS t ON t.CustomerId = c.Id
GROUP BY c.Id, c.Name
ORDER BY 4 DESC, c.Name
```

Totalling orders before joining is what keeps the count and the maximum about orders, not lines. Correlated subqueries in the select list, one per column, work too.

Two things make this harder than it looks. First, aggregates over no rows: `COUNT` gives 0, but `SUM` and `MAX` give `NULL`, so a customer who hasn't paid needs `COALESCE`. Second, the sample data has no ties and everyone has paid, so a query that drops customers or forgets the tie-break looks right until it meets real data. That's why the tests are named for the traps.

The tests catch these mistakes:

- An inner join, or `WHERE o.Status = 'Paid'` after a `LEFT JOIN`, which drops customers with no paid orders (`customer-with-no-orders`, `only-unpaid-orders`).
- Leaving out `COALESCE`, so a customer who hasn't paid gets `NULL` (`customer-with-no-orders`).
- Joining lines straight onto customers, which counts lines instead of orders and takes the biggest line instead of the biggest order (`repeat-customers`).
- Counting pending or cancelled orders (`only-unpaid-orders`).
- Using today's `PricePence` (`prices-changed`).
- Leaving out the name tie-break (`two-customers-tie`).
