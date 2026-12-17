WITH totals AS (
  SELECT o.Id, o.CustomerId, COALESCE(SUM(l.Quantity * l.UnitPricePence), 0) AS Total
  FROM Orders AS o
  LEFT JOIN OrderLines AS l ON l.OrderId = o.Id
  WHERE o.Status = 'Paid'
  GROUP BY o.Id, o.CustomerId
)
SELECT
  c.Id,
  c.Name,
  COUNT(t.Id) AS PaidOrders,
  COALESCE(SUM(t.Total), 0) AS SpentPence,
  COALESCE(MAX(t.Total), 0) AS LargestOrderPence
FROM Customers AS c
LEFT JOIN totals AS t ON t.CustomerId = c.Id
GROUP BY c.Id, c.Name
ORDER BY SpentPence DESC, c.Name;
