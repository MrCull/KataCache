SELECT c.Id, SUM(o.TotalPence)
FROM Customers AS c
JOIN Orders AS o ON o.CustomerId = c.Id AND o.Status = 'Paid'
GROUP BY c.Id
ORDER BY 2 DESC, c.Id
LIMIT 3;
