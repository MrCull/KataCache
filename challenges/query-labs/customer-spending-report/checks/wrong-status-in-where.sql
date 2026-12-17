WITH totals AS (
  SELECT o.Id, o.CustomerId, o.Status, COALESCE(SUM(l.Quantity * l.UnitPricePence), 0) AS Total
  FROM Orders AS o LEFT JOIN OrderLines AS l ON l.OrderId = o.Id
  GROUP BY o.Id, o.CustomerId, o.Status
)
SELECT c.Id, c.Name, COUNT(t.Id), COALESCE(SUM(t.Total), 0), COALESCE(MAX(t.Total), 0)
FROM Customers AS c LEFT JOIN totals AS t ON t.CustomerId = c.Id
WHERE t.Status = 'Paid'
GROUP BY c.Id, c.Name
ORDER BY 4 DESC, c.Name;
