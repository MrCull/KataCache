SELECT c.Id, c.Name, COUNT(l.Id), COALESCE(SUM(l.Quantity * l.UnitPricePence), 0), COALESCE(MAX(l.Quantity * l.UnitPricePence), 0)
FROM Customers AS c
LEFT JOIN Orders AS o ON o.CustomerId = c.Id AND o.Status = 'Paid'
LEFT JOIN OrderLines AS l ON l.OrderId = o.Id
GROUP BY c.Id, c.Name
ORDER BY 4 DESC, c.Name;
