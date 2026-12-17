SELECT o.Id, c.Name, SUM(l.Quantity * l.UnitPricePence)
FROM Orders AS o
JOIN Customers AS c ON c.Id = o.CustomerId
LEFT JOIN OrderLines AS l ON l.OrderId = o.Id
GROUP BY o.Id, c.Name
ORDER BY 3 DESC, o.Id DESC;
