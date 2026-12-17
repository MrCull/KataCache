SELECT c.Id, c.Name
FROM Customers AS c
WHERE NOT EXISTS (SELECT 1 FROM Orders AS o WHERE o.CustomerId = c.Id)
ORDER BY c.City, c.Name;
