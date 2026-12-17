SELECT c.Id, c.Name
FROM Customers AS c
LEFT JOIN Orders AS o ON o.CustomerId = c.Id
WHERE o.Id IS NULL
ORDER BY c.City, c.Name;
