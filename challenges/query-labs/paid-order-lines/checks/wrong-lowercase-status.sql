SELECT l.OrderId, p.Name, l.Quantity
FROM OrderLines AS l
JOIN Orders AS o ON o.Id = l.OrderId
JOIN Products AS p ON p.Id = l.ProductId
WHERE o.Status = 'paid'
ORDER BY l.OrderId, p.Name;
