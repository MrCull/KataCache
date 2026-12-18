Total each paid order first, then report on every customer:

```sql
WITH totals AS (
  SELECT o.Id, o.CustomerId, COALESCE(SUM(l.Quantity * l.UnitPricePence), 0) AS Total
  FROM Orders AS o LEFT JOIN OrderLines AS l ON l.OrderId = o.Id
  WHERE o.Status = 'Paid'
  GROUP BY o.Id, o.CustomerId
)
SELECT c.Id, c.Name, COUNT(t.Id) AS PaidOrders,
       COALESCE(SUM(t.Total), 0) AS SpentPence,
       COALESCE(MAX(t.Total), 0) AS LargestOrderPence
FROM Customers AS c LEFT JOIN totals AS t ON t.CustomerId = c.Id
GROUP BY c.Id, c.Name
ORDER BY SpentPence DESC, c.Name
```

Totalling orders before joining is what keeps the count and the maximum about orders, not lines. Correlated subqueries in the select list, one per column, work too.

For a customer with no paid orders, the outer join still produces one row. Its order columns are all `NULL`. Here `COUNT(*)` would give 1, while `COUNT(t.Id)` skips the missing ID and gives 0. Both `SUM` and `MAX` give `NULL` and need `COALESCE`. A paid order with no lines still has an ID, so it counts once and contributes zero pence.

The tests catch these mistakes:

- An inner join, or `WHERE o.Status = 'Paid'` after a `LEFT JOIN`, which drops customers with no paid orders (`customer-with-no-orders`, `only-unpaid-orders`).
- Counting the unmatched row with `COUNT(*)` (`customer-with-no-orders`).
- Leaving out `COALESCE`, so a customer who hasn't paid gets `NULL` (`customer-with-no-orders`).
- Joining lines straight onto customers, which counts lines instead of orders and takes the biggest line instead of the biggest order (`repeat-customers`).
- Counting pending or cancelled orders (`only-unpaid-orders`).
- Using today's `PricePence` (`prices-changed`).
- Leaving out the name tie-break (`two-customers-tie`).
