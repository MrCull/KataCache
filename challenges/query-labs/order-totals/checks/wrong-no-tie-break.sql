SELECT o.Id, c.Name, COALESCE(SUM(l.Quantity * l.UnitPricePence), 0)
FROM Orders AS o
JOIN Customers AS c ON c.Id = o.CustomerId
LEFT JOIN OrderLines AS l ON l.OrderId = o.Id
GROUP BY o.Id, c.Name
ORDER BY 3 DESC, o.Id;
