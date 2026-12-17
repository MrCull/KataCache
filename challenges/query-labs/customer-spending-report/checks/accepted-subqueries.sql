SELECT
  c.Id,
  c.Name,
  (SELECT COUNT(*) FROM Orders WHERE CustomerId = c.Id AND Status = 'Paid'),
  (SELECT COALESCE(SUM(l.Quantity * l.UnitPricePence), 0)
     FROM Orders AS o JOIN OrderLines AS l ON l.OrderId = o.Id
     WHERE o.CustomerId = c.Id AND o.Status = 'Paid') AS Spent,
  COALESCE((SELECT MAX((SELECT COALESCE(SUM(Quantity * UnitPricePence), 0) FROM OrderLines WHERE OrderId = o.Id))
     FROM Orders AS o WHERE o.CustomerId = c.Id AND o.Status = 'Paid'), 0)
FROM Customers AS c
ORDER BY Spent DESC, c.Name;
